import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent, type PointerEvent as ReactPointerEvent, type ReactElement, type ReactNode, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { useValue, type Editor } from "tldraw";

import { useInjuries } from "../injuries/injuriesData";
import { useHidden } from "../rosters/hidden";
import { useDayMarks } from "../rosters/marks";
import { useRoster } from "../rosters/rosterData";
import { rosterKey, seasonOf, teamLines, type Line, type Roster } from "../rosters/rosters";
import { ROSTERS_TYPE, type RostersShape } from "../rosters/RostersShape";
import { usePassed } from "../rosters/usePassed";
import type { CalendarData } from "../slate/calendarkit";
import type { Kit } from "../slate/kit";
import { slateDayOf } from "../slate/today";
import { CLICK_SLOP } from "../widgets/holdPick";
import { closeSeriesBox, gameAddress, gameBoardIds, setSeriesBox, subscribeGameBoards, type OutPlayer, type SeriesBox } from "./gameBoards";
import { barSeries, isRotationsGame, playedWords, rotationsGame, type BarSeries } from "./series";

// The season series on a game board. GT-131: in the bar, always: the squares of calendarkit's own series pop-up, each a
// link, and who leads. GT-95: a click on who leads puts the whole pop-up on the board as a box: it stands over the
// whiteboard, at one place in the window on every page, and is no shape (no picture has it, nothing picks it).

type Game = CalendarData["games"][number];
type Props = { kit: Kit; editor: Editor; data: CalendarData; g: Game; tip: number; hideScore: boolean; box?: SeriesBox };

/** The room kept between the box and the window's edges. */
const EDGE = 8;

export function GameSeries(p: Props) {
  const { kit, editor, data, g, hideScore, box } = p;
  const s = useMemo(() => barSeries(data, g, hideScore), [data, g, hideScore]);
  const boards = useSyncExternalStore(subscribeGameBoards, gameBoardIds);
  // a game with a board opens it; this one's is open already, so it goes where the others go
  const link = useCallback((x: Game) => (x.gameId !== g.gameId && boards.has(x.gameId) ? gameAddress(x.gameId) : kit.hoopsjunkieLink?.(x)), [kit, boards, g.gameId]);
  if (!s) return null;
  const pin = (el: HTMLElement) => {
    if (!box) setSeriesBox(g.gameId, { x: el.getBoundingClientRect().left, y: el.getBoundingClientRect().bottom + EDGE });
    editor.getContainer().focus({ preventScroll: true });
  };
  return (
    <>
      <div className="ck-root ck-slate-widget gs-bar-series" data-testid="game-series" data-hide={hideScore || undefined} onMouseOver={nameLink} onClick={openBoard}>
        <Squares kit={kit} data={data} game={g.gameId} link={link} />
        <button type="button" data-testid="game-series-words" title={box ? undefined : "Keep all these games on the board, with who is out"} onClick={(e) => pin(e.currentTarget)}>
          {s.status}
        </button>
      </div>
      {box && createPortal(<Box {...p} box={box} s={s} />, editor.getContainer())}
    </>
  );
}

type Link = (g: Game) => string | undefined;
/** calendarkit's pop-up of the series, laid out for the bar by games.css: only its squares show. */
const Squares = ({ kit, data, game, link }: { kit: Kit; data: CalendarData; game: string; link: Link }) => useSeriesContent(kit, data, game, link);

const boardLink = (e: SyntheticEvent) => (e.target as Element).closest<HTMLAnchorElement>(`a[href^="${gameAddress("")}"]`);
/** Another game's board opens in this tab, as from the bar's other links to boards; calendarkit's squares open a new one. */
function openBoard(e: MouseEvent) {
  const a = boardLink(e);
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  window.location.assign(a.href);
}

/**
 * What calendarkit's pop-up of this game shows. Its kit gives the pop-up only as a hover hook, so the hook is opened once
 * for each schedule (and each change of where its squares lead), what it would draw is taken, and it is closed again before anything is on screen.
 */
