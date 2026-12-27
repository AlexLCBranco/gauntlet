import { useEffect, useMemo, useState } from "react";

import { gameAddress, gameLabel, type ListedGame } from "../../games/gameBoards";
import { LadderLink, useGameBoards, useLadderBoards } from "../../games/GameBoardList";
import { listedOn } from "../../games/ladderBoards";
import { dayAndMonth, shortDay } from "../flip";
import { listedDay, type ListedBoard } from "../list";
import { WEEK, monthDays, monthList, monthName } from "../month";
import { boardHas } from "../words";
import { Thumb } from "./Thumb";

/** How many lines of game boards a day shows; with more, the last line is "+3 more". */
const GAME_LINES = 2;

/** Today, as the boards' days are told (list.ts). */
export const todayIso = () => listedDay({ day: null, savedAt: new Date().toISOString() });

/**
 * GT-75 (owner, 2026-12-18: "a library type page where i get to select a board"): Saved boards opens here. One month on
 * screen, never scrolled: every day with a board is a tile with its picture (two boards, two pictures side by side) and
 * that night's game boards under it; the other days are faint. A week with nothing saved is a thin row, so the tiles of
 * the others are as big as the window allows. A click on a picture opens that board. The search keeps lit only the days
 * whose boards have the words, and lists them all, whatever their month. `seen`: the board just looked at, marked.
 */
