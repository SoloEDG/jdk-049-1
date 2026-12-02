import type {
  Direction,
  Door,
  DoorRun,
  Finding,
  GameSave,
  Measure,
} from "@/shared/types";
import { brightness, apparentFor } from "@/features/optics/lib/model";
import { visibleAt } from "@/features/optics/lib/geometry";
import { doors, getDoor, makeKey, makeTones } from "./doors";

export function freshRun(doorId: string): DoorRun {
  const door = getDoor(doorId);
  const key = makeKey(door.cells);
  return {
    detent: door.initialDetent,
    activeSeat: "A",
    turn: 1,
    analyzer: { A: 0, B: 0 },
    sweepAccum: { A: 0, B: 0 },
    swept: { A: {}, B: {} },
    records: [],
    nextRecordId: 1,
    key,
    tones: makeTones(door.cells),
    hints: 0,
    failedCollects: 0,
  };
}

export function freshGame(): GameSave {
  return { active: doors[0].id, doors: {}, findings: [] };
}

export function hasFinding(game: GameSave, doorId: string) {
  return game.findings.some((f) => f.doorId === doorId);
}

export function isOpen(game: GameSave, doorId: string) {
  const index = doors.findIndex((door) => door.id === doorId);
  return index === 0 || (index > 0 && hasFinding(game, doors[index - 1].id));
}

export function currentRun(game: GameSave): DoorRun {
  return game.doors[game.active] ?? freshRun(game.active);
}

export function updateRun(
  game: GameSave,
  patch: Partial<DoorRun>,
): GameSave {
  return {
    ...game,
    doors: { ...game.doors, [game.active]: { ...currentRun(game), ...patch } },
  };
}

/** 旋转当前观测筒的检偏片，并累计扫过的明暗范围。 */
export function rotateAnalyzer(run: DoorRun, door: Door, angle: number): DoorRun {
  const seat = run.activeSeat;
  const clamped = Math.round((((angle % 180) + 180) % 180) * 10) / 10;
  const prev = run.analyzer[seat];
  const step = Math.min(
    Math.abs(clamped - prev),
    180 - Math.abs(clamped - prev),
  );
  const sweepAccum: DoorRun["sweepAccum"] = {
    ...run.sweepAccum,
    [seat]: run.sweepAccum[seat] + step,
  };
  const swept = { ...run.swept, [seat]: { ...run.swept[seat] } };
  for (let cell = 0; cell < door.cells; cell++) {
    if (!visibleAt(door, seat, run.detent, cell)) continue;
    const value = brightness(
      seat,
      run.tones[cell],
      apparentFor(seat, run.key[cell]),
      clamped,
    );
    const seen = swept[seat][cell];
    swept[seat][cell] = seen
      ? [Math.min(seen[0], value), Math.max(seen[1], value)]
      : [value, value];
  }
  return { ...run, analyzer: { ...run.analyzer, [seat]: clamped }, sweepAccum, swept };
}

export interface SubmitInput {
  mark: number;
  cell: number;
  apparent: Direction;
}

/** 提交一条测量并公开。同筒同格的旧读数被替代。 */
export function submitMeasure(run: DoorRun, input: SubmitInput): DoorRun {
  const seat = run.activeSeat;
  const range = run.swept[seat][input.cell] ?? [0.5, 0.5];
  const record: Measure = {
    id: run.nextRecordId,
    seat,
    detent: run.detent,
    mark: input.mark,
    cell: input.cell,
    apparent: input.apparent,
    range: [range[0], range[1]],
    sweep: Math.round(run.sweepAccum[seat]),
    turn: run.turn,
    stale: false,
    superseded: false,
  };
  const records = run.records.map((r) =>
    !r.stale && r.seat === seat && r.cell === input.cell
      ? { ...r, superseded: true }
      : r,
  );
  return {
    ...run,
    records: [...records, record],
    nextRecordId: run.nextRecordId + 1,
  };
}

/** 一起移动夹具：旧挡位的读数全部失去对应，标记失效。 */
export function moveFixture(run: DoorRun, detent: number): DoorRun {
  if (detent === run.detent) return run;
  return {
    ...run,
    detent,
    records: run.records.map((r) => ({ ...r, stale: true })),
  };
}

export function switchSeat(run: DoorRun): DoorRun {
  return {
    ...run,
    activeSeat: run.activeSeat === "A" ? "B" : "A",
    turn: run.turn + 1,
  };
}

/** 当前有效的公开记录（未失效、未被替代）。 */
export function liveRecords(run: DoorRun): Measure[] {
  return run.records.filter((r) => !r.stale && !r.superseded);
}

/** 采证：共同解释唯一且与锁芯钥纹一致才开门。 */
export function tryCollect(
  game: GameSave,
  door: Door,
  keyGuess: (Direction | null)[],
): { game: GameSave; ok: boolean } {
  const run = currentRun(game);
  const ok =
    keyGuess.length === door.cells &&
    keyGuess.every((dir, i) => dir !== null && dir === run.key[i]);
  if (!ok) {
    return {
      game: updateRun(game, { failedCollects: run.failedCollects + 1 }),
      ok: false,
    };
  }
  if (hasFinding(game, door.id)) return { game, ok: true };
  const finding: Finding = {
    doorId: door.id,
    key: [...run.key],
    turns: run.turn,
    records: liveRecords(run).length,
  };
  return { game: { ...game, findings: [...game.findings, finding] }, ok: true };
}
