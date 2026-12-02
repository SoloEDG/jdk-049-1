import type { Direction, Seat, Tone } from "@/shared/types";

/** 钥纹可用的四种刻线方向。 */
export const DIRECTIONS: Direction[] = [-60, -30, 30, 60];

/** 线条方向以 180° 为周期，归一到 (-90, 90]。 */
export function normalizeAngle(deg: number): number {
  let a = ((deg % 180) + 180) % 180;
  if (a > 90) a -= 180;
  return a;
}

/**
 * 左筒校准卡：表观读数 α 对应两种实体解释 {α, −α}。
 * 单筒观察无法区分左右翻转，因此每条读数都带两个候选。
 */
export function candidatesA(apparent: Direction): Direction[] {
  const other = normalizeAngle(-apparent);
  return other === apparent ? [apparent] : [apparent, other as Direction];
}

/**
 * 右筒校准卡：视野经棱镜左右颠倒，表观读数 β 对应 {−β, 90°+β}。
 * 两筒的翻转轴不同，候选集合取交后才能剩下唯一方向。
 */
export function candidatesB(apparent: Direction): Direction[] {
  const first = normalizeAngle(-apparent);
  const second = normalizeAngle(apparent + 90);
  return first === second
    ? [first as Direction]
    : [first as Direction, second as Direction];
}

export function candidatesFor(seat: Seat, apparent: Direction): Direction[] {
  return seat === "A" ? candidatesA(apparent) : candidatesB(apparent);
}

/** 表观方向：右筒视野左右颠倒，同一格的刻线看起来符号相反。 */
export function apparentFor(seat: Seat, actual: Direction): Direction {
  return seat === "A" ? actual : (normalizeAngle(-actual) as Direction);
}

/** 各筒透光率：同样的实体，在两筒里亮度本就不同。 */
export const TUBE_LIGHT: Record<Seat, number> = { A: 1, B: 0.75 };

/** 明暗档对应的实体反差。 */
export const TONE_CONTRAST: Record<Tone, number> = { 0: 0.45, 1: 0.85 };

/** 检偏片转到 angle 时，某格透过该筒的相对亮度。 */
export function brightness(
  seat: Seat,
  tone: Tone,
  apparent: Direction,
  analyzer: number,
): number {
  const contrast = TONE_CONTRAST[tone];
  const phase = ((analyzer - apparent) * Math.PI) / 180;
  return TUBE_LIGHT[seat] * (0.5 + 0.5 * contrast * Math.cos(2 * phase));
}

/** 由观测到的明暗宽度反推反差档（按该筒透光率折算）。 */
export function toneFromRange(seat: Seat, range: [number, number]): Tone {
  const width = range[1] - range[0];
  const contrast = width / TUBE_LIGHT[seat];
  return Math.abs(contrast - TONE_CONTRAST[1]) <
    Math.abs(contrast - TONE_CONTRAST[0])
    ? 1
    : 0;
}

/** 扫满该行程（度）后，明暗范围才可信。 */
export const FULL_SWEEP = 150;

export function formatDir(dir: Direction): string {
  return dir > 0 ? `+${dir}°` : `${dir}°`;
}

export function formatRange(range: [number, number]): string {
  return `${range[0].toFixed(2)} – ${range[1].toFixed(2)}`;
}
