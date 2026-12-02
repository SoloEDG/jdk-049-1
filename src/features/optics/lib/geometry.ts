import type { Door, Seat, TubeSpec } from "@/shared/types";

/** 视窗标尺范围：视位落在这个区间内的格才可见。 */
export const MARK_MIN = 0.75;
export const MARK_MAX = 5.25;
export const MARK_TICKS = 6;

export const TUBES: Record<Seat, TubeSpec> = {
  A: { seat: "A", name: "左筒", scale: 1, light: 1 },
  B: { seat: "B", name: "右筒", scale: -1, light: 0.75 },
};

export const DETENT_LABELS = ["左挡", "中挡", "右挡"];

/** 某格在某筒视野中的视位（标尺读数）。 */
export function markOf(door: Door, seat: Seat, detent: number, cell: number) {
  const tube = TUBES[seat];
  const offset = door.detentOffsets[seat][detent] ?? 0;
  return offset + tube.scale * cell;
}

export function visibleAt(
  door: Door,
  seat: Seat,
  detent: number,
  cell: number,
): boolean {
  const mark = markOf(door, seat, detent, cell);
  return mark >= MARK_MIN && mark <= MARK_MAX;
}

/** 当前挡位下该筒所有可见格的（视位, 格号）列表，按视位排序。 */
export function visibleCells(
  door: Door,
  seat: Seat,
  detent: number,
): { cell: number; mark: number }[] {
  const list: { cell: number; mark: number }[] = [];
  for (let cell = 0; cell < door.cells; cell++) {
    const mark = markOf(door, seat, detent, cell);
    if (mark >= MARK_MIN && mark <= MARK_MAX) list.push({ cell, mark });
  }
  return list.sort((a, b) => a.mark - b.mark);
}

/** 能同时看到某一格的挡位列表。 */
export function detentsSeeing(
  door: Door,
  seat: Seat,
  cell: number,
): number[] {
  const result: number[] = [];
  for (let detent = 0; detent < door.detentOffsets[seat].length; detent++) {
    if (visibleAt(door, seat, detent, cell)) result.push(detent);
  }
  return result;
}
