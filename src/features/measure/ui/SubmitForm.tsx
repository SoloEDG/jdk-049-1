import { useMemo, useState } from "react";
import { SendHorizontal } from "lucide-react";
import type { Direction, Door, DoorRun } from "@/shared/types";
import { visibleCells, TUBES } from "@/features/optics/lib/geometry";
import {
  DIRECTIONS,
  FULL_SWEEP,
  candidatesFor,
  formatDir,
  formatRange,
} from "@/features/optics/lib/model";
import type { SubmitInput } from "@/features/progress/model/game";

interface Props {
  door: Door;
  run: DoorRun;
  onSubmit: (input: SubmitInput) => void;
}

/** 当前观测位提交局部刻线读数，提交即对双方公开。 */
export function SubmitForm({ door, run, onSubmit }: Props) {
  const seat = run.activeSeat;
  const visible = useMemo(
    () => visibleCells(door, seat, run.detent),
    [door, seat, run.detent],
  );
  const [mark, setMark] = useState<number | null>(null);
  const [apparent, setApparent] = useState<Direction | null>(null);
  const chosen = visible.find((v) => v.mark === mark) ?? visible[0];
  const range = chosen ? run.swept[seat][chosen.cell] : undefined;
  const sweep = run.sweepAccum[seat];
  const ready = !!chosen && apparent !== null && !!range;

  return (
    <section className="control-section">
      <div className="section-heading">
        <h2>
          <SendHorizontal size={16} /> 提交测量 · {TUBES[seat].name}
        </h2>
        <span>提交即公开</span>
      </div>
      <div className="form-grid">
        <label>
          <span>视位（{TUBES[seat].name}标尺）</span>
          <select
            value={chosen?.mark ?? ""}
            onChange={(e) => setMark(Number(e.currentTarget.value))}
          >
            {visible.map((v) => (
              <option key={v.mark} value={v.mark}>
                视位 {v.mark.toFixed(1)}
              </option>
            ))}
          </select>
        </label>
        <div>
          <span>表观刻线方向</span>
          <div className="dir-picker" role="group" aria-label="表观刻线方向">
            {DIRECTIONS.map((dir) => (
              <button
                key={dir}
                type="button"
                aria-pressed={apparent === dir}
                onClick={() => setApparent(dir)}
              >
                <i style={{ transform: `rotate(${-dir}deg)` }} />
                {formatDir(dir)}
              </button>
            ))}
          </div>
        </div>
        <div className="range-readout">
          <span>明暗范围（实扫）</span>
          <strong>{range ? formatRange(range) : "尚未扫描"}</strong>
          {sweep < FULL_SWEEP && (
            <em>行程仅 {Math.round(sweep)}°，范围可能偏窄</em>
          )}
        </div>
        {chosen && apparent !== null && (
          <p className="candidates">
            公开后将显示两种解释：
            {candidatesFor(seat, apparent).map(formatDir).join(" 或 ")}
          </p>
        )}
        <button
          className="scan-button"
          disabled={!ready}
          onClick={() => {
            if (!chosen || apparent === null) return;
            onSubmit({ mark: chosen.mark, cell: chosen.cell, apparent });
            setApparent(null);
          }}
        >
          <SendHorizontal size={15} /> 提交并公开
        </button>
      </div>
    </section>
  );
}
