import type { Direction, Door, Tone } from "@/shared/types";
import { DIRECTIONS } from "@/features/optics/lib/model";

export const doors: Door[] = [
  {
    id: "calib",
    code: "01",
    name: "初校之门",
    material: "四格刻线条",
    cells: 4,
    detentOffsets: { A: [0.9, 1.1, 1.3], B: [5.1, 4.9, 4.7] },
    initialDetent: 1,
    brief: "两只观察筒在任何挡位都能看全刻线条，适合熟悉轮流观测与共同检验。",
  },
  {
    id: "blind",
    code: "02",
    name: "偏窗之门",
    material: "五格刻线条",
    cells: 5,
    detentOffsets: { A: [0.2, 1.0, 1.8], B: [5.8, 5.0, 4.2] },
    initialDetent: 0,
    brief: "视野边缘会被筒口遮掉。先探明哪一格看不见，再决定要不要一起移动夹具。",
  },
  {
    id: "glint",
    code: "03",
    name: "同亮之门",
    material: "五格刻线条",
    cells: 5,
    detentOffsets: { A: [0.2, 1.0, 1.8], B: [5.8, 5.0, 4.2] },
    initialDetent: 2,
    brief: "多格明暗相近。两筒恰好同亮也可能来自不同的格，切勿靠亮度对位。",
  },
];

export function getDoor(id: string): Door {
  return doors.find((door) => door.id === id) ?? doors[0];
}

function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

/** 生成隐藏钥纹：保证至少三种方向，避免一眼看穿。 */
export function makeKey(cells: number): Direction[] {
  for (;;) {
    const key = Array.from({ length: cells }, () => pick(DIRECTIONS));
    if (new Set(key).size >= Math.min(3, cells)) return key;
  }
}

/** 生成各格明暗档，强弱都至少两格（同亮陷阱才有素材）。 */
export function makeTones(cells: number): Tone[] {
  for (;;) {
    const tones = Array.from({ length: cells }, () =>
      Math.random() < 0.5 ? (0 as Tone) : (1 as Tone),
    );
    const strong = tones.filter((t) => t === 1).length;
    if (strong >= 2 && tones.length - strong >= 2) return tones;
  }
}
