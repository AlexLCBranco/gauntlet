import { gameLabel, readGameBoards } from "./gameBoards";
import "./games.css";

/**
 * GT-60: the thin strip on top of a game board: the way back, and which game and day it is. (GT-61: game boards are
 * in every backup, so its "Not in your backup yet" is gone.)
 */
export function GameStrip({ game }: { game: string }) {
  const g = readGameBoards()[game];
  return (
    <div className="gs-game-strip" data-testid="game-strip" data-game={game}>
      <a href="/" data-testid="game-strip-back">
        ‹ Back to whiteboard
      </a>
      <span className="gs-game-title" data-testid="game-strip-title">
        {g ? gameLabel(g) : "Game board"}
      </span>
    </div>
  );
}

/** "Gauntlet · Knicks @ Rockets · 14 Dec": the tab's title on a game board. */
export function gameTabTitle(game: string): string {
  const g = readGameBoards()[game];
  return `Gauntlet · ${g ? gameLabel(g) : "Game board"}`;
}
