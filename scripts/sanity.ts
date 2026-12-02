/**
 * 逻辑自检：node --experimental-strip-types 无法解析路径别名，
 * 请用 `npx tsx scripts/sanity.ts` 运行。
 */
import {
  DIRECTIONS,
  candidatesA,
  candidatesB,
  apparentFor,
  brightness,
  toneFromRange,
  TUBE_LIGHT,
} from "@/features/optics/lib/model";
import { visibleCells, markOf } from "@/features/optics/lib/geometry";
import { doors, getDoor } from "@/features/progress/model/doors";
import {
  freshGame,
  freshRun,
  currentRun,
  updateRun,
  hasFinding,
  isOpen,
  submitMeasure,
  moveFixture,
  liveRecords,
  tryCollect,
} from "@/features/progress/model/game";
import { jointCheck } from "@/features/measure/model/check";
import { nextObservation } from "@/features/measure/model/hint";
import type { Direction, DoorRun, Measure } from "@/shared/types";

let failures = 0;
function ok(cond: boolean, label: string) {
  if (!cond) {
    failures++;
    console.error(`✗ ${label}`);
  } else {
    console.log(`✓ ${label}`);
  }
}

// 1. 单筒读数恒有两种解释；两筒取交恒唯一。
for (const theta of DIRECTIONS) {
  const a = candidatesA(apparentFor("A", theta));
  const b = candidatesB(apparentFor("B", theta));
  ok(a.length === 2, `左筒 ${theta}° 有两种解释`);
  ok(b.length === 2, `右筒 ${theta}° 有两种解释`);
  const both = a.filter((d) => b.includes(d));
  ok(both.length === 1 && both[0] === theta, `两筒取交唯一 = ${theta}°`);
}

// 2. 任意表观读数组合都有共同解释（不会因方向误判而死锁）。
for (const alpha of DIRECTIONS) {
  for (const beta of DIRECTIONS) {
    const both = candidatesA(alpha).filter((d) =>
      candidatesB(beta).includes(d),
    );
    ok(both.length === 1, `读数 ${alpha}°/${beta}° 存在共同解释`);
  }
}

// 3. 几何：初校门全挡位可见；其余门中挡全见、边挡各盲一格。
const [d1, d2] = doors;
for (let detent = 0; detent < 3; detent++) {
  for (const seat of ["A", "B"] as const) {
    ok(
      visibleCells(d1, seat, detent).length === d1.cells,
      `初校门 ${seat} 筒挡位${detent}看全 ${d1.cells} 格`,
    );
  }
}
ok(visibleCells(d2, "A", 1).length === 5, "偏窗门中挡左筒看全 5 格");
ok(visibleCells(d2, "B", 1).length === 5, "偏窗门中挡右筒看全 5 格");
ok(
  !visibleCells(d2, "A", 0).some((v) => v.cell === 0) &&
    !visibleCells(d2, "B", 0).some((v) => v.cell === 0),
  "偏窗门左挡第 1 格双筒皆盲",
);
ok(
  !visibleCells(d2, "A", 2).some((v) => v.cell === 4) &&
    !visibleCells(d2, "B", 2).some((v) => v.cell === 4),
  "偏窗门右挡第 5 格双筒皆盲",
);

// 4. 完整正确的一轮测量 → 共同解释唯一且等于隐藏钥纹。
function measureAll(run: DoorRun, doorIdx: number): DoorRun {
  const door = doors[doorIdx];
  let next = run;
  for (const seat of ["A", "B"] as const) {
    for (const { cell, mark } of visibleCells(door, seat, next.detent)) {
      const record: Parameters<typeof submitMeasure>[1] = {
        mark,
        cell,
        apparent: apparentFor(seat, next.key[cell]),
      };
      next = submitMeasure({ ...next, activeSeat: seat }, record);
    }
  }
  return next;
}
const door = getDoor("calib");
let run = freshRun("calib");
run = measureAll(run, 0);
const check = jointCheck(door, run.detent, liveRecords(run));
ok(check.unique, "完整互证后钥纹唯一");
ok(
  check.keyGuess.every((d, i) => d === run.key[i]),
  "共同解释等于隐藏钥纹",
);

// 5. 移动夹具 → 旧读数全部标出失效。
const moved = moveFixture(run, 0);
ok(
  liveRecords(moved).length === 0 &&
    moved.records.every((r: Measure) => r.stale),
  "移动夹具后旧读数全部失效",
);