function useSeriesContent(kit: Kit, data: CalendarData, game: string, link: Link): ReactNode {
  const { node, handlers, close } = kit.useSeriesPopup(data, { gameLink: link });
  const [got, setGot] = useState<{ data: CalendarData; link: Link; content: ReactNode }>();
  const asked = useRef<{ data: CalendarData; link: Link }>(undefined);
  useLayoutEffect(() => {
    if (got?.data === data && got.link === link) return;
    if (node) {
      setGot({ data, link, content: (node as ReactElement<{ children?: ReactNode }>).props.children });
      close();
    } else if (asked.current?.data !== data || asked.current.link !== link) {
      asked.current = { data, link };
      const chip = document.createElement("span");
      chip.setAttribute("data-series-game", game);
      handlers.onClick({ target: chip } as unknown as SyntheticEvent);
    }
  });
  return got?.content;
}

/** calendarkit's squares say "Open on hoopsjunkie", whatever the link: the ones that go elsewhere say where. */
function nameLink(e: SyntheticEvent) {
  const a = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
  const say = a && (isRotationsGame(a.href) ? "Open on Hoop Rotations" : boardLink(e) ? "Open this game's board" : "");
  if (!a || !say || a.title === say) return;
  a.setAttribute("aria-label", (a.getAttribute("aria-label") ?? "").replace(a.title, say));
  a.title = say;
}

function Box({ kit, editor, data, g, tip, hideScore, box, s }: Props & { box: SeriesBox; s: BarSeries }) {
  const el = useRef<HTMLDivElement>(null);
  // a game that is over opens on Hoop Rotations; one to come where the Slate's squares do
  const link = useCallback((x: Game) => rotationsGame(x) ?? kit.hoopsjunkieLink?.(x), [kit]);
  const content = useSeriesContent(kit, data, g.gameId, link);
  const press = useRef<{ x: number; y: number; left: number; top: number; moved: boolean }>(undefined);

  /** Draws it at a place, moved inside the window and under the bar. */
  const place = (x: number, y: number) => {
    const b = el.current;
    if (!b) return;
    const top = editor.getContainer().getBoundingClientRect().top + EDGE;
    b.style.left = `${Math.max(EDGE, Math.min(x, document.documentElement.clientWidth - b.offsetWidth - EDGE))}px`;
    b.style.top = `${Math.max(top, Math.min(y, window.innerHeight - b.offsetHeight - EDGE))}px`;
  };
  const kept = useRef(() => {});
  kept.current = () => !press.current?.moved && place(box.x, box.y);
  useLayoutEffect(() => kept.current(), [box.x, box.y]);
  useEffect(() => {
    const again = () => kept.current();
    const ro = new ResizeObserver(again);
    ro.observe(el.current!);
    window.addEventListener("resize", again);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", again);
    };
  }, []);

  const down = (e: ReactPointerEvent) => {
    if (e.button !== 0 || (e.target as Element).closest("button")) return;
    const r = el.current!.getBoundingClientRect();
    press.current = { x: e.clientX, y: e.clientY, left: r.left, top: r.top, moved: false };
  };
  const move = (e: ReactPointerEvent) => {
    const p = press.current;
    if (!p) return;
    // let go outside the window before it was a drag
    if (!(e.buttons & 1)) return drop();
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
    if (!p.moved) {
      if (Math.hypot(dx, dy) <= CLICK_SLOP) return;
      p.moved = true;
      // the box has the pointer from here on: the release is no click on a game's link
      el.current!.setPointerCapture(e.pointerId);
      el.current!.dataset.moving = "";
    }
    place(p.left + dx, p.top + dy);
  };
  const drop = () => {
    const p = press.current;
    press.current = undefined;
    if (!p?.moved) return;
    delete el.current!.dataset.moving;
    const r = el.current!.getBoundingClientRect();
    setSeriesBox(g.gameId, { ...box, x: r.left, y: r.top });
  };
  const shut = () => {
    closeSeriesBox(g.gameId);
    editor.getContainer().focus({ preventScroll: true });
  };

  return (
    <div
      ref={el}
      className="ck-root ck-slate-widget gs-series-box"
      role="dialog"
      aria-label="Season series"
      data-testid="series-box"
      data-hide={hideScore ? (g.status === "final" ? "lead" : "score") : undefined}
      onMouseOver={nameLink}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={drop}
      onPointerCancel={drop}
      onDragStart={(e) => e.preventDefault()}
    >
      <button type="button" className="gs-series-close" data-testid="series-box-close" title="Take this box off the board" aria-label="Take this box off the board" onClick={shut}>
        ✕
      </button>
      {content ?? <div className="ck-series-head">{s.status}</div>}
      {s.before.length > 0 && <Played editor={editor} g={g} tip={tip} before={s.before} box={box} />}
    </div>
  );
}

