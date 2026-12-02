import type { Door, DoorRun, Seat } from "@/shared/types";
import { apparentFor, brightness } from "./model";
import { markOf, MARK_MIN, MARK_MAX, MARK_TICKS } from "./geometry";

export interface Porthole {
  cx: number;
  cy: number;
  r: number;
}

/** 两个观察筒舷窗的布局。 */
export function layout(width: number, height: number): Record<Seat, Porthole> {
  const r = Math.min(width * 0.215, height * 0.44);
  const cy = height * 0.52;
  return {
    A: { cx: width * 0.27, cy, r },
    B: { cx: width * 0.73, cy, r },
  };
}

function shade(light: number): string {
  const l = Math.max(0, Math.min(1, light));
  const r = Math.round(26 + 132 * l);
  const g = Math.round(38 + 150 * l);
  const b = Math.round(26 + 104 * l);
  return `rgb(${r},${g},${b})`;
}

function circlePath(ctx: CanvasRenderingContext2D, p: Porthole) {
  ctx.beginPath();
  ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
}

/** 单个舷窗内看到的刻线条（按该筒实际透过的条纹绘制）。 */
function drawStrip(
  ctx: CanvasRenderingContext2D,
  p: Porthole,
  door: Door,
  run: DoorRun,
  seat: Seat,
) {
  const perMark = p.r * 0.3;
  const xOf = (mark: number) => p.cx + (mark - MARK_TICKS / 2) * perMark;
  const bandTop = p.cy - p.r * 0.5;
  const bandBottom = p.cy + p.r * 0.35;
  const analyzer = run.analyzer[seat];

  circlePath(ctx, p);
  ctx.save();
  ctx.clip();

  // 视野底色与条带
  ctx.fillStyle = "#10160f";
  ctx.fillRect(p.cx - p.r, p.cy - p.r, p.r * 2, p.r * 2);
  ctx.fillStyle = "#0c110c";
  ctx.fillRect(p.cx - p.r, bandTop, p.r * 2, bandBottom - bandTop);

  // 筒口盲区的遮帘
  ctx.fillStyle = "rgba(8,12,8,0.6)";
  ctx.fillRect(xOf(0), bandTop, xOf(MARK_MIN) - xOf(0), bandBottom - bandTop);
  ctx.fillRect(
    xOf(MARK_MAX),
    bandTop,
    xOf(MARK_TICKS) - xOf(MARK_MAX),
    bandBottom - bandTop,
  );

  for (let cell = 0; cell < door.cells; cell++) {
    const mark = markOf(door, seat, run.detent, cell);
    if (mark < MARK_MIN || mark > MARK_MAX) continue;
    const x0 = xOf(mark - 0.5);
    const x1 = xOf(mark + 0.5);
    const light = brightness(
      seat,
      run.tones[cell],
      apparentFor(seat, run.key[cell]),
      analyzer,
    );
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, bandTop, x1 - x0, bandBottom - bandTop);
    ctx.clip();
    ctx.fillStyle = shade(light);
    ctx.fillRect(x0, bandTop, x1 - x0, bandBottom - bandTop);
    // 刻线：沿表观方向的平行线
    const apparent = apparentFor(seat, run.key[cell]);
    const rad = (apparent * Math.PI) / 180;
    const dir = { x: Math.cos(rad), y: -Math.sin(rad) };
    const normal = { x: Math.sin(rad), y: Math.cos(rad) };
    const cx = (x0 + x1) / 2;
    const cy = (bandTop + bandBottom) / 2;
    const half = Math.hypot(x1 - x0, bandBottom - bandTop) / 2;
    ctx.strokeStyle = "rgba(8,16,8,0.5)";
    ctx.lineWidth = 2.2;
    for (let t = -half; t <= half; t += 7) {
      ctx.beginPath();
      ctx.moveTo(cx + normal.x * t - dir.x * half, cy + normal.y * t - dir.y * half);
      ctx.lineTo(cx + normal.x * t + dir.x * half, cy + normal.y * t + dir.y * half);
      ctx.stroke();
    }
    ctx.restore();
    // 格缝
    ctx.strokeStyle = "rgba(6,10,6,0.85)";
    ctx.lineWidth = 1.5;
    for (const edge of [x0, x1]) {
      ctx.beginPath();
      ctx.moveTo(edge, bandTop);
      ctx.lineTo(edge, bandBottom);
      ctx.stroke();
    }
  }

  // 各格已扫到的明暗范围标尺
  const swept = run.swept[seat];
  const barY = p.cy + p.r * 0.47;
  ctx.font = "9px monospace";
  for (let cell = 0; cell < door.cells; cell++) {
    const mark = markOf(door, seat, run.detent, cell);
    if (mark < MARK_MIN || mark > MARK_MAX) continue;
    const x0 = xOf(mark - 0.5) + 3;
    const x1 = xOf(mark + 0.5) - 3;
    ctx.strokeStyle = "rgba(150,160,130,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, barY);
    ctx.lineTo(x1, barY);
    ctx.stroke();
    const range = swept[cell];
    if (range) {
      const lo = x0 + (x1 - x0) * Math.max(0, range[0]);
      const hi = x0 + (x1 - x0) * Math.min(1, range[1]);
      ctx.strokeStyle = "#d9ee98";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lo, barY);
      ctx.lineTo(hi, barY);
      ctx.stroke();
    }
  }

  // 视位标尺
  const rulerY = p.cy + p.r * 0.6;
  ctx.strokeStyle = "#5d6b58";
  ctx.fillStyle = "#bcc8a4";
  ctx.lineWidth = 1;
  ctx.font = "10px monospace";
  ctx.textAlign = "center";
  for (let m = 0; m <= MARK_TICKS; m++) {
    const x = xOf(m);
    ctx.beginPath();
    ctx.moveTo(x, rulerY);
    ctx.lineTo(x, rulerY + (m % 1 === 0 ? 7 : 4));
    ctx.stroke();
    if (m >= 1 && m <= MARK_TICKS - 1) ctx.fillText(String(m), x, rulerY + 20);
  }

  // 检偏片轴向
  const phi = (analyzer * Math.PI) / 180;
  ctx.strokeStyle = "rgba(217,238,152,0.8)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(p.cx - Math.cos(phi) * p.r, p.cy + Math.sin(phi) * p.r);
  ctx.lineTo(p.cx + Math.cos(phi) * p.r, p.cy - Math.sin(phi) * p.r);
  ctx.stroke();

  // 边缘暗角
  const vignette = ctx.createRadialGradient(p.cx, p.cy, p.r * 0.55, p.cx, p.cy, p.r);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(4,7,4,0.75)");
  ctx.fillStyle = vignette;
  ctx.fillRect(p.cx - p.r, p.cy - p.r, p.r * 2, p.r * 2);
  ctx.restore();
}

