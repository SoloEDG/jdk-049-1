import type { Door, Measure } from "@/shared/types";
import { TUBES, markOf, detentsSeeing, DETENT_LABELS } from "@/features/optics/lib/geometry";
import { jointCheck } from "./check";

/**
 * 下一处能区分歧义的观察点。
 * 只依据已公开的测量与公开几何，不接触隐藏钥纹。
 */
export function nextObservation(
  door: Door,
  detent: number,
  records: Measure[],
  failedCollects: number,
): string {
  const check = jointCheck(door, detent, records);
  if (check.unique) {
    return failedCollects > 0
      ? "共同解释曾与锁芯不符，说明公开记录里混有错对格的读数。建议从第 1 格起逐格复核两筒视位，再重新采证。"
      : "两筒的共同证据已支持唯一钥纹，可以在观察台采证开门。";
  }
  if (records.length === 0) {
    const blocked = check.cells.find((c) => c.needSeat && !c.needVisible);
    if (blocked) {
      const options = detentsSeeing(door, blocked.needSeat!, blocked.cell);
      const label = options.length ? DETENT_LABELS[options[0]] : "其他挡位";
      return `第 ${blocked.cell + 1} 格在当前挡位对${TUBES[blocked.needSeat!].name}不可见。趁还没有记录，先一起把夹具移到${label}再开始测量。`;
    }
    return "从任意一筒开始：旋转检偏片到条纹最亮，提交该视位的刻线方向与明暗范围；再换另一筒对同一格互证。";
  }
  const toneClash = check.cells.find((c) => c.toneConflict);
  if (toneClash) {
    return `第 ${toneClash.cell + 1} 格两筒的明暗档对不上，可能对错格或扫描不足。复核该格较早的一条记录，重扫满 150° 再提交。`;
  }
  const target = check.cells.find((c) => c.needSeat);
  if (!target) return "继续补齐各格的互证记录。";
  const seat = target.needSeat!;
  const cellNo = target.cell + 1;
  if (target.needVisible) {
    const mark = markOf(door, seat, detent, target.cell).toFixed(1);
    const partner = seat === "A" ? target.b : target.a;
    return partner
      ? `下一处观察点：${TUBES[seat].name} · 视位 ${mark}（第 ${cellNo} 格）。补一条刻线读数，即可与已有记录取交、排除翻转歧义。`
      : `下一处观察点：${TUBES[seat].name} · 视位 ${mark}（第 ${cellNo} 格）。先测这一格，之后还需另一筒互证。`;
  }
  const options = detentsSeeing(door, seat, target.cell);
  const label = options.length ? DETENT_LABELS[options[0]] : "其他挡位";
  return `第 ${cellNo} 格在${TUBES[seat].name}当前视野外。一起把夹具移到${label}再测——注意：移动后现有 ${records.length} 条公开记录将失去对应并被标出。`;
}