export function PickBoard({ boards, month, setMonth, open, seen }: { boards: readonly ListedBoard[]; month: string; setMonth: (month: string) => void; open: (file: string) => void; seen: string | null }) {
  useEffect(() => {
    document.title = "Saved boards — Gauntlet";
  }, []);
  const today = todayIso();
  const over = useLadderBoards().over;
  const months = useMemo(() => monthList([...boards.map((b) => listedDay(b)), ...over.map(listedOn)], today), [boards, over, today]);
  const at = months.indexOf(month);
  const older = months[at + 1];
  const newer = months[at - 1];

  const [search, setSearch] = useState("");
  const typed = search.trim();
  const hits = useMemo(() => boards.filter((b) => boardHas(b, search)), [boards, search]);
  const lit = useMemo(() => new Set(hits.map((b) => b.file)), [hits]);

  const byDay = useMemo(() => group(boards, (b) => listedDay(b)), [boards]);
  const games = useGameBoards();
  const gamesByDay = useMemo(() => group(games, (g) => g.day ?? ""), [games]);
  // GT-137: a finished ladder's board is under the day of its last bet, also on a day with no board of its own
  const laddersByDay = useMemo(() => group(over, listedOn), [over]);

  /** The day whose whole list of game boards is open. */
  const [allGames, setAllGames] = useState<string | null>(null);
  useEffect(() => {
    if (!allGames) return;
    const away = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as HTMLElement).closest(".lib-tile-all, .lib-tile-more")) setAllGames(null);
    };
    window.addEventListener("keydown", away);
    window.addEventListener("pointerdown", away);
    return () => {
      window.removeEventListener("keydown", away);
      window.removeEventListener("pointerdown", away);
    };
  }, [allGames]);

  const days = monthDays(month);
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, i) => days.slice(i * 7, i * 7 + 7));
  const rows = weeks.map((w) => (w.some((d) => byDay.has(d)) ? "minmax(0, var(--lib-tile-h))" : w.some((d) => laddersByDay.has(d)) ? "52px" : "34px")).join(" ");
  const empty = !days.some((d) => byDay.has(d) || laddersByDay.has(d));

  return (
    <main className="lib-all" data-testid="pick-board" data-month={month}>
      <header className="lib-all-head">
        <a className="lib-bar-back" href="/" data-testid="saved-boards-whiteboard">
          ← Whiteboard
        </a>
        <h1>Pick a board</h1>
        <div className="lib-all-month">
          <button type="button" className="lib-flip" data-testid="pick-month-older" aria-label="The month before" title="The month before" disabled={!older} onClick={() => older && setMonth(older)}>
            ‹
          </button>
          <select data-testid="pick-month" aria-label="Month" title="Pick a month" value={month} onChange={(e) => setMonth(e.target.value)}>
            {months.map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </select>
          <button type="button" className="lib-flip" data-testid="pick-month-newer" aria-label="The month after" title="The month after" disabled={!newer} onClick={() => newer && setMonth(newer)}>
            ›
          </button>
          <button type="button" className="lib-bar-add" data-testid="pick-today" title="Go to this month" onClick={() => setMonth(today.slice(0, 7))}>
            Today
          </button>
        </div>
        <input
          className="lib-all-search"
          type="search"
          placeholder="Find a team or a word"
          aria-label="Find a team or a word"
          data-testid="pick-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoFocus
        />
      </header>
      {typed && (
        <div className="lib-all-hits" data-testid="pick-hits">
          <span>{hits.length ? `${hits.length} ${hits.length === 1 ? "board has" : "boards have"} "${typed}":` : `No board has "${typed}".`}</span>
          {[...hits].reverse().map((b) => (
            <button key={b.file} type="button" className="lib-bar-add" data-testid="pick-hit" onClick={() => open(b.file)}>
              {dayAndMonth(listedDay(b))} · {b.page}
            </button>
          ))}
        </div>
      )}
      {empty && (
        <p className="lib-all-empty" data-testid="pick-empty">
          Nothing saved in {monthName(month)}.
        </p>
      )}
      <div className="lib-all-week" aria-hidden="true">
        {WEEK.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div className="lib-all-grid" style={{ gridTemplateRows: rows }} data-testid="pick-grid">
        {days.map((d, i) => {
          if (!d) return <span key={`blank-${i}`} />;
          const here = byDay.get(d);
          const number = (
            <span className="lib-tile-day">
              {Number(d.slice(8))}
              {d === today && <small>Today</small>}
            </span>
          );
          const ended = laddersByDay.get(d) ?? [];
          const ladderLinks = ended.length > 0 && (
            <div className="lib-tile-games lib-tile-ladders" data-testid="day-ladder-boards" data-day={d}>
              {ended.map((l) => (
                <LadderLink key={l.id} ladder={l} />
              ))}
            </div>
          );
          if (!here)
            return (
              <div key={d} className={ladderLinks ? "lib-tile lib-tile--ladders" : "lib-tile lib-tile--empty"} data-testid="pick-tile" data-day={d} data-today={d === today || undefined}>
                {number}
                {ladderLinks}
              </div>
            );
          const night = gamesByDay.get(d) ?? [];
          return (
            <div key={d} className="lib-tile" data-testid="pick-tile" data-day={d} data-has="board" data-today={d === today || undefined}>
              <div className="lib-tile-boards" style={{ gridTemplateColumns: `repeat(${here.length < 3 ? here.length : Math.ceil(Math.sqrt(here.length))}, minmax(0, 1fr))` }}>
                {here.map((b) => (
                  <button
                    key={b.file}
                    type="button"
                    className="lib-tile-open"
                    data-testid="pick-open"
                    data-file={b.file}
                    aria-label={`${shortDay(d)}: ${b.page}`}
                    aria-current={b.file === seen ? "true" : undefined}
                    title={lit.has(b.file) ? `Open ${shortDay(d)}: ${b.page}` : "This board does not have these words"}
                    disabled={!lit.has(b.file)}
                    onClick={() => open(b.file)}
                  >
                    <Thumb file={b.file} has={!!b.picture} day={b.page} />
                    {b.file === seen && <span className="lib-tile-seen">You were here</span>}
                  </button>
                ))}
                {number}
              </div>
              {night.length > 0 && (
                <div className="lib-tile-games" data-testid="day-game-boards" data-day={d}>
                  {night.slice(0, night.length > GAME_LINES ? GAME_LINES - 1 : GAME_LINES).map((g) => (
                    <GameLink key={g.id} game={g} />
                  ))}
                  {night.length > GAME_LINES && (
                    <button type="button" className="lib-tile-more" data-testid="pick-more-games" aria-expanded={allGames === d} title="See all the game boards of this day" onClick={() => setAllGames(allGames === d ? null : d)}>
                      +{night.length - GAME_LINES + 1} more
                    </button>
                  )}
                </div>
              )}
              {ladderLinks}
              {allGames === d && (
                <div className="lib-tile-all" data-testid="pick-all-games">
                  {night.map((g) => (
                    <GameLink key={g.id} game={g} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}

function GameLink({ game: g }: { game: ListedGame }) {
  return (
    <a href={gameAddress(g.id)} data-testid="day-game-board" data-game={g.id} title={`Open the board of ${gameLabel(g)}`}>
      {`${g.away || "TBD"} @ ${g.home || "TBD"}`}
    </a>
  );
}

function group<T>(list: readonly T[], key: (t: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const t of list) {
    const k = key(t);
    const had = m.get(k);
    if (had) had.push(t);
    else m.set(k, [t]);
  }
  return m;
}
