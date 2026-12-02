import { Bookmark, Check, DoorOpen } from "lucide-react";
import type { DoorRun, Finding, Seat } from "@/shared/types";
import { getDoor } from "../model/doors";
import { TUBES, DETENT_LABELS } from "@/features/optics/lib/geometry";
import { formatDir, formatRange } from "@/features/optics/lib/model";

interface Props {
  findings: Finding[];
  run: DoorRun;
}

/** 线索档案：已开门的钥纹，以及本门双方各自公开过的测量。 */
export function Archive({ findings, run }: Props) {
  const bySeat = (seat: Seat) =>
    run.records.filter((r) => r.seat === seat).sort((a, b) => b.id - a.id);
  return (
    <section className="archive" aria-label="线索档案">
      <div className="section-heading">
        <h2>
          <Bookmark size={16} /> 线索档案
        </h2>
        {findings.length > 0 && <span>{findings.length} 门已开</span>}
      </div>
      {findings.length > 0 && (
        <ul className="findings">
          {findings.map((f) => (
            <li key={f.doorId}>
              <DoorOpen size={14} />
              <strong>{getDoor(f.doorId).name}</strong>
              <span>{f.key.map(formatDir).join(" ")}</span>
            </li>
          ))}
        </ul>
      )}
      {(["A", "B"] as Seat[]).map((seat) => (
        <div key={seat} className="disclosure">
          <h3>{TUBES[seat].name}公开的记录</h3>
          {bySeat(seat).length === 0 ? (
            <p>尚无公开测量</p>
          ) : (
            <ul>
              {bySeat(seat).map((r) => (
                <li
                  key={r.id}
                  className={r.stale || r.superseded ? "voided" : ""}
                >
                  <Check size={13} />
                  <span className="rec-main">
                    视位{r.mark.toFixed(1)}→第{r.cell + 1}格 ·{" "}
                    {formatDir(r.apparent)} · {formatRange(r.range)}
                  </span>
                  <em>
                    {r.stale
                      ? `失效·夹具已移（原${DETENT_LABELS[r.detent]}）`
                      : r.superseded
                        ? "已被新读数替代"
                        : "有效"}
                  </em>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}
