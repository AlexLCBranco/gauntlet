import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent as ReactFocusEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { useEditor, useValue, type Editor } from "tldraw";

import { fitBoard } from "../../boards/fit";
import { arriveDeltaNow, windowSize } from "../../pages/arrive";
import { pageBox } from "../../pages/keepFilled";
import { SHEET } from "../../pages/sheet";
import { useInExport } from "../../whiteboard/exportStyles";
import type { CalendarData } from "../calendarkit";
import { ScoreCovers, toggleScores } from "../hideScores";
import { BoardButtons } from "../../games/BoardButtons";
import { boardInfoOf } from "../../games/boardInfo";
import { useNightCold, useSlateHover } from "../hover";
import { useLinkPress } from "../linkPress";
import { getKit, KIT_CHECK_MS, kitReady, subscribeKit, type Kit } from "../kit";
import { DateBar } from "../DateBar";
import { colsFor, lastRowCount, lastRowShift } from "../columns";
import { useNoteScroll } from "../noteScroll";
import { copyCardWidth, retrySlateData, slateRoom, storesOf, useNightOdds, useSlateData, watch as watchNbaKit } from "../SlateWidget";
import { slateSizeOf } from "../slateMemory";
import { usePopScale } from "../popScale";
import { SLATE_TIME_ZONE, slateDateLabel, slateDayOf, stepSlateDate } from "../today";
import { countdownOf, countdownTip, startTime, type Starter } from "./countdown";
import { FOOTY_POPUPS, useFootyPopups, useFootyPress } from "./footyHover";
import { useFootyNotes } from "./footyNotes";
import { checkFootyKit, getFootyKit, subscribeFootyKit, type FootyKit } from "./footyKit";
import type { FootyData } from "./footyPinned";
import { isMine, SPORT_SLATE_TYPE, withNba, type SportSlateShape } from "./SportSlateShape";
import "./sport.css";

// The Football Slate widget's content (GT-14), footykit's code: loaded
// (lazily, by SportSlateShape.tsx) with the first one a page shows. The
// cards are footykit's own, one `SlateMatchCard` per match of the day
// (`slateMatches`: the day starts at 05:00 São Paulo time, so a 04:30 start
// is on the day before), under footykit's header line, in two columns as
// the NBA Slate. Each card brings its live score and odds (`live`: one
// request per day however many cards and widgets show it).
//
// GT-21, the Combined Slate (`sports` "nba+football"): the same day's NBA
// games too, calendarkit's own cards (its kit's `SlateGame`, one per game of
// `slateNight`), with a small sport mark on each. An NBA game
// counts for the Slate day it starts on (the same 05:00 rule), not for the
// NBA's own date: the nights either side are looked through.
//
// GT-25, its layout: one block per sport, the NBA's on top ("NBA will always
// be the priority", owner 2026-12-07), each under a thin heading ("NBA · 7",
// "Football · 8") and in start-time order. The NBA card sets the size: a cell
// is an NBA card (509 × 78) and nothing more, the cell's line its only border.
// The football cards adjust: drawn smaller (owner, 2026-12-08: 91%, 509 wide)
// so both blocks are the same width.
//
// GT-24, notes (the shape's `hideNotes` false; hidden on a new Slate): each NBA card is the NBA Slate widget's own
// card with its note box (calendarkit's live copy of that one game, `NbaNoteCard`), at the size it has there, never
// squeezed (owner, 2026-12-08: "the nba cards should keep their size … the soccer slate has to adjust"): every cell is
// as wide as the widest NBA card, each row as tall as its tallest card, and a
// football card sits at its own size, centred in its cell.
//
// GT-29, the football cards' notes: footykit's own note box (its kit's card with `notes`, footykit's store: the
// match's note, the same in footykit), made to behave as the NBA Slate widget's (./footyNotes.ts). Hidden on a new
// Slate (owner, 2026-12-08: with notes on show a whole day "would be way too big"); the bar's switch shows them.

// Two columns at first, as the NBA Slate (a one-match day: its one card); GT-34: 1, 2 or 3, chosen in the date bar
// (../columns.ts), on an NBA + Football Slate per sport block.

// GT-57 (owner, 2026-12-14: "they should work as one slate"), "NBA + My Slate" only: one grid, the NBA games first,
// then the picked matches straight after (the first in the free spot of the last NBA row), no "My Slate" heading. A
// football card takes exactly one NBA spot: fitted inside an NBA card's width and height (fitOneGrid), and the
// columns and "Last row" count all the cards together. GT-64 (owner, 2026-12-16): "NBA + Football" the same, on a day
// with both; a day with only one of them keeps its one block (GT-25).

