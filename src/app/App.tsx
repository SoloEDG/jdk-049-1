import {
  AudioLines,
  BookOpen,
  ChevronRight,
  CircleCheck,
  DoorOpen,
  Repeat,
} from "lucide-react";
import { AnalyzerControl, TubeStage, TUBES } from "@/features/optics";
import { FixtureControl } from "@/features/fixture";
import { CheckPanel, SubmitForm } from "@/features/measure";
import { Archive, DoorMap, doors } from "@/features/progress";
import { useGame } from "./useGame";

export function App() {
  const s = useGame();
  const next = doors[doors.findIndex((door) => door.id === s.door.id) + 1];
  const tube = TUBES[s.run.activeSeat];
  return (
    <>
      <header className="topbar">
        <div className="identity">
          <span className="mark">
            <AudioLines size={25} />
          </span>
          <div>
            <h1>条纹档案</h1>
            <p>FRINGE ARCHIVE · 双筒机关</p>
          </div>
        </div>
        <span className="save-state">
          <CircleCheck size={15} />{" "}
          {s.saved ? "本地进度已保存" : "本地进度保存失败"}
        </span>
      </header>
      <main className="layout">
        <aside className="left-rail">
          <DoorMap game={s.game} onSelect={s.select} />
          <Archive findings={s.game.findings} run={s.run} />
        </aside>
        <section className="work">
          <header className="room-title">
            <div>
              <p>
                机关门 <ChevronRight size={12} /> {s.door.code}
              </p>
              <h2>{s.door.name}</h2>
            </div>
            <span className="material">
              <BookOpen size={15} /> {s.door.material}
            </span>
          </header>
          <p className="door-brief">{s.door.brief}</p>
          <div className="turn-banner">
            <span>
              第 {s.run.turn} 轮 · 当前观测位：
              <strong>
                {tube.name}（{s.run.activeSeat === "A" ? "玩家一" : "玩家二"}）
              </strong>
            </span>
            <button onClick={s.swap}>
              <Repeat size={15} /> 换位
            </button>
          </div>
          <TubeStage
            key={s.door.id}
            door={s.door}
            run={s.run}
            onAnalyzer={s.rotate}
          />
          <footer className="stage-footer">
            <span>
              <i className={s.check.unique ? "ready-dot" : ""} />
              {s.collected
                ? "锁芯已开启"
                : s.check.unique
                  ? "共同证据支持唯一钥纹"
                  : `两筒互证不足，尚缺 ${s.check.missing} 处`}
            </span>
            {!s.collected && (
              <button
                className="scan-button collect"
                disabled={!s.check.unique}
                onClick={s.collect}
              >
                <DoorOpen size={16} /> 在观察台采证开门
              </button>
            )}
            {s.collected && next && (
              <button className="next" onClick={() => s.select(next.id)}>
                前往{next.name}
                <ChevronRight size={16} />
              </button>
            )}
            {s.collected && !next && <strong>全部机关门已开启</strong>}
          </footer>
          {s.collectOk === false && !s.collected && (
            <p className="collect-fail" role="alert">
              钥纹与锁芯不符——公开记录里可能有对错格的读数，请复核后再采证。
            </p>
          )}
        </section>
        <aside className="instrument" aria-label="操作面板">
          <AnalyzerControl
            seat={s.run.activeSeat}
            angle={s.run.analyzer[s.run.activeSeat]}
            sweep={s.run.sweepAccum[s.run.activeSeat]}
            onAngle={s.rotate}
          />
          {!s.collected && (
            <SubmitForm
              key={`${s.door.id}-${s.run.activeSeat}`}
              door={s.door}
              run={s.run}
              onSubmit={s.submit}
            />
          )}
          <FixtureControl
            detent={s.run.detent}
            liveCount={s.live.length}
            onMove={s.move}
          />
          <CheckPanel
            door={s.door}
            detent={s.run.detent}
            records={s.live}
            hints={s.run.hints}
            failedCollects={s.run.failedCollects}
            onHint={s.hint}
          />
        </aside>
      </main>
    </>
  );
}
