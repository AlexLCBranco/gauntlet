import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react";
import { react, useEditor, useValue, type Editor } from "tldraw";

import { gameAddress, gameBoardIds, gameBoardsOfDay, matchIdOf, subscribeGameBoards, teamsText } from "../games/gameBoards";
import { dayLineOf, SPORT_BOARDS, sportBoardsText, type Crumb, type DayLine as Line, type GameCrumb } from "./dayLine";
import { goToPage, pagesNow } from "./extrasPage";
import { realDayOf } from "./pageDay";
import { daysOfPages } from "./pageDayLive";
import "./dayLine.css";

// GT-163: the line on top of the whiteboard's pages of a day (dayLine.ts). It stands beside the toolbar, over no Slate,
// and is no shape: no copied picture has it.

/** The day's game boards, as the line names them. */
const gamesOf = (day: string): GameCrumb[] => gameBoardsOfDay(day).map((g) => ({ id: g.id, words: teamsText(g), sport: matchIdOf(g.id) ? "football" : "nba" }));

/** Keeps the list of sport boards for the game boards' own line (this tab and others). Returns a stop function. */
export function keepSportBoards(editor: Editor): () => void {
  return react("sport boards", () => {
    const text = sportBoardsText(pagesNow(editor));
    try {
      if (localStorage.getItem(SPORT_BOARDS) !== text) localStorage.setItem(SPORT_BOARDS, text);
    } catch {
      // Storage full: a game's line goes straight from the day to the game.
    }
  });
}

/** Less room than this right of the toolbar, and the line stands under it. */
const MIN_ROOM = 150;
/** The room right of the toolbar, which stands in the middle and is as wide as the tools the owner put in it. */
function useRoom(): number {
  const [room, setRoom] = useState(MIN_ROOM);
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      const bar = document.querySelector(".gk-toolbar")?.getBoundingClientRect();
      if (bar) setRoom(Math.floor(window.innerWidth - bar.right - 16));
    };
    const ro = new ResizeObserver(measure);
    const find = () => {
      const bar = document.querySelector(".gk-toolbar");
      if (!bar) return void (raf = requestAnimationFrame(find));
      ro.observe(bar);
      measure();
    };
    find();
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return room;
}

export function DayLine() {
  const editor = useEditor();
  const boards = useSyncExternalStore(subscribeGameBoards, gameBoardIds);
  const room = useRoom();
  const day = useValue("day of the line", () => realDayOf(daysOfPages(editor), editor.getCurrentPageId()), [editor]);
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  const games = useMemo(() => (day ? gamesOf(day) : []), [day, boards]);
  // a text, so a change on the page that changes nothing here redraws nothing
  const text = useValue(
    "day line",
    () => day && JSON.stringify(dayLineOf(pagesNow(editor), editor.getCurrentPageId(), day, games)),
    [editor, day, games],
  );
  if (!text) return null;
  const line = JSON.parse(text) as Line;
  const under = room < MIN_ROOM;
  return (
    <nav className="gauntlet-day-line" data-under={under || undefined} style={under ? undefined : { maxWidth: room }} aria-label="Boards of this day" data-testid="day-line">
      {line.path.map((c, i) => (
        <span key={i}>
          {i > 0 && <Next />}
          <PageLink c={c} day={line.day} editor={editor} />
        </span>
      ))}
      {(line.pages.length > 0 || line.games.length > 0) && <Next />}
      {line.pages.map((c) => (
        <PageLink key={c.page} c={c} day={line.day} editor={editor} />
      ))}
      {line.games.length > 0 && <Games key={line.path.at(-1)!.page} games={line.games} />}
    </nav>
  );
}

const Next = () => (
  <span className="gauntlet-day-line__next" aria-hidden="true">
    ›
  </span>
);
/** A press on the line must not take the keys away from the whiteboard. */
const keepFocus = (e: ReactPointerEvent) => e.preventDefault();

function PageLink({ c, day, editor }: { c: Crumb; day: string; editor: Editor }) {
  if (c.here)
    return (
      <b aria-current="page" title="You are here">
        {c.words}
      </b>
    );
  // the day's own board has left the whiteboard: the Library opens on it
  if (!c.page) return <a href={`/library/?date=${day}`}>{c.words}</a>;
  return (
    <button
      type="button"
      title={`Go to ${c.words}`}
      onPointerDown={keepFocus}
      onClick={() => {
        goToPage(editor, c.page!);
        editor.focus();
      }}
    >
      {c.words}
    </button>
  );
}

/** One game: its link. More: a button that lists them. */
function Games({ games }: { games: readonly GameCrumb[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const press = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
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
  const link = (g: GameCrumb) => (
    <a key={g.id} href={gameAddress(g.id)} data-testid="day-line-game" data-game={g.id} title="Open this game's board">
      {g.words}
    </a>
  );
  if (games.length === 1) return link(games[0]!);
  return (
    <span ref={box} className="gauntlet-day-line__games">
      <button type="button" data-testid="day-line-games" aria-expanded={open} title="See the game boards" onPointerDown={keepFocus} onClick={() => setOpen(!open)}>
        {games.length} game boards ▾
      </button>
      {open && <span className="gauntlet-day-line__list">{games.map(link)}</span>}
    </span>
  );
}