// footykit's data: fetched and indexed once per kit (its loader keeps the
// one promise), shared by every Football Slate on every page. The font is
// waited for too, so the first sizing measures the cards' real text.
type Data = { status: "idle" | "loading" | "failed" } | { status: "ready"; data: FootyData };
let data: Data = { status: "idle" };
const dataSubs = new Set<() => void>();
const setData = (d: Data) => {
  data = d;
  dataSubs.forEach((f) => f());
};
subscribeFootyKit(() => setData({ status: "idle" }));
const FONT = '400 14px "Inter fk"';
function load(kit: FootyKit) {
  if (data.status === "loading" || data.status === "ready") return;
  setData({ status: "loading" });
  const font = document.fonts?.load(FONT).catch(() => []);
  Promise.all([kit.loadFootyData(SLATE_TIME_ZONE), font]).then(
    ([d]) => getFootyKit() === kit && setData({ status: "ready", data: d }),
    () => getFootyKit() === kit && setData({ status: "failed" }),
  );
}
const subscribeData = (fn: () => void) => {
  dataSubs.add(fn);
  return () => void dataSubs.delete(fn);
};

// While any Football Slate is on screen: every KIT_CHECK_MS, and when the
// tab comes back, look for a newer kit (as the NBA Slate does, GT-5).
let watching = 0;
let stopWatch = () => {};
function watch() {
  if (watching++ === 0) {
    const check = () => document.visibilityState === "visible" && void checkFootyKit();
    const t = setInterval(check, KIT_CHECK_MS);
    document.addEventListener("visibilitychange", check);
    stopWatch = () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", check);
    };
  }
  return () => {
    if (--watching === 0) stopWatch();
  };
}

/** The widget, drawn with the kits loaded now; a newer kit draws it again from scratch. */
export default function SportSlateWidget({ shape }: { shape: SportSlateShape }) {
  const kit = useSyncExternalStore(subscribeFootyKit, getFootyKit);
  const both = withNba(shape.props.sports);
  // GT-33: "My Slate" needs a kit that knows the stars (footykit v0.112.0 on; this build's pinned copy does)
  const mine = isMine(shape.props.sports);
  // calendarkit's kit, only for a Combined Slate (its own check for a newer kit and schedule too)
  const nba = useSyncExternalStore(subscribeKit, getKit);
  useEffect(() => void (both && kitReady()), [both]);
  useEffect(() => (both ? watchNbaKit() : undefined), [both]);
  useEffect(() => watch(), []);
  if (!kit || (both && !nba)) return null;
  if (mine && typeof kit.slatePickedMatches !== "function") return <OldKit shape={shape} />;
  return <SportSlate key={`${kit.kitKey} ${both ? nba!.kitKey : ""}`} kit={kit} nba={both ? nba : null} shape={shape} />;
}

/** One card of the grid: a football match or an NBA game, with its start. */
type Entry = { sport: "football" | "nba"; id: string; startMs: number; start: string };
type NbaGame = ReturnType<Kit["slateNight"]>[number];
const dayStep = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** The NBA games of the Slate day `date`, in start order: the day each starts on in São Paulo time, a start before
    05:00 counting for the day before (a game with no time yet stays on its NBA date). */
export function nbaGamesOf(kit: Kit, data: Parameters<Kit["slateNight"]>[0], date: string): NbaGame[] {
  return [-1, 0, 1].flatMap((n) => {
    const night = dayStep(date, n);
    return kit.slateNight(data, night).filter((g) => (g.start === undefined ? night : slateDayOf(g.start)) === date);
  });
}

/** Show or hide the Slate's notes (as the NBA Slate's switch, GT-7): one undo step; no note is touched. */
export function toggleSportSlateNotes(editor: Editor, id: SportSlateShape["id"]) {
  const cur = editor.getShape<SportSlateShape>(id);
  if (!cur) return;
  editor.markHistoryStoppingPoint("slate notes");
  editor.updateShape<SportSlateShape>({ id, type: SPORT_SLATE_TYPE, props: { hideNotes: !cur.props.hideNotes } });
}

