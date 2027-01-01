import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Editor } from "tldraw";

import { kitReady } from "../slate/kit";
import { footyKitReady } from "../slate/sport/footyKit";
import { dayAddress, hasSportBoard, SPORT_BOARDS } from "../pages/dayLine";
import { SPORT_NAMES } from "../pages/daySports";
import { WidgetBoundary } from "../widgets/WidgetBoundary";
import { backAddress, gameAddress, gameBoardIds, gameBoardsOfDay, gameLabel, longDay, matchIdOf, readGameBoards, setGameScores, stepGame, subscribeGameBoards, teamsText, type GameBoard } from "./gameBoards";
import { NightButton } from "./NightButton";
import "./games.css";
import "./narrowBar.css";

/** The game's card, calendarkit's own code: loaded once the bar is there. */
const GameBarCard = lazy(async () => {
  await kitReady();
  return import("./GameBarCard");
});
/** GT-145: a football match's card, footykit's own code. */
const MatchBarCard = lazy(async () => {
  await footyKitReady();
  return import("./MatchBarCard");
});

/** The board's line in the list, kept up to date. */
function useGameBoard(game: string): GameBoard | undefined {
  // the set of ids is a new one each time the list changes
  useSyncExternalStore(subscribeGameBoards, gameBoardIds);
  return readGameBoards()[game];
}

const onStorage = (fn: () => void) => {
  window.addEventListener("storage", fn);
  return () => window.removeEventListener("storage", fn);
};
const sportBoards = () => {
  try {
    return localStorage.getItem(SPORT_BOARDS);
  } catch {
    return null;
  }
};
/** GT-163: the start of the line, "Tue 29 Dec › NBA ›", before the game's name: the sport only when it has a board that day. */
function DayPath({ day, sport }: { day: string; sport: "nba" | "football" }) {
  const under = hasSportBoard(useSyncExternalStore(onStorage, sportBoards), day, sport);
  return (
    <span className="gs-bar-day">
      <a href={dayAddress(day)} data-testid="game-strip-day" title="Go to the board of this day">
        {longDay(day)}
      </a>
      <span aria-hidden="true">›</span>
      {under && (
        <>
          <a href={dayAddress(day, sport)} data-testid="game-strip-sport" title={`Go to the ${SPORT_NAMES[sport]} board of this day`}>
            {SPORT_NAMES[sport]}
          </a>
          <span aria-hidden="true">›</span>
        </>
      )}
    </span>
  );
}

const teamsOf = (g: GameBoard | undefined) => (g ? teamsText(g) : "Game board");

/**
 * GT-73: the game's name. When its night has other game boards: ‹ › beside it step to them, and a click on it lists
 * them. The list is outside the bar (the bar cuts what sticks out of it).
 */
function GameName({ game, g }: { game: string; g: GameBoard | undefined }) {
  const [open, setOpen] = useState(false);
  const name = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const night = g?.day ? gameBoardsOfDay(g.day) : [];
  const [before, after] = [stepGame(night, game, -1), stepGame(night, game, 1)];
  useEffect(() => {
    if (!open) return;
    const press = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!list.current?.contains(t) && !name.current?.contains(t)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("keydown", key, true);
    };
  }, [open]);
  if (!before || !after)
    return (
      <span className="gs-game-title" data-testid="game-strip-title">
        {teamsOf(g)}
      </span>
    );
  return (
    <span className="gs-bar-name">
      <a href={gameAddress(before)} className="gs-bar-step" data-testid="game-bar-before" title="The game board before this one, same night" aria-label="The game board before this one, same night">
        ‹
      </a>
      <button ref={name} type="button" className="gs-game-title" data-testid="game-strip-title" aria-expanded={open} title="See all game boards of this night" onClick={() => setOpen(!open)}>
        {teamsOf(g)}
      </button>
      <a href={gameAddress(after)} className="gs-bar-step" data-testid="game-bar-after" title="The next game board, same night" aria-label="The next game board, same night">
        ›
      </a>
      {open &&
        createPortal(
          <div ref={list} className="gs-bar-night" data-testid="game-bar-night">
            <p>Game boards this day</p>
            {night.map((o) => (
              <a key={o.id} href={gameAddress(o.id)} data-game={o.id} aria-current={o.id === game ? "page" : undefined}>
                {teamsOf(o)}
                {o.id === game && <small> (you are here)</small>}
              </a>
            ))}
          </div>,
          document.body,
        )}
    </span>
  );
}

/**
 * GT-72: the bar across the top of a game board, the same on every page of it (it replaces GT-60's thin strip): the way
 * back and which game and day it is, the game as its Slate card shows it but laid out wide, its notes, and the links to
 * both teams' calendars (GT-145: a football match's, to the match on other sites). It is no shape: it stands above the whiteboard, whose page starts under it, so it can't be
 * picked, moved or deleted and nothing is drawn below it. One height always (games.css, --gs-bar-h).
 */
export function GameBar({ game, editor }: { game: string; editor: Editor | null }) {
  const g = useGameBoard(game);
  const match = matchIdOf(game);
  return (
    <header className="gs-game-bar" data-testid="game-strip" data-game={game} data-sport={match ? "football" : "nba"}>
      <div className="gs-bar-where">
        <span className="gs-bar-line" data-testid="game-bar-line">
          {g?.day && <DayPath day={g.day} sport={match ? "football" : "nba"} />}
          <span className="gs-bar-name">
            <GameName game={game} g={g} />
            {editor && <NightButton game={game} day={g?.day ?? ""} hideScore={!!g?.hideScore} editor={editor} />}
          </span>
        </span>
        <span className="gs-bar-day">
          <a href={backAddress(g?.day)} data-testid="game-strip-back">
            ‹ Back<span className="gs-bar-more-words"> to whiteboard</span>
          </a>
          <button type="button" data-testid="game-bar-scores" title={g?.hideScore ? "Show this game's score here" : "Hide this game's score here"} onClick={() => setGameScores(game, !g?.hideScore)}>
            {g?.hideScore ? "Show score" : "Hide score"}
          </button>
        </span>
      </div>
      {editor && (
        <WidgetBoundary kind="slate">
          <Suspense fallback={<p className="gs-bar-note">Loading the game…</p>}>
            {match ? (
              <MatchBarCard game={game} match={match} day={g?.day ?? ""} hideScore={!!g?.hideScore} editor={editor} />
            ) : (
              <GameBarCard game={game} day={g?.day ?? ""} hideScore={!!g?.hideScore} box={g?.series} editor={editor} />
            )}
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
