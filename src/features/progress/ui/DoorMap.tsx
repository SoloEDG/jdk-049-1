import { ArrowUpRight, Check, Lock } from "lucide-react";
import type { GameSave } from "@/shared/types";
import { hasFinding, isOpen } from "../model/game";
import { doors } from "../model/doors";

export function DoorMap({
  game,
  onSelect,
}: {
  game: GameSave;
  onSelect: (id: string) => void;
}) {
  return (
    <nav className="room-map" aria-label="机关门进度">
      <div className="section-heading">
        <h2>机关门</h2>
        <span>
          {game.findings.length} / {doors.length} 已开启
        </span>
      </div>
      {doors.map((door) => {
        const open = isOpen(game, door.id);
        const done = hasFinding(game, door.id);
        return (
          <button
            key={door.id}
            onClick={() => onSelect(door.id)}
            disabled={!open}
            aria-current={door.id === game.active ? "step" : undefined}
            className="room-row"
          >
            <span className="room-no">{door.code}</span>
            <span className="room-text">
              <strong>{door.name}</strong>
              <small>{door.material}</small>
            </span>
            {done ? (
              <Check size={17} aria-label="已开启" />
            ) : open ? (
              <ArrowUpRight size={17} />
            ) : (
              <Lock size={14} aria-label="未解锁" />
            )}
          </button>
        );
      })}
    </nav>
  );
}