/** The day before or after, one undo step. */
export function stepSportSlate(editor: Editor, id: SportSlateShape["id"], dir: -1 | 1) {
  const cur = editor.getShape<SportSlateShape>(id);
  if (!cur) return;
  editor.markHistoryStoppingPoint("slate date");
  editor.updateShape<SportSlateShape>({ id, type: SPORT_SLATE_TYPE, props: { date: stepSlateDate(cur.props.date, dir) } });
}

function SportSlate({ kit, nba, shape }: { kit: FootyKit; nba: Kit | null; shape: SportSlateShape }) {
  const editor = useEditor();
  const content = useRef<HTMLDivElement>(null);
  const { date, w, h, scale, hideScores, shownScores, cols, lastRow } = shape.props;
  // GT-39: the popups (football and NBA cards) are drawn as big as the widget is drawn
  usePopScale(content, editor, scale);
  // GT-24, GT-29: note boxes on every card (NBA: calendarkit's; football: footykit's)
  const notes = !shape.props.hideNotes;
  const footyNotes = useMemo(() => kit.localNotesStore(), [kit]);
  const notePress = useFootyNotes();
  useNoteScroll(content);
  const inExport = useInExport();
  const d = useSyncExternalStore(subscribeData, () => data);
  useEffect(() => load(kit), [kit]);
  const ready = d.status === "ready" ? d.data : undefined;
  const nd = useSlateData(nba);
  const nbaReady = nba && nd.status === "ready" ? nd.data : undefined;
  const games = useMemo(() => (nba && nbaReady ? nbaGamesOf(nba, nbaReady, date) : null), [nba, nbaReady, date]);
  // GT-60: the Board button on each NBA card names the board from its game
  const boardInfo = useMemo(() => {
    const byId = new Map((games ?? []).map((g) => [g.id, g.game]));
    return (id: string) => {
      const g = byId.get(id);
      return g ? boardInfoOf(g) : null;
    };
  }, [games]);
  // GT-33, "My Slate": only the matches starred in footykit (its stars' store: this browser's, followed across tabs,
  // so a star given or taken there shows or drops its card here at once)
  const mine = isMine(shape.props.sports);
  const picks = useMemo(() => (mine ? kit.localPicksStore() : undefined), [kit, mine]);
  const picked = kit.usePicks(picks, mine);
  const footy = useMemo(() => (ready ? (mine ? kit.slatePickedMatches(ready, date, picked) : kit.slateMatches(ready, date)) : null), [kit, ready, date, mine, picked]);
  // Every card of the day in start order (a game with no time yet last; at the same instant, NBA first as in the header)
  const matches = useMemo<Entry[] | null>(() => {
    if (!footy || (nba && !games)) return null;
    const all: Entry[] = [
      ...(games ?? []).map((g): Entry => ({ sport: "nba", id: g.id, startMs: g.start ?? Infinity, start: g.startIso ?? "" })),
      ...footy.map((m): Entry => ({ sport: "football", id: m.id, startMs: m.startMs, start: m.start })),
    ];
    return all.map((e, i) => ({ e, i })).sort((a, b) => a.e.startMs - b.e.startMs || a.i - b.i).map((x) => x.e);
  }, [footy, games, nba]);
  // GT-57, GT-64: one grid, the football straight after the last NBA game ("NBA + Football": only on a day with both)
  const oneGrid = !!nba && (mine || (!!matches?.some((m) => m.sport === "nba") && !!matches.some((m) => m.sport === "football")));
  // GT-16: what the header's "⏱ Countdown" button counts to: every match of the day, and on a Combined Slate every
  // NBA game too (named as calendarkit names them; a kit too old to name them leaves them out)
  const starters = useMemo<Starter[] | null>(() => {
    if (!ready || !footy || (nba && !games)) return null;
    const shown = new Set(footy.map((m) => m.id));
    const out: Starter[] = [];
    // every match of the snapshot: a starred one can be a club's that is not followed (not in byDay)
    for (const list of [ready.snap.matches])
      for (const m of list) {
        if (!shown.delete(m.id)) continue;
        const start = Date.parse(m.t);
        const teams = `${ready.team(m.h).short}–${ready.team(m.a).short} ${startTime(start, SLATE_TIME_ZONE)}`;
        out.push({ start, toCome: m.st === "pre" && !m.tbd, counts: !m.tbd && m.st !== "ppd" && m.st !== "can", name: (first) => `${first ? "First" : "Next"} match · ${teams}` });
      }
    const nameOf = nba?.countdownName;
    if (nba && typeof nameOf === "function")
      for (const g of games ?? []) {
        const start = g.start;
        if (start === undefined) continue;
        out.push({ start, toCome: g.game.status !== "final" && g.game.status !== "live", counts: true, name: (first) => nameOf({ game: g.game, start, first }, SLATE_TIME_ZONE) });
      }
    return out;
  }, [ready, footy, nba, games]);
  const links = useLinkPress(COUNTDOWN_LINK);
  // GT-24: the football cards hover and click as on footykit's own Slate
  const footyPress = useFootyPress();
  useFootyPopups(content, editor, !!ready);
  const teamLink = useMemo(() => (teamId: string, day: string) => kit.teamCalendarUrl(teamId, day), [kit]);
  const lone = useValue("sport slate alone selected", () => editor.getOnlySelectedShapeId() === shape.id && editor.isIn("select.idle") && !editor.getEditingShapeId(), [editor, shape.id]);

  // Keep the box the size of the cards (as the NBA Slate): the first time
  // (scale 0) the whole day is fitted to a third of the window.
  useLayoutEffect(() => {
    const el = content.current;
    if (!matches || !el || inExport) return;
    const measure = () => {
      if (oneGrid) fitOneGrid(el);
      fit(editor, shape.id, el);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, matches, notes, inExport, oneGrid]);

  const { SlateMatchCard } = kit;
  const cards = useMemo(() => {
    if (!ready || !matches?.length) return null;
    // footykit's grid: cards share their 1 px borders (each track is a card less 1 px)
    // GT-25, a Combined Slate: the NBA card sets the cell (the widest one of the night; with notes on show, GT-24, the
    // NBA Slate's card with its note box), and a football card wider than it is drawn smaller to fit
    const cardW = (hideNotes: boolean) => (nba && nbaReady && games?.length ? Math.max(...games.map((g) => copyCardWidth(nba, nbaReady, [g.game], hideNotes))) : nba!.slateCardWidth(false));
    const cellW = nba ? cardW(!notes) : kit.SLATE_CARD_WIDTH;
    // GT-29: with its note box a football card keeps its width (the box goes under its rows)
    const footyCard = (id: string) => <SlateMatchCard data={ready} matchId={id} timeZone={SLATE_TIME_ZONE} teamLink={teamLink} live notes={notes ? footyNotes : undefined} width={notes ? kit.SLATE_CARD_WIDTH : undefined} />;
    const zoom = Math.min(1, cellW / kit.SLATE_CARD_WIDTH);
    const tracks = (n: number) => `repeat(${colsFor(cols, n)}, ${cellW - 1}px)`;
    // GT-34: the cards of a last row that is not full moved left, to the middle or right (the grid's cells never change)
    const shiftOf = (i: number, n: number) => (i >= n - lastRowCount(n, cols) ? lastRowShift(n, cols, lastRow, cellW - 1) : 0);
    const grid = {
      gridTemplateColumns: nba ? undefined : tracks(matches.length),
      "--fk-slate-pad": "8px",
      "--gs-cell-w": `${cellW}px`,
    } as CSSProperties;
    const SlateGame = nba?.SlateGame;
    const byId = new Map((games ?? []).map((g) => [g.id, g.game]));
    const header = (
      <div className="fk-slate-header" data-testid="sport-slate-header">
        <span data-testid="sport-slate-header-label">{nba ? headerOf(nba, kit)(date, ["NBA", mine ? "My Slate" : "Football"]) : kit.slateHeaderLabel(date, mine ? ["My Slate"] : ["Football"])}</span>
        {starters && <CountdownButton starters={starters} noun={nba ? "game" : "match"} />}
        {nba && <UnderdogButton />}
      </div>
    );
    const cell = (m: Entry, i: number, list: readonly Entry[]) => (
          <div key={`${m.sport} ${m.id}`} className="gs-sport-cell" data-testid="sport-slate-cell" data-sport={m.sport} data-id={m.id} data-start={m.start} style={shiftOf(i, list.length) ? { translate: `${shiftOf(i, list.length)}px 0` } : undefined}>
            {m.sport === "football" ? (
              nba ? (
                <div className="gs-sport-zoom" data-gs-zoom={oneGrid ? undefined : zoom} style={oneGrid ? undefined : { zoom }}>
                  {footyCard(m.id)}
                </div>
              ) : (
                footyCard(m.id)
              )
            ) : (
              SlateGame && nbaReady && byId.has(m.id) && (
                <div className="ck-root ck-slate-widget gs-sport-nba">
                  {notes ? <NbaNoteCard kit={nba} data={nbaReady} game={byId.get(m.id)!} /> : <SlateGame data={nbaReady} game={byId.get(m.id)!} timeZone={SLATE_TIME_ZONE} odds={storesOf(nba).odds} gameLink={nba.hoopsjunkieLink} gameMenu cold={nba.liveColdStore()} />}
                </div>
              )
            )}
            {nba && (
              <span className="gs-sport-mark" data-testid="sport-mark" data-sport={m.sport} title={m.sport === "nba" ? "NBA (basketball)" : "Football"}>
                {m.sport === "nba" ? "🏀" : oneGrid ? "⚽ Football" : "⚽"}
              </span>
            )}
          </div>
    );
    // GT-25: a block per sport, the NBA's first; a sport with nothing that day has no block
    const block = (sport: Entry["sport"], name: string) => {
      const list = matches.filter((m) => m.sport === sport);
      if (!list.length) return null;
      return (
        <>
          <div className="gs-sport-heading" data-testid="sport-slate-heading" data-sport={sport}>
            {name} · {list.length}
          </div>
          <div className="gs-sport-block" data-testid="sport-slate-block" data-sport={sport} style={{ gridTemplateColumns: tracks(list.length) }}>
            {list.map(cell)}
          </div>
        </>
      );
    };
    const all = (
      <div className={`fk-root gs-sport-grid${nba ? " gs-sport-mixed" : ""}${notes ? " gs-sport-notes" : ""}`} style={grid}>
        {header}
        {oneGrid ? (
          <>
            {matches.some((m) => m.sport === "nba") && (
              <div className="gs-sport-heading" data-testid="sport-slate-heading" data-sport="nba">
                NBA · {matches.filter((m) => m.sport === "nba").length}
              </div>
            )}
            <div className="gs-sport-block gs-sport-one" data-testid="sport-slate-block" data-sport="all" style={{ gridTemplateColumns: tracks(matches.length) }}>
              {oneList(matches).map(cell)}
            </div>
            {mine && !matches.some((m) => m.sport === "football") && (
              <div className="gs-sport-heading gs-sport-none" data-testid="sport-slate-no-picks">
                No football games picked for this day
              </div>
            )}
          </>
        ) : nba ? (
          <>
            {block("nba", "NBA")}
            {block("football", mine ? "My Slate" : "Football")}
            {mine && !matches.some((m) => m.sport === "football") && (
              <div className="gs-sport-heading gs-sport-none" data-testid="sport-slate-no-picks">
                No football games picked for this day
              </div>
            )}
          </>
        ) : (
          matches.map(cell)
        )}
      </div>
    );
    // GT-24: the NBA cards hover and click as on the NBA Slate
    return nba && nbaReady ? <NbaHover kit={nba} data={nbaReady} date={date} scores={{ hidden: hideScores, shown: shownScores }}>{all}</NbaHover> : all;
  }, [kit, nba, mine, oneGrid, hideScores, shownScores, SlateMatchCard, ready, nbaReady, games, matches, starters, date, teamLink, notes, footyNotes, cols, lastRow]);
  // GT-34: "Last row:" shows while a last row is not full (on an NBA + Football Slate, either block's)
  const lastRowOpen = !!matches && (nba && !oneGrid ? (["nba", "football"] as const).some((sp) => lastRowCount(matches.filter((m) => m.sport === sp).length, cols) > 0) : lastRowCount(matches.length, cols) > 0);

  const z = scale || 1;
  const keep = { width: w / z, height: h / z };
  const failed = d.status === "failed" || (!!nba && nd.status === "failed");
  const state = failed ? "failed" : matches ? (matches.length ? "ready" : "empty") : "loading";
  const retry = () => {
    load(kit);
    if (nba) retrySlateData(nba);
  };
  return (
    <div
      ref={content}
      className="gs-slate gs-sport-slate"
      data-testid="sport-slate-widget"
      data-sports={shape.props.sports}
      data-date={date}
      data-state={state}
      data-notes={notes ? "shown" : "hidden"}
      data-scores={hideScores ? "hidden" : "shown"}
      data-cols={cols}
      data-last-row={lastRowOpen ? lastRow : undefined}
      data-kit={kit.kitSource}
      data-kit-version={kit.kitVersion}
      style={{ transform: `scale(${z})`, visibility: scale ? "visible" : "hidden" }}
      {...footyPress}
      onPointerDown={(e) => (notePress.onPointerDown(e), footyPress.onPointerDown(e))}
      onMouseDownCapture={notePress.onMouseDownCapture}
      onPointerDownCapture={(e) => (links.onPointerDownCapture(e), notePress.onPointerDownCapture(e), footyPress.onPointerDownCapture(e))}
      onClickCapture={(e) => (links.onClickCapture(e), footyPress.onClickCapture(e))}
    >
      {state === "ready" ? (
        cards
      ) : state === "empty" ? (
        mine && nba ? (
          <Message date={date} text="No NBA games on this day" more="No football games picked for this day." />
        ) : mine ? (
          <Message date={date} text="No starred matches on this day" more="To star one: open the Football Slate in FootyKit and click the ☆ next to the time of a match. It shows up here." />
        ) : (
          <Message date={date} text={nba ? "No games on this day" : "No football matches on this day"} />
        )
      ) : state === "failed" ? (
        <Message date={date} text={nba ? "The games did not load" : "The football matches did not load"} size={keep} retry={retry} editor={editor} />
      ) : (
        <div style={keep} />
      )}
      <ScoreCovers editor={editor} id={shape.id} root={content} hidden={hideScores} shown={shownScores} />
      <BoardButtons editor={editor} root={content} info={boardInfo} off={inExport || !games?.length} />
      {lone && scale > 0 && <DateBar editor={editor} id={shape.id} unit="day" step={(dir) => stepSportSlate(editor, shape.id, dir)} scores={() => toggleScores(editor, shape.id)} notes={() => toggleSportSlateNotes(editor, shape.id)} columns={{ lastRowOpen }} />}
    </div>
  );
}

/**
 * GT-24: an NBA game's card with its note box, on a Combined Slate: the NBA Slate widget's own card (calendarkit's
 * live copy, `SlateCopy` with `editNotes`, here of this one game), so the note opens, saves, switches PRE / LIVE /
 * POST and scrolls exactly as there, and is the same note (calendarkit's store: the game's, wherever it is typed).
 * The copy's own header line and margin are taken off in sport.css: the Slate has its own.
 */
function NbaNoteCard({ kit, data, game }: { kit: Kit; data: CalendarData; game: NbaGame["game"] }) {
  const s = storesOf(kit);
  const night = useMemo(() => kit.slateGames(data, game.dateEt), [kit, data, game.dateEt]);
  const odds = useNightOdds(kit, s, night, game.dateEt);
  const cold = useNightCold(kit, game.dateEt, night);
  const one = useMemo(() => [game], [game]);
  const { SlateCopy } = kit;
  return <SlateCopy data={data} games={one} cols={1} cardWidth={copyCardWidth(kit, data, one, false)} timeZone={SLATE_TIME_ZONE} notes={s.notes} editNotes odds={odds} gameLink={kit.hoopsjunkieLink} gameMenu cold={cold} />;
}

/** GT-63: a Slate with NBA games has calendarkit's top line ("SLATE · Wed 16-12 · NBA + Football", CK-85); a kit without it, footykit's. */
const headerOf = (nba: Kit, kit: { slateHeaderLabel: (day: string, sports?: readonly string[]) => string }) =>
  typeof nba.slateHeaderLabel === "function" ? nba.slateHeaderLabel : kit.slateHeaderLabel;

/** The header's own links: "⏱ Countdown" (GT-16) and "Underdog ↗" (GT-62). */
const COUNTDOWN_LINK = "a.gs-sport-countdown, a.gs-sport-underdog";
/** What is footykit's: a football card, and its hover windows (drawn in the card or on the page itself). */
const FOOTBALL_CELL = `.gs-sport-cell[data-sport="football"], ${FOOTY_POPUPS}`;

/**
 * GT-24: a Combined Slate's NBA cards behave as the NBA Slate's (../hover.tsx, the same code): calendarkit's hover
 * popups (record and fatigue tooltips, streak, season series) in the page's one popup layer, with the same closing
 * rules (GT-9), and its links (↗, a final score, a team name, a game in a popup) opening in a new tab on a click; a
 * press that moves still moves the widget. The header's Countdown link stays the widget's own (useLinkPress).
 */
function NbaHover({ kit, data, date, scores, children }: { kit: Kit; data: CalendarData; date: string; scores: { hidden: boolean; shown: readonly string[] }; children: ReactNode }) {
  const editor = useEditor();
  const hover = useSlateHover(kit, editor, data, date, scores);
  const { TeamLinkContext } = kit;
  // not the header's link, and not a football card: those are footykit's (footyHover.ts). Its streak chips carry the
  // same mark as calendarkit's (data-streak), which opened an empty NBA window next to footykit's own.
  const own = (e: { target: EventTarget }) => !(e.target as Element).closest?.(`${COUNTDOWN_LINK}, ${FOOTBALL_CELL}`);
  const football = (e: { target: EventTarget }) => !!(e.target as Element).closest?.(FOOTBALL_CELL);
  const handlers = {
    ...hover.handlers,
    // the pointer on a football card has left the NBA cards
    onMouseOver: (e: ReactMouseEvent) => (football(e) ? hover.handlers.onMouseLeave() : hover.handlers.onMouseOver(e)),
    onFocus: (e: ReactFocusEvent) => (football(e) ? hover.handlers.onMouseLeave() : hover.handlers.onFocus(e)),
    onPointerDown: (e: ReactPointerEvent) => own(e) && hover.handlers.onPointerDown(e),
    onPointerDownCapture: (e: ReactPointerEvent) => own(e) && hover.handlers.onPointerDownCapture(e),
    onClickCapture: (e: ReactMouseEvent) => own(e) && hover.handlers.onClickCapture(e),
  };
  return (
    <div className="gs-sport-hover" data-testid="sport-slate-nba-hover" {...handlers}>
      <TeamLinkContext.Provider value={hover.teamLinks}>{children}</TeamLinkContext.Provider>
      {hover.node}
    </div>
  );
}

/**
 * GT-16: the header's "⏱ Countdown" button, as footykit's and calendarkit's Slates have it: halftime-timer in a new
 * tab, on a timer that ends when the day's first game starts (the next one once it has). No timer runs here: the time
 * is read when the button is drawn and again when the pointer reaches it, so the link is right when it is used.
 */
function CountdownButton({ starters, noun }: { starters: readonly Starter[]; noun: "game" | "match" }) {
  const [now, setNow] = useState(() => Date.now());
  const read = () => setNow(Date.now());
  const c = countdownOf(starters, now);
  if (!c) {
    const none = noun === "game" ? "No more games today" : "No more matches today";
    return (
      <span className="gs-sport-countdown gs-disabled" role="link" aria-disabled="true" aria-label={`Countdown: ${none}`} title={none} data-testid="sport-slate-countdown" data-capture-exclude="true" onPointerEnter={read}>
        ⏱ Countdown
      </span>
    );
  }
  return (
    <a className="gs-sport-countdown" href={c.url} target="_blank" rel="noopener noreferrer" draggable={false} title={countdownTip(c, noun)} aria-label={`Countdown to ${c.name}`} data-testid="sport-slate-countdown" data-capture-exclude="true" onPointerEnter={read} onPointerDown={read}>
      ⏱ Countdown
    </a>
  );
}

/** GT-62: Underdog NBA's page on X, as calendarkit's NBA Slate has it after its Countdown (CK-73, UnderdogLink). */
const UNDERDOG_URL = "https://x.com/UnderdogNBA";
const UNDERDOG_TIP = "Underdog NBA on X: who is in, who is out, starting fives";

/**
 * GT-62: "Underdog ↗" on a Slate with NBA games. The Combined Slate draws its own header line, so it draws the link
 * calendarkit puts in the NBA Slate's. Opened by useLinkPress, as the Countdown is.
 */
function UnderdogButton() {
  return (
    <a className="gs-sport-countdown gs-sport-underdog" href={UNDERDOG_URL} target="_blank" rel="noopener noreferrer" draggable={false} title={UNDERDOG_TIP} data-testid="underdog-link" data-capture-exclude="true">
      Underdog ↗
    </a>
  );
}

/** GT-33: "My Slate" with a football kit from before the stars (footykit's site answering with an old one). */
function OldKit({ shape }: { shape: SportSlateShape }) {
  const z = shape.props.scale || 1;
  return (
    <div className="gs-slate gs-sport-slate" data-testid="sport-slate-widget" data-sports={shape.props.sports} data-date={shape.props.date} data-state="failed" style={{ transform: `scale(${z})` }}>
      <Message date={shape.props.date} text="My Slate did not load" more="Reload the page to try again." />
    </div>
  );
}

/** The day and why there are no cards; with `retry`, a "Try again". */
function Message({ date, text, more, size, retry, editor }: { date: string; text: string; /** a second line: what to do */ more?: string; size?: { width: number; height: number }; retry?: () => void; editor?: Editor }) {
  return (
    <div className="gs-slate-msg" data-testid="sport-slate-message" style={size}>
      <b>{slateDateLabel(date)}</b>
      <span>{text}</span>
      {more && <span data-testid="sport-slate-message-more">{more}</span>}
      {retry && (
        <button type="button" className="gs-slate-retry" data-testid="sport-slate-retry" onPointerDown={(e) => editor?.markEventAsHandled(e)} onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
}

/** GT-57: the one grid's order: every NBA game first (in start order), then the football matches (in start order). */
const oneList = (list: readonly Entry[]) => [...list.filter((m) => m.sport === "nba"), ...list.filter((m) => m.sport === "football")];

/**
 * GT-57: on the one grid each football card is drawn small enough to fit one NBA spot (the widest NBA card's width,
 * the tallest one's height), and its cell is that tall, so every spot of the grid is the same size. Done on the page
 * itself (it needs the cards' drawn sizes), before each sizing of the widget.
 */
export function fitOneGrid(el: HTMLElement) {
  const grid = el.querySelector<HTMLElement>(".gs-sport-one");
  if (!grid) return;
  const nbaCards = [...grid.querySelectorAll<HTMLElement>('.gs-sport-cell[data-sport="nba"] > .gs-sport-nba')];
  const cellW = parseFloat(getComputedStyle(grid).getPropertyValue("--gs-cell-w")) || 0;
  const cellH = nbaCards.length ? Math.max(...nbaCards.map((c) => c.offsetHeight)) : 0;
  for (const cell of grid.querySelectorAll<HTMLElement>('.gs-sport-cell[data-sport="football"]')) {
    const zoomBox = cell.querySelector<HTMLElement>(":scope > .gs-sport-zoom");
    const card = zoomBox?.firstElementChild as HTMLElement | null;
    if (!zoomBox || !card || !card.offsetWidth) continue;
    const z = Math.min(1, cellW ? cellW / card.offsetWidth : 1, cellH ? cellH / card.offsetHeight : 1);
    if (zoomBox.style.zoom !== String(z)) zoomBox.style.zoom = String(z);
    zoomBox.dataset.gsZoom = String(z);
    const h = cellH ? `${cellH}px` : "";
    if (cell.style.height !== h) cell.style.height = h;
  }
}

function fit(editor: Editor, id: SportSlateShape["id"], el: HTMLElement) {
  const cur = editor.getShape<SportSlateShape>(id);
  if (!cur || el.offsetWidth === 0) return;
  const p = cur.props;
  const page = pageBox.get() ?? SHEET;
  const natural = { w: el.offsetWidth, h: el.offsetHeight };
  if (!(p.scale > 0)) {
    // First sizing, as the NBA Slate's: the day fitted to a third of the
    // window's width (and its height); placed new, it grows from where it
    // was put, inside the window.
    const room = slateRoom(windowSize(editor));
    // …or at the size the owner last gave a Slate of this kind (../slateMemory.ts)
    const s = slateSizeOf(p.sports) ?? Math.min(room.w / natural.w, room.h / natural.h);
    const next = el.querySelector(".gs-sport-cell") ? { scale: s, w: natural.w * s, h: natural.h * s } : fitBoard(natural, 0, page, room);
    const at = cur.meta?.corner ? { x: cur.x, y: cur.y } : { x: cur.x + (p.w - next.w) / 2, y: cur.y + (p.h - next.h) / 2 };
    const d = arriveDeltaNow(editor, { ...at, w: next.w, h: next.h });
    editor.run(() => editor.updateShape<SportSlateShape>({ id, type: SPORT_SLATE_TYPE, x: at.x + d.x, y: at.y + d.y, props: next }), { history: "ignore" });
    return;
  }
  const f = fitBoard(natural, p.scale || 1, page);
  if (Math.abs(f.w - p.w) < 0.5 && Math.abs(f.h - p.h) < 0.5 && f.scale === p.scale) return;
  editor.run(() => editor.updateShape<SportSlateShape>({ id, type: SPORT_SLATE_TYPE, props: f }), { history: "ignore" });
}
