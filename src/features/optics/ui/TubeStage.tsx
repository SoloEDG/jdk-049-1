import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import type { Door, DoorRun } from "@/shared/types";
import { TUBES } from "../lib/geometry";
import { drawDeck, layout } from "../lib/render";

interface Props {
  door: Door;
  run: DoorRun;
  onAnalyzer: (angle: number) => void;
}

export function TubeStage({ door, run, onAnalyzer }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ pointer: number; x: number; angle: number } | null>(
    null,
  );
  const [size, setSize] = useState({ width: 1080, height: 514 });

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    node.width = Math.max(1, Math.round(size.width * dpr));
    node.height = Math.max(1, Math.round(size.height * dpr));
    ctx.scale(dpr, dpr);
    drawDeck(ctx, size.width, size.height, door, run);
  }, [size, door, run]);

  function overActive(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const p = layout(rect.width, rect.height)[run.activeSeat];
    return Math.hypot(x - p.cx, y - p.cy) <= p.r + 10;
  }

  return (
    <section className="stage deck" aria-label="双筒观察台">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="双筒视野，在观测筒上左右拖动或用方括号键旋转检偏片"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          if (!overActive(event)) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = {
            pointer: event.pointerId,
            x: event.clientX,
            angle: run.analyzer[run.activeSeat],
          };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start || start.pointer !== event.pointerId) return;
          const delta = ((event.clientX - start.x) * 0.45) % 180;
          onAnalyzer(start.angle + delta);
        }}
        onPointerUp={(event) => {
          if (drag.current?.pointer === event.pointerId) drag.current = null;
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onKeyDown={(event) => {
          const step = event.shiftKey ? 10 : 1;
          if (event.key === "[") {
            event.preventDefault();
            onAnalyzer(run.analyzer[run.activeSeat] - step);
          } else if (event.key === "]") {
            event.preventDefault();
            onAnalyzer(run.analyzer[run.activeSeat] + step);
          }
        }}
      />
      <div className="tube-tags">
        {(["A", "B"] as const).map((seat) => (
          <span
            key={seat}
            className={seat === run.activeSeat ? "tube-tag active" : "tube-tag"}
          >
            {TUBES[seat].name} · {seat === "A" ? "玩家一" : "玩家二"}
            {seat === run.activeSeat ? " · 观测中" : " · 已遮蔽"}
          </span>
        ))}
      </div>
    </section>
  );
}
