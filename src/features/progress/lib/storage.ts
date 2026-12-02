import type { GameSave } from "@/shared/types";
import { freshGame, isOpen } from "../model/game";
import { doors } from "../model/doors";

const key = "jdk-049-fringe-archive-v2";

export function loadGame(): GameSave {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return freshGame();
    const data = JSON.parse(raw) as GameSave;
    if (
      !data ||
      typeof data !== "object" ||
      !data.doors ||
      !Array.isArray(data.findings) ||
      !doors.some((d) => d.id === data.active)
    )
      return freshGame();
    for (const run of Object.values(data.doors)) {
      if (
        !run ||
        !Array.isArray(run.records) ||
        !Array.isArray(run.key) ||
        !Array.isArray(run.tones) ||
        typeof run.detent !== "number" ||
        typeof run.turn !== "number"
      )
        return freshGame();
    }
    return isOpen(data, data.active) ? data : { ...data, active: doors[0].id };
  } catch {
    return freshGame();
  }
}

export function saveGame(game: GameSave) {
  try {
    localStorage.setItem(key, JSON.stringify(game));
    return true;
  } catch {
    return false;
  }
}
