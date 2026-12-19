import { lazy, Suspense, useSyncExternalStore } from "react";
import type { Editor } from "tldraw";

import { kitReady } from "../slate/kit";
import { WidgetBoundary } from "../widgets/WidgetBoundary";
import { gameBoardIds, gameLabel, longDay, readGameBoards, setGameScores, subscribeGameBoards, type GameBoard } from "./gameBoards";
import "./games.css";

/** The game's card, calendarkit's own code: loaded once the bar is there. */
const GameBarCard = lazy(async () => {
  await kitReady();
  return import("./GameBarCard");
});

/** The board's line in the list, kept up to date. */
function useGameBoard(game: string): GameBoard | undefined {
  // the set of ids is a new one each time the list changes
  useSyncExternalStore(subscribeGameBoards, gameBoardIds);
  return readGameBoards()[game];
}

/**
 * GT-72: the bar across the top of a game board, the same on every page of it (it replaces GT-60's thin strip): the way
 * back and which game and day it is, the game as its Slate card shows it but laid out wide, its notes, and the links to
 * both teams' calendars. It is no shape: it stands above the whiteboard, whose page starts under it, so it can't be
 * picked, moved or deleted and nothing is drawn below it. One height always (games.css, --gs-bar-h).
 */
export function GameBar({ game, editor }: { game: string; editor: Editor | null }) {
  const g = useGameBoard(game);
  return (
    <header className="gs-game-bar" data-testid="game-strip" data-game={game}>
      <div className="gs-bar-where">
        <a href="/" data-testid="game-strip-back">
          ‹ Back to whiteboard
        </a>
        <span className="gs-game-title" data-testid="game-strip-title">
          {g ? `${g.away || "TBD"} @ ${g.home || "TBD"}` : "Game board"}
        </span>
        <span className="gs-bar-day">
          {g?.day && <span data-testid="game-strip-day">{longDay(g.day)}</span>}
          <button type="button" data-testid="game-bar-scores" title={g?.hideScore ? "Show this game's score here" : "Hide this game's score here"} onClick={() => setGameScores(game, !g?.hideScore)}>
            {g?.hideScore ? "Show score" : "Hide score"}
          </button>
        </span>
      </div>
      {editor && (
        <WidgetBoundary kind="slate">
          <Suspense fallback={<p className="gs-bar-note">Loading the game…</p>}>
            <GameBarCard game={game} day={g?.day ?? ""} hideScore={!!g?.hideScore} editor={editor} />
          </Suspense>
        </WidgetBoundary>
      )}
    </header>
  );
}

/** "Gauntlet · Knicks @ Rockets · 14 Dec": the tab's title on a game board. */
export function gameTabTitle(game: string): string {
  const g = readGameBoards()[game];
  return `Gauntlet · ${g ? gameLabel(g) : "Game board"}`;
}
