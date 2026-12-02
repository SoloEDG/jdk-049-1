import type { Direction, Door, Measure, Seat } from "@/shared/types";
import {
  candidatesFor,
  toneFromRange,
  FULL_SWEEP,
} from "@/features/optics/lib/model";
import { visibleAt } from "@/features/optics/lib/geometry";

export interface CellCheck {
  cell: number;
  a?: Measure;
  b?: Measure;
  candidatesA?: Direction[];
  candidatesB?: Direction[];
  /** 两筒候选取交后的唯一方向；未唯一时为 null。 */
  resolved: Direction | null;
  /** 缺少哪一筒的读数。 */
  needSeat: Seat | null;
  /** 缺少的筒在当前挡位下是否能看到该格。 */
  needVisible: boolean;
  /** 两筒读数都在，但明暗档对不上（可能对错格或扫描不足）。 */
  toneConflict: boolean;
  /** 有记录时检偏片扫描行程不足，明暗范围偏窄。 */
  narrowSweep: boolean;
}

export interface JointCheck {
  cells: CellCheck[];
  /** 共同证据是否支持唯一钥纹。 */
  unique: boolean;
  keyGuess: (Direction | null)[];
  /** 尚缺几次互证。 */
  missing: number;
  warnings: string[];
}

function latestPerSeat(records: Measure[], cell: number) {
  let a: Measure | undefined;
  let b: Measure | undefined;
  for (const r of records) {
    if (r.cell !== cell) continue;
    if (r.seat === "A" && (!a || r.id > a.id)) a = r;
    if (r.seat === "B" && (!b || r.id > b.id)) b = r;
  }
  return { a, b };
}

/**
 * 按同一实体姿态（当前挡位）检验共同解释。
 * 只使用已公开的测量与公开几何，不接触隐藏钥纹。
 */
export function jointCheck(
  door: Door,
  detent: number,
  records: Measure[],
): JointCheck {
  const cells: CellCheck[] = [];
  const keyGuess: (Direction | null)[] = [];
  let missing = 0;
  for (let cell = 0; cell < door.cells; cell++) {
    const { a, b } = latestPerSeat(records, cell);
    const candidatesA = a ? candidatesFor("A", a.apparent) : undefined;
    const candidatesB = b ? candidatesFor("B", b.apparent) : undefined;
    let resolved: Direction | null = null;
    if (candidatesA && candidatesB) {
      const both = candidatesA.filter((d) => candidatesB.includes(d));
      if (both.length === 1) resolved = both[0];
    }
    const needSeat: Seat | null = !a ? "A" : !b ? "B" : null;
    if (needSeat) missing++;
    const toneConflict =
      !!a &&
      !!b &&
      toneFromRange("A", a.range) !== toneFromRange("B", b.range);
    const narrowSweep = [a, b].some((r) => r && r.sweep < FULL_SWEEP);
    cells.push({
      cell,
      a,
      b,
      candidatesA,
      candidatesB,
      resolved,
      needSeat,
      needVisible: needSeat ? visibleAt(door, needSeat, detent, cell) : false,
      toneConflict,
      narrowSweep,
    });
    keyGuess.push(resolved);
  }
  const warnings: string[] = [];
  // 同亮提醒：两筒记录明暗范围几乎相同，却对应不同的格。
  for (const left of records) {
    if (left.seat !== "A") continue;
    for (const right of records) {
      if (right.seat !== "B" || right.cell === left.cell) continue;
      const near =
        Math.abs(left.range[0] - right.range[0]) < 0.06 &&
        Math.abs(left.range[1] - right.range[1]) < 0.06;
      if (near) {
        warnings.push(
          `左筒第${left.cell + 1}格与右筒第${right.cell + 1}格的记录几乎同亮，但它们不是同一格——同亮不代表同位。`,
        );
      }
    }
  }
  const unique = missing === 0 && cells.every((c) => c.resolved !== null);
  return { cells, unique, keyGuess, missing, warnings };
}
