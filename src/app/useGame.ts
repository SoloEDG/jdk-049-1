import { useEffect, useState } from "react";
import {
  currentRun,
  getDoor,
  hasFinding,
  isOpen,
  liveRecords,
  loadGame,
  moveFixture,
  rotateAnalyzer,
  saveGame,
  submitMeasure,
  switchSeat,
  tryCollect,
  updateRun,
} from "@/features/progress";
import type { SubmitInput } from "@/features/progress";
import { jointCheck } from "@/features/measure";

export function useGame() {
  const [game, setGame] = useState(loadGame);
  const [saved, setSaved] = useState(true);
  const [collectOk, setCollectOk] = useState<boolean | null>(null);
  const door = getDoor(game.active);
  const run = currentRun(game);
  const live = liveRecords(run);
  const check = jointCheck(door, run.detent, live);
  const collected = hasFinding(game, door.id);

  useEffect(() => {
    setSaved(saveGame(game));
  }, [game]);

  const select = (id: string) => {
    if (!isOpen(game, id)) return;
    setGame((prev) => ({ ...prev, active: id }));
    setCollectOk(null);
  };
  const rotate = (angle: number) =>
    setGame((prev) =>
      updateRun(prev, {
        ...rotateAnalyzer(currentRun(prev), getDoor(prev.active), angle),
      }),
    );
  const submit = (input: SubmitInput) => {
    setCollectOk(null);
    setGame((prev) => updateRun(prev, submitMeasure(currentRun(prev), input)));
  };
  const move = (detent: number) => {
    setCollectOk(null);
    setGame((prev) => updateRun(prev, moveFixture(currentRun(prev), detent)));
  };
  const swap = () => setGame((prev) => updateRun(prev, switchSeat(currentRun(prev))));
  const hint = () =>
    setGame((prev) =>
      updateRun(prev, { hints: currentRun(prev).hints + 1 }),
    );
  const collect = () => {
    const result = tryCollect(game, door, check.keyGuess);
    setGame(result.game);
    setCollectOk(result.ok);
  };

  return {
    game,
    door,
    run,
    live,
    check,
    collected,
    saved,
    collectOk,
    select,
    rotate,
    submit,
    move,
    swap,
    hint,
    collect,
  };
}
