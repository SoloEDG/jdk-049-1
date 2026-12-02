import { useState } from "react";
import { MoveHorizontal, TriangleAlert } from "lucide-react";
import { DETENT_LABELS } from "@/features/optics/lib/geometry";

interface Props {
  detent: number;
  liveCount: number;
  onMove: (detent: number) => void;
}

/** 夹具由双方共用；移动会使旧挡位的读数失去对应。 */
export function FixtureControl({ detent, liveCount, onMove }: Props) {
  const [pending, setPending] = useState<number | null>(null);
  return (
    <section className="control-section">
      <div className="section-heading">
        <h2>
          <MoveHorizontal size={17} /> 夹具 · 实体姿态
        </h2>
        <span>双方共用</span>
      </div>
      <div className="segmented" role="group" aria-label="夹具挡位">
        {DETENT_LABELS.map((label, id) => (
          <button
            key={id}
            aria-pressed={detent === id}
            onClick={() => {
              if (id === detent) return;
              if (liveCount > 0) setPending(id);
              else onMove(id);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {pending !== null && (
        <div className="confirm" role="alert">
          <p>
            <TriangleAlert size={14} /> 移到{DETENT_LABELS[pending]}
            后，现有 {liveCount} 条公开记录将失去对应并被标出。一起移动？
          </p>
          <div>
            <button
              onClick={() => {
                onMove(pending);
                setPending(null);
              }}
            >
              一起移动
            </button>
            <button onClick={() => setPending(null)}>先不动</button>
          </div>
        </div>
      )}
    </section>
  );
}