// ---- Who is out, and how many of the earlier games he played ----

type PlayedProps = { editor: Editor; g: Game; tip: number; before: readonly string[]; box: SeriesBox };
type Two = readonly [Roster | null | undefined, Roster | null | undefined];

function Played(p: PlayedProps) {
  const { g, tip } = p;
  const [away, home] = [g.awayTeam.teamTricode ?? "", g.homeTeam.teamTricode ?? ""];
  const season = seasonOf(g.gameId);
  const [a, h] = [useRoster(rosterKey(season, away)), useRoster(rosterKey(season, home))];
  const rosters: Two = [a.answer, h.answer];
  const started = usePassed(tip) || (!tip && g.dateEt < slateDayOf());
  // from the start on, today's injury list says nothing about that game any more
  return started ? <OutThen {...p} rosters={rosters} /> : <OutNow {...p} rosters={rosters} />;
}

const outOf = (lines: readonly Line[], team: string, hidden: readonly number[]): OutPlayer[] => lines.filter((l) => l.status === "out" && !hidden.includes(l.id)).map((l) => ({ id: l.id, name: l.name, full: l.full, team }));

/** Before the start: who is out as the Rosters widget says it (the owner's marks, else ESPN's list). Kept with the box. */
function OutNow({ g, before, box, rosters }: PlayedProps & { rosters: Two }) {
  const [a, h] = rosters;
  const hurt = useInjuries();
  const marks = useDayMarks(g.dateEt);
  const [hiddenA, hiddenH] = [useHidden(a?.team ?? ""), useHidden(h?.team ?? "")];
  const out = useMemo(() => {
    const list = hurt.answer?.players ?? [];
    return [...(a ? outOf(teamLines(a, list, marks), a.team, hiddenA) : []), ...(h ? outOf(teamLines(h, list, marks), h.team, hiddenH) : [])];
  }, [a, h, hurt.answer, marks, hiddenA, hiddenH]);
  const whole = !!a && !!h && !!hurt.answer;
  useEffect(() => {
    if (whole && JSON.stringify(out) !== JSON.stringify(box.out)) setSeriesBox(g.gameId, { ...box, out });
  }, [whole, out, box, g.gameId]);
  return <OutLines out={out} before={before} rosters={rosters} />;
}

/** From the start on: who was out as a Rosters widget on this board kept it, else as the box last saw it. */
function OutThen({ editor, g, before, box, rosters }: PlayedProps & { rosters: Two }) {
  const kept = useValue(
    "the game's kept rosters",
    () => editor.store.query.records("shape", () => ({ type: { eq: ROSTERS_TYPE } })).get().map((x) => (x as RostersShape).props).find((x) => x.game === g.gameId && x.kept),
    [editor, g.gameId],
  );
  const out = kept?.kept ? [...outOf(kept.kept.away, kept.away, kept.kept.hidden), ...outOf(kept.kept.home, kept.home, kept.kept.hidden)] : (box.out ?? []);
  return <OutLines out={out} before={before} rosters={rosters} />;
}

function OutLines({ out, before, rosters }: { out: readonly OutPlayer[]; before: readonly string[]; rosters: Two }) {
  const lines = out.map((p) => ({ p, words: playedWords(p, before, rosters.find((r) => r?.team === p.team)) })).filter((l) => l.words);
  if (!lines.length) return null;
  return (
    <div className="gs-series-out" data-testid="series-box-out">
      <p>Out for this game. Did they play the earlier ones?</p>
      {lines.map(({ p, words }) => (
        <div key={p.id} data-testid="series-box-played" title={p.full}>
          {words}
        </div>
      ))}
    </div>
  );
}