function drawShutter(ctx: CanvasRenderingContext2D, p: Porthole) {
  circlePath(ctx, p);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#131a13";
  ctx.fillRect(p.cx - p.r, p.cy - p.r, p.r * 2, p.r * 2);
  ctx.strokeStyle = "rgba(120,134,108,0.25)";
  ctx.lineWidth = 3;
  for (let y = p.cy - p.r; y < p.cy + p.r; y += 11) {
    ctx.beginPath();
    ctx.moveTo(p.cx - p.r, y);
    ctx.lineTo(p.cx + p.r, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#8fa07e";
  ctx.font = "12px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("已遮蔽 · 非本轮观测筒", p.cx, p.cy + 4);
  ctx.restore();
}

function drawRim(ctx: CanvasRenderingContext2D, p: Porthole, active: boolean) {
  ctx.beginPath();
  ctx.arc(p.cx, p.cy, p.r + 7, 0, Math.PI * 2);
  ctx.strokeStyle = "#39443a";
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.cx, p.cy, p.r + 2, 0, Math.PI * 2);
  ctx.strokeStyle = active ? "#d9ee98" : "#5c6756";
  ctx.lineWidth = active ? 2.5 : 1.5;
  ctx.stroke();
}

export function drawDeck(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  door: Door,
  run: DoorRun,
) {
  ctx.fillStyle = "#20261f";
  ctx.fillRect(0, 0, width, height);
  const ports = layout(width, height);
  for (const seat of ["A", "B"] as Seat[]) {
    const p = ports[seat];
    if (seat === run.activeSeat) drawStrip(ctx, p, door, run, seat);
    else drawShutter(ctx, p);
    drawRim(ctx, p, seat === run.activeSeat);
  }
}
