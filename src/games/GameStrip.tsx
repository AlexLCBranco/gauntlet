import { gameLabel, readGameBoards } from "./gameBoards";
import "./games.css";

/**
 * GT-60: the thin strip on top of a game board: the way back, which game and day it is, and (until GT-61) that the
 * board is not in the backup yet.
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
      <span className="gs-game-backup" data-testid="game-strip-backup" title="Your backups do not have this board yet. It is only in this browser.">
        Not in your backup yet
      </span>
    </div>
  );
}

/** "Gauntlet · Knicks @ Rockets · 14 Dec": the tab's title on a game board. */
export function gameTabTitle(game: string): string {
  const g = readGameBoards()[game];
  return `Gauntlet · ${g ? gameLabel(g) : "Game board"}`;
}
