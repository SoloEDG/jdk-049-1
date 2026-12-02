export type Seat = "A" | "B";
/** 刻线方向，单位为度。线条方向以 180° 为周期，取值集合见 DIRECTIONS。 */
export type Direction = -60 | -30 | 30 | 60;
/** 明暗档：0 = 弱反差，1 = 强反差。 */
export type Tone = 0 | 1;

export interface TubeSpec {
  seat: Seat;
  name: string;
  /** 视位 = offset + scale × 格号。scale 为负表示视野左右颠倒。 */
  scale: 1 | -1;
  /** 该筒的透光率，影响观测到的明暗范围。 */
  light: number;
}

export interface Door {
  id: string;
  code: string;
  name: string;
  material: string;
  cells: number;
  /** 每个挡位下各筒的视位偏移：detentOffsets[seat][detent]。 */
  detentOffsets: Record<Seat, number[]>;
  initialDetent: number;
  brief: string;
}

/** 一条已公开的测量记录。 */
export interface Measure {
  id: number;
  seat: Seat;
  /** 提交时夹具所在挡位（实体姿态标签）。 */
  detent: number;
  /** 观测时对准的视位（该筒标尺读数）。 */
  mark: number;
  /** 由公开几何换算出的实体格号。 */
  cell: number;
  /** 读取到的表观刻线方向。 */
  apparent: Direction;
  /** 旋转检偏片过程中实际扫到的明暗范围。 */
  range: [number, number];
  /** 提交时检偏片已扫过的行程（度）。 */
  sweep: number;
  turn: number;
  /** 夹具移动后失去对应，被标记失效。 */
  stale: boolean;
  /** 被同筒同格的新读数替代。 */
  superseded: boolean;
}

export interface DoorRun {
  detent: number;
  activeSeat: Seat;
  turn: number;
  analyzer: Record<Seat, number>;
  /** 各筒检偏片累计转过的行程（度）。 */
  sweepAccum: Record<Seat, number>;
  /** 各筒每格实际扫到过的明暗范围。 */
  swept: Record<Seat, Record<number, [number, number]>>;
  records: Measure[];
  nextRecordId: number;
  /** 隐藏钥纹（仅在采证时校验，不参与提示）。 */
  key: Direction[];
  tones: Tone[];
  hints: number;
  failedCollects: number;
}

export interface Finding {
  doorId: string;
  key: Direction[];
  turns: number;
  records: number;
}

export interface GameSave {
  active: string;
  doors: Record<string, DoorRun>;
  findings: Finding[];
}
