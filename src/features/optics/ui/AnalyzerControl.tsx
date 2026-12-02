import { RotateCw } from "lucide-react";
import type { Seat } from "@/shared/types";
import { TUBES } from "../lib/geometry";
import { FULL_SWEEP } from "../lib/model";

interface Props {
  seat: Seat;
  angle: number;
  sweep: number;
  onAngle: (angle: number) => void;
}

export function AnalyzerControl({ seat, angle, sweep, onAngle }: Props) {
  const percent = Math.min(100, Math.round((sweep / FULL_SWEEP) * 100));
  return (
    <section className="control-section">
      <div className="section-heading">
        <h2>
          <RotateCw size={17} /> 检偏片 · {TUBES[seat].name}
        </h2>
        <span>扫描行程 {percent}%</span>
      </div>
      <label className="range-row">
        <span>转角</span>
        <input
          type="range"
          min={0}
          max={179}
          value={Math.round(angle)}
          onChange={(e) => onAngle(Number(e.currentTarget.value))}
          aria-label="检偏片转角"
        />
        <output>{Math.round(angle)}°</output>
      </label>
      <p className="fine-print">
        只显示{TUBES[seat].name}实际透过的条纹。转满 {FULL_SWEEP}°
        行程后，提交的明暗范围才完整可信。
      </p>
    </section>
  );
}