// 6. 提示：缺测时指向另一筒对应视位；全盲时指向中挡。
const hint1 = nextObservation(door, run.detent, liveRecords(run).slice(0, 1), 0);
ok(hint1.includes("下一处观察点"), `缺测提示给出观察点：${hint1}`);
const blind = freshRun("blind");
const hint2 = nextObservation(
  getDoor("blind"),
  blind.detent,
  liveRecords(blind),
  0,
);
ok(hint2.includes("中挡"), `视野外提示指向中挡：${hint2}`);

// 7. 明暗范围 → 反差档折算正确；同亮陷阱存在（跨筒宽度不同）。
for (const tone of [0, 1] as const) {
  for (const seat of ["A", "B"] as const) {
    const apparent = 30 as Direction;
    const lo = brightness(seat, tone, apparent, (apparent + 90) % 180);
    const hi = brightness(seat, tone, apparent, apparent);
    ok(
      toneFromRange(seat, [lo, hi]) === tone,
      `${seat} 筒明暗档 ${tone} 折算正确`,
    );
  }
}
ok(
  TUBE_LIGHT.A !== TUBE_LIGHT.B,
  "两筒透光率不同，同亮不等于同位",
);

// 8. 视位映射：右筒视野左右颠倒（格号越大视位越小）。
const m0 = markOf(d2, "B", 1, 0);
const m4 = markOf(d2, "B", 1, 4);
ok(m0 > m4, "右筒视位随格号递减（镜像视野）");

// 9. 完整通关流程：测量 → 互证唯一 → 采证开门 → 解锁下一门。
{
  let game = freshGame();
  let run0 = currentRun(game);
  run0 = measureAll(run0, 0);
  game = updateRun(game, run0);
  const c0 = jointCheck(getDoor(game.active), run0.detent, liveRecords(run0));
  const res = tryCollect(game, getDoor(game.active), c0.keyGuess);
  ok(res.ok && hasFinding(res.game, "calib"), "初校门采证开门成功");
  ok(isOpen(res.game, "blind"), "偏窗门已解锁");
}

// 10. 错对格/错读数的记录会导致采证失败。
{
  let run0 = measureAll(freshRun("calib"), 0);
  const trueDir = run0.key[0];
  // 选一个幅度族不同的错误读数，保证共同解释必然偏离真值。
  const wrong: Direction = Math.abs(trueDir) === 30 ? 60 : 30;
  const mark = markOf(door, "A", run0.detent, 0);
  run0 = submitMeasure(
    { ...run0, activeSeat: "A" },
    { mark, cell: 0, apparent: wrong },
  );
  const c0 = jointCheck(door, run0.detent, liveRecords(run0));
  ok(c0.unique, "错读数下共同解释仍形式唯一");
  ok(c0.keyGuess[0] !== trueDir, "错读数使共同解释偏离真值");
  const game = updateRun(freshGame(), run0);
  const res = tryCollect(game, door, c0.keyGuess);
  ok(!res.ok && currentRun(res.game).failedCollects === 1, "采证失败并计数");
}

// 11. 偏窗门全流程：边挡测不全 → 移夹具（记录失效）→ 中挡重测 → 开门。
{
  let runB = freshRun("blind");
  runB = measureAll(runB, 1);
  const c1 = jointCheck(getDoor("blind"), runB.detent, liveRecords(runB));
  ok(!c1.unique && c1.missing > 0, "左挡无法集齐互证");
  const hintB = nextObservation(getDoor("blind"), runB.detent, liveRecords(runB), 0);
  ok(hintB.includes("中挡"), `缺格提示指向中挡：${hintB}`);
  runB = moveFixture(runB, 1);
  ok(liveRecords(runB).length === 0, "移动后旧记录失效");
  runB = measureAll(runB, 1);
  const c2 = jointCheck(getDoor("blind"), runB.detent, liveRecords(runB));
  ok(c2.unique, "中挡重测后钥纹唯一");
  const game = updateRun({ ...freshGame(), active: "blind" }, runB);
  const res = tryCollect(game, getDoor("blind"), c2.keyGuess);
  ok(res.ok, "偏窗门采证开门成功");
}

console.log(failures === 0 ? "\n全部自检通过" : `\n${failures} 项失败`);
process.exit(failures === 0 ? 0 : 1);
