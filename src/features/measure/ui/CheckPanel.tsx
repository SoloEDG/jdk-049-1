import { CircleHelp, GitMerge } from "lucide-react";
import type { Door, Measure } from "@/shared/types";
import { jointCheck } from "../model/check";
import { nextObservation } from "../model/hint";
import { formatDir } from "@/features/optics/lib/model";
import { TUBES } from "@/features/optics/lib/geometry";

interface Props {
  door: Door;
  detent: number;
  records: Measure[];
  hints: number;
  failedCollects: number;
  onHint: () => void;
}

/** 按同一实体姿态检验两筒的共同解释。 */
export function CheckPanel({
  door,
  detent,
  records,
  hints,
  failedCollects,
  onHint,
}: Props) {
  const check = jointCheck(door, detent, records);
  return (
    <section className="control-section">
      <div className="section-heading">
        <h2>
          <GitMerge size={16} /> 共同解释检验
        </h2>
        <span>{check.unique ? "钥纹唯一" : `尚缺 ${check.missing} 处互证`}</span>
      </div>
      <ol className="cell-checks">
        {check.cells.map((c) => (
          <li key={c.cell} className={c.resolved !== null ? "resolved" : ""}>
            <span className="cell-no">第{c.cell + 1}格</span>
            <span className="cell-cands">
              {c.candidatesA
                ? `左筒 ${c.candidatesA.map(formatDir).join("/")}`
                : "左筒 缺测"}
            </span>
            <span className="cell-cands">
              {c.candidatesB
                ? `右筒 ${c.candidatesB.map(formatDir).join("/")}`
                : "右筒 缺测"}
            </span>
            <strong>
              {c.resolved !== null
                ? formatDir(c.resolved)
                : c.needSeat
                  ? `待${TUBES[c.needSeat].name}${c.needVisible ? "补测" : "（视野外）"}`
                  : "待定"}
            </strong>
            {c.toneConflict && <em className="flag">明暗档不符</em>}
            {c.narrowSweep && <em className="flag">扫描不足</em>}
          </li>
        ))}
      </ol>
      <div className="key-strip" aria-label="当前共同解释的钥纹">
        {check.keyGuess.map((dir, i) => (
          <b key={i}>{dir === null ? "？" : formatDir(dir)}</b>
        ))}
      </div>
      {check.warnings.map((w) => (
        <p key={w} className="warn">
          {w}
        </p>
      ))}
      <div className="hint-row">
        <button className="icon-button" onClick={onHint} aria-label="查看提示" title="查看提示">
          <CircleHelp size={20} />
        </button>
        <p className="hint" role="status">
          {hints > 0
            ? nextObservation(door, detent, records, failedCollects)
            : "提示仅依据已公开的测量，指出下一处能区分歧义的观察点。"}
        </p>
      </div>
    </section>
  );
}
