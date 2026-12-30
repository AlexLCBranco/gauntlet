import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { useEditor, useValue, type Editor } from "tldraw";

import { useInExport } from "../whiteboard/exportStyles";

import { fitBoard } from "../boards/fit";
import { daysFromSlate } from "../pages/daySportsLive";
import { pageBox, sizePage } from "../pages/keepFilled";
import { arriveDeltaNow, roomForWindow, windowSize } from "../pages/arrive";
import { SHEET } from "../pages/sheet";
import type { CalendarData, DayOdds, SlateNotes, SlateOdds } from "./calendarkit";
import { checkKit, getKit, KIT_CHECK_MS, subscribeKit, type Kit } from "./kit";
import { bundleNotesStorage, getBundle } from "../archive/store";

const NOTES_KEY = "ck:notes:v1";
import { SLATE_TYPE, type SlateShape } from "./SlateShape";
import { DateBar } from "./DateBar";
import { colsFor, lastRowCount, lastRowShift } from "./columns";
import { ScoreCovers, showScore, toggleScores } from "./hideScores";
import { CardBetCounts } from "./CardBets";
import { BoardButtons } from "../games/BoardButtons";
import { boardInfoOf } from "../games/boardInfo";
import { GameRightClick } from "./GameRightClick";
import { useNightCold, useSlateHover } from "./hover";
import { useNoteScroll } from "./noteScroll";
import { usePopScale } from "./popScale";
import { SLATE_TIME_ZONE, slateDateLabel, stepSlateDate } from "./today";
import { isWide, placeWide } from "./wide";



// The Slate widget's content, calendarkit's code: loaded (lazily, by
// SlateShape.tsx) with the first Slate widget a page shows. Every part of
// calendarkit comes from the kit (kit.ts, GT-5): calendarkit's current one,
// loaded from its site, or the pinned copy; when a newer kit arrives the
// widgets draw again with it (SlateWidget, `key`).

/** calendarkit's on-screen Slate card in the owner's 1920 px window (a
    1840 px grid in two columns: 914 px). Its copies (with notes) are made
    narrower from it (slateCopyCardWidth, calendarkit v1.64+): the widget's
    cards are that copy width, so they wrap their text as in the copies. */
const slateCardBase = (kit: Kit) => (1840 - kit.SLATE_GRID_GAP) / 2;
/** The card width of calendarkit's copy (its ScheduleDestination's
    copySlate takes the on-screen card's): with notes, the on-screen card
    narrowed by slateCopyCardWidth; notes hidden, calendarkit's info-only
    card (slateCardWidth, as its Slate shows with notes hidden). */
export const copyCardWidth = (kit: Kit, data: CalendarData, games: ReturnType<Kit["slateGames"]>, hideNotes: boolean) => {
  const cup = kit.slateCopyCup(data, games);
  return hideNotes ? kit.slateCardWidth(cup) : kit.slateCopyCardWidth(slateCardBase(kit), cup);
};
// GT-7 (owner, 2026-11-16): 2 columns, as the owner's copy-pastes (a one-game night: its one card); GT-34: 1, 2 or 3,
// chosen in the date bar (./columns.ts).

// The schedule: fetched and parsed once per page (loadCalendarData keeps
// the one promise), shared by every Slate widget on every page. The font
// is waited for too, so the first sizing measures the cards' real text.
// GT-5: a whiteboard left open asks again every few minutes and when its tab
// comes back (refreshCalendarData): a newer snapshot (the morning's final
// scores, a moved game) shows without a reload. A new kit starts afresh.
type Data = { status: "idle" | "loading" | "failed" } | { status: "ready"; data: CalendarData };
let data: Data = { status: "idle" };
const dataSubs = new Set<() => void>();
const setData = (d: Data) => {
  data = d;
  dataSubs.forEach((f) => f());
};
subscribeKit(() => setData({ status: "idle" }));
const FONT = '400 14px "Inter ck"';
function load(kit: Kit) {
  if (data.status === "loading" || data.status === "ready") return;
  setData({ status: "loading" });
  const font = document.fonts?.load(FONT).catch(() => []);
  const file = kit.loadCalendarData();
  // GT-162: the days with NBA games, for the buttons of a day's board
  daysFromSlate("nba", file, (d) => d.games.map((g) => g.dateEt));
  Promise.all([file, font]).then(
    ([d]) => getKit() === kit && setData({ status: "ready", data: d }),
    () => getKit() === kit && setData({ status: "failed" }),
  );
}
async function refreshData(kit: Kit) {
  if (data.status !== "ready") return;
  const next = await kit.refreshCalendarData(data.data.updatedAt);
  if (next && getKit() === kit) setData({ status: "ready", data: next });
}
const subscribeData = (fn: () => void) => {
  dataSubs.add(fn);
  return () => void dataSubs.delete(fn);
};

/** GT-21: the live schedule for a widget outside this file (the Combined
    Slate): the same one fetch per page, asked for when first used. */
export function useSlateData(kit: Kit | null): Data {
  const d = useSyncExternalStore(subscribeData, () => data);
  useEffect(() => void (kit && load(kit)), [kit, d.status === "idle"]);
  return d;
}
export const retrySlateData = load;

// While any Slate widget is on screen: every KIT_CHECK_MS, and when the tab
// comes back, look for a newer kit, then a newer schedule.
let watching = 0;
let stopWatch = () => {};
function check() {
  void checkKit().then(() => {
    const kit = getKit();
    if (kit) return refreshData(kit);
  });
}
export function watch() {
  if (watching++ === 0) {
    const t = setInterval(() => document.visibilityState === "visible" && check(), KIT_CHECK_MS);
    const vis = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", vis);
    stopWatch = () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", vis);
    };
  }
  return () => {
    if (--watching === 0) stopWatch();
  };
}

// The notes: calendarkit's own store (one per page, localStorage
// `ck:notes:v1`, one `storage` listener for the page however many widgets).
// GT-4: typed in the widget (a click on a note opens calendarkit's field,
// SlateCopy editNotes); each note follows its own game, so a note saved
// anywhere (another tab: /calendar) shows at once. Notes belong to the game:
// the shape stores none.
//
// The odds: calendarkit's own store (/calendar/api/odds, ESPN moneyline),
// one per page: one request per date shown however many widgets show it,
// refreshed every 10 min while a widget shows a night not yet over (every 2
// while a game is on: the same answer brings the night's final scores,
// GT-5). No answer (a failure, or calendarkit's `vite preview`) = no odds
// and no early finals, the cards keep their empty odds column.
//
// Both are the kit's: one of each per kit.
interface Stores {
  notes: SlateNotes;
  odds: SlateOdds;
  // calendarkit's store loads a night again each time a Slate starts showing
  // it while it isn't over (its own page shows one Slate): here every widget
  // showing a night shares one `show`, so one request per night, not per
  // widget; the last widget to stop showing it stops the refresh.
  showing: Map<string, { n: number; stop: () => void }>;
}
const stores = new WeakMap<Kit, Stores>();
export function storesOf(kit: Kit): Stores {
  let s = stores.get(kit);
  if (!s) stores.set(kit, (s = { notes: kit.localNotesStore(), odds: kit.liveOddsStore(), showing: new Map() }));
  return s;
}
const NO_ODDS = () => undefined;
function showOdds(s: Stores, date: string, allOver: boolean): () => void {
  const key = `${date} ${allOver}`;
  let one = s.showing.get(key);
  if (!one) s.showing.set(key, (one = { n: 0, stop: s.odds.show(date, allOver) }));
  one.n++;
  return () => {
    if (--one.n > 0) return;
    one.stop();
    s.showing.delete(key);
  };
}
function useDayOdds(s: Stores, date: string, allOver: boolean | null): DayOdds | undefined {
  const day = useSyncExternalStore(
    useMemo(() => (fn: () => void) => s.odds.subscribe(date, fn), [s, date]),
    allOver === null ? NO_ODDS : () => s.odds.get(date),
  );
  useEffect(() => (allOver === null ? undefined : showOdds(s, date, allOver)), [s, date, allOver]);
  return day;
}

/** GT-24: a night's odds, live scores and early finals for a card drawn outside this file (a Combined Slate's NBA
    card with its note box): the same shared request as the NBA Slate's, stopped once every game of the night is over. */
export function useNightOdds(kit: Kit, s: Stores, games: ReturnType<Kit["slateGames"]> | null, date: string): DayOdds | undefined {
  const night = useSyncExternalStore(
    useMemo(() => (fn: () => void) => s.odds.subscribe(date, fn), [s, date]),
    () => s.odds.get(date),
  );
  const allOver = games?.length ? kit.withFinals(games, night).every((g) => g.status === "final") : null;
  return useDayOdds(s, date, allOver);
}

/** The widget, drawn with the kit loaded now; a newer kit draws it again from scratch. */
export default function SlateWidget({ shape }: { shape: SlateShape }) {
  const kit = useSyncExternalStore(subscribeKit, getKit);
  useEffect(() => watch(), []);
  if (!kit) return null;
  return <SlateWithKit key={kit.kitKey} kit={kit} shape={shape} />;
}

// GT-10: a Slate opened from an archive file draws from its bundle (the
// schedule snapshot, odds and notes saved with the file: archive/store.ts),
// never from the live schedule; its notes are typed into the bundle.
const frozenSources = new WeakMap<Kit, Map<string, Promise<{ data: CalendarData; s: Stores }>>>();
function frozenSource(kit: Kit, key: string) {
  let byKey = frozenSources.get(kit);
  if (!byKey) frozenSources.set(kit, (byKey = new Map()));
  let p = byKey.get(key);
  if (!p) {
    p = (async () => {
      const bundle = await getBundle(key);
      if (!bundle || typeof kit.calendarDataFromRaw !== "function") throw new Error("archive data unavailable");
      const data = kit.calendarDataFromRaw(bundle.schedule);
      const notes = kit.createNotesStore(bundleNotesStorage(key, bundle, NOTES_KEY), undefined);
      const odds = kit.createOddsStore(async (date: string) => (bundle.odds[date] as DayOdds | undefined) ?? { date, games: {} });
      return { data, s: { notes, odds, showing: new Map() } };
    })();
    p.catch(() => byKey.delete(key));
    byKey.set(key, p);
  }
  return p;
}
const frozenKeyOf = (shape: SlateShape) => {
  const f = (shape.meta as { frozen?: { kind?: string; bundle?: string } }).frozen;
  return f?.kind === "slate" && typeof f.bundle === "string" ? f.bundle : undefined;
};
function useFrozenSource(kit: Kit, key: string | undefined): { d: Data; s?: Stores } {
  const [got, setGot] = useState<{ key: string; d: Data; s?: Stores } | null>(null);
  useEffect(() => {
    if (!key) return;
    let on = true;
    frozenSource(kit, key).then(
      (v) => on && setGot({ key, d: { status: "ready", data: v.data }, s: v.s }),
      () => on && setGot({ key, d: { status: "failed" } }),
    );
    return () => {
      on = false;
    };
  }, [kit, key]);
  return got && got.key === key ? got : { d: { status: "loading" } };
}

/** A live Slate or a frozen one (GT-10): only a frozen one has the archive's hooks. */
function SlateWithKit({ kit, shape }: { kit: Kit; shape: SlateShape }) {
  const frozenKey = frozenKeyOf(shape);
  return frozenKey ? <FrozenSlate key={frozenKey} kit={kit} shape={shape} bundle={frozenKey} /> : <LiveSlate kit={kit} shape={shape} />;
}
function LiveSlate({ kit, shape }: { kit: Kit; shape: SlateShape }) {
  const d = useSyncExternalStore(subscribeData, () => data);
  useEffect(() => load(kit), [kit]);
  return <SlateView kit={kit} shape={shape} d={d} s={storesOf(kit)} frozen={false} />;
}
function FrozenSlate({ kit, shape, bundle }: { kit: Kit; shape: SlateShape; bundle: string }) {
  const got = useFrozenSource(kit, bundle);
  return <SlateView kit={kit} shape={shape} d={got.d} s={got.s ?? storesOf(kit)} frozen />;
}

function SlateView({ kit, shape, d, s, frozen: frozenKey }: { kit: Kit; shape: SlateShape; d: Data; s: Stores; frozen: boolean }) {
  const editor = useEditor();
  const content = useRef<HTMLDivElement>(null);
  const { date, w, h, scale, hideNotes, hideScores, shownScores, cols, lastRow, onlyGame } = shape.props;
  // Drawn for an export: the shape is left as it is (exportStyles.tsx).
  const inExport = useInExport();
  // a Slate of one game (`onlyGame`): GT-60's first card of a game board (none since GT-72, its bar)
  const games = useMemo(() => {
    if (d.status !== "ready") return null;
    const all = kit.slateGames(d.data, date);
    return onlyGame ? all.filter((g) => g.gameId === onlyGame) : all;
  }, [kit, d, date, onlyGame]);
  // GT-60: the Board button on each card names the board from its game
  const boardInfo = useMemo(() => {
    const byId = new Map((games ?? []).map((g) => [g.gameId, g]));
    return (id: string) => {
      const g = byId.get(id);
      // a score hidden here starts hidden on the game's board too (GT-72)
      return g ? { ...boardInfoOf(g), ...(hideScores && !shownScores.includes(`nba:${id}`) ? { hideScore: true } : {}) } : null;
    };
  }, [games, hideScores, shownScores]);
  // null until the schedule is here, or on a night without games: nothing
  // asked. Over: every game final, in the snapshot or by ESPN's finals
  // (GT-5, the odds answer); the odds stop refreshing then.
  const dayOdds = useNightOdds(kit, s, games, date);
  const hover = useSlateHover(kit, editor, d.status === "ready" ? d.data : undefined, date, { hidden: hideScores, shown: shownScores }, frozenKey);
  // GT-24: the cards' game button is "❄" on a cold game (nothing asked for a Slate from an archive file)
  const cold = useNightCold(kit, date, frozenKey ? null : games);
  // The date bar (‹ date ›) and ← / →: while this widget alone is selected.
  const lone = useValue("slate alone selected", () => editor.getOnlySelectedShapeId() === shape.id && editor.isIn("select.idle") && !editor.getEditingShapeId(), [editor, shape.id]);

  // Keep the box the size of the cards (boards/fit.ts). The first time
  // (scale 0) it is made as wide as the page (GT-109). Not an
  // undo step (showing or hiding the notes is one; the box follows it).
  // Until the schedule is here (or when it can't load) the box keeps its
  // place and size.
  useLayoutEffect(() => {
    const el = content.current;
    if (!games || !el || inExport) return;
    const measure = () => fit(editor, shape.id, el, colsFor(cols, games.length));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, games, hideNotes, inExport, cols]);

  useNoteScroll(content);
  // GT-39: the popups are drawn as big as the widget is drawn
  usePopScale(content, editor, scale);

  // The cards, made again only when what they show changes: a popup
  // opening or closing (hover state, kept in this component) never redraws
  // them (perf.e2e.ts: hovering a page of Slates). The kit's SlateCopy puts
  // in ESPN's final scores (dayOdds.finals) itself.
  const ready = d.status === "ready" ? d.data : undefined;
  const { SlateCopy, TeamLinkContext } = kit;
  const cards = useMemo(
    () =>
      ready && games ? (
        <TeamLinkContext.Provider value={hover.teamLinks}>
          <SlateCopy
            data={ready}
            games={games}
            cols={colsFor(cols, games.length)}
            cardWidth={copyCardWidth(kit, ready, games, hideNotes)}
            timeZone={SLATE_TIME_ZONE}
            notes={hideNotes ? undefined : s.notes}
            editNotes
            odds={dayOdds}
            gameLink={kit.hoopsjunkieLink}
            gameMenu
            cold={cold}
          />
        </TeamLinkContext.Provider>
      ) : null,
    [kit, s, SlateCopy, TeamLinkContext, ready, games, hideNotes, dayOdds, hover.teamLinks, cold, cols],
  );
  // GT-34: a last row that is not full sits left, in the middle or right (moved, the grid's cells never change)
  const n = games?.length ?? 0;
  const lastN = lastRowCount(n, cols);
  const shift = ready && games ? lastRowShift(n, cols, lastRow, copyCardWidth(kit, ready, games, hideNotes) - 1) : 0;
  const z = scale || 1;
  const keep = { width: w / z, height: h / z };
  const state = d.status === "ready" ? (games!.length ? "ready" : "empty") : d.status;
  return (
    <div
      ref={content}
      className="gs-slate ck-root ck-slate-widget"
      data-testid="slate-widget"
      data-date={date}
      data-state={state}
      data-notes={hideNotes ? "hidden" : "shown"}
      data-scores={hideScores ? "hidden" : "shown"}
      data-cols={colsFor(cols, n)}
      data-last-n={lastN || undefined}
      data-last-row={lastN ? lastRow : undefined}
      data-kit={kit.kitSource}
      data-kit-version={kit.kitVersion}
      style={{ transform: `scale(${z})`, visibility: scale ? "visible" : "hidden", "--gs-last-shift": `${shift}px` } as CSSProperties}
      {...hover.handlers}
    >
      {state === "ready" ? (
        cards
      ) : state === "empty" ? (
        <Message date={date} text="No games" />
      ) : state === "failed" ? (
        frozenKey ? <Message date={date} text="Archive data unavailable" size={keep} /> : <Message date={date} text="Schedule unavailable" size={keep} retry={editor} kit={kit} />
      ) : (
        <div style={keep} />
      )}
      <ScoreCovers show={(key) => showScore(editor, shape.id, key)} root={content} hidden={hideScores} shown={shownScores} />
      <BoardButtons editor={editor} root={content} info={boardInfo} off={inExport || state !== "ready"} />
      <CardBetCounts root={content} data={ready} date={date} off={frozenKey} />
      <GameRightClick
        editor={editor}
        id={shape.id}
        on={!inExport}
        kit={kit}
        data={ready}
        info={boardInfo}
        date={date}
        frozen={frozenKey}
        widget={() => [
          { id: "scores", label: hideScores ? "Show scores" : "Hide scores", run: () => toggleScores(editor, shape.id) },
          { id: "notes", label: hideNotes ? "Show notes" : "Hide notes", run: () => toggleSlateNotes(editor, shape.id) },
        ]}
      />
      {hover.node}
      {lone && scale > 0 && (
        <DateBar
          editor={editor}
          id={shape.id}
          unit="night"
          step={(dir) => stepSlate(editor, shape.id, dir)}
          scores={() => toggleScores(editor, shape.id)}
          notes={() => toggleSlateNotes(editor, shape.id)}
          columns={{ lastRowOpen: lastN > 0 }}
        />
      )}
    </div>
  );
}

/** The night before or after, one undo step (Slate step 3); within the
    season once the schedule is here. */
export function stepSlate(editor: Editor, id: SlateShape["id"], dir: -1 | 1) {
  const cur = editor.getShape<SlateShape>(id);
  if (!cur) return;
  const days = data.status === "ready" ? data.data.dates : undefined;
  const next = stepSlateDate(cur.props.date, dir, days?.[0], days?.at(-1));
  if (next === cur.props.date) return;
  editor.markHistoryStoppingPoint("slate date");
  // a one-game Slate (GT-60) shows the whole night it steps to
  editor.updateShape<SlateShape>({ id, type: SLATE_TYPE, props: { date: next, onlyGame: "" } });
}

/** Show or hide the widget's notes (GT-7): one undo step, saved on the
    widget; the notes themselves (calendarkit's) are never touched. */
export function toggleSlateNotes(editor: Editor, id: SlateShape["id"]) {
  const cur = editor.getShape<SlateShape>(id);
  if (!cur) return;
  editor.markHistoryStoppingPoint("slate notes");
  editor.updateShape<SlateShape>({ id, type: SLATE_TYPE, props: { hideNotes: !cur.props.hideNotes } });
}

/** The date and why there are no cards; with `retry`, a "Try again". */
function Message({ date, text, size, retry, kit }: { date: string; text: string; size?: { width: number; height: number }; retry?: Editor; kit?: Kit }) {
  return (
    <div className="gs-slate-msg" data-testid="slate-message" style={size}>
      <b>{slateDateLabel(date)}</b>
      <span>{text}</span>
      {retry && (
        <button type="button" className="gs-slate-retry" data-testid="slate-retry" onPointerDown={(e) => retry.markEventAsHandled(e)} onClick={() => kit && load(kit)}>
          Try again
        </button>
      )}
    </div>
  );
}

/** The room of a Slate with no size of its own that the owner did not add
    (those are as wide as the page, GT-109): a third of the window's width,
    and the height a new thing may take (pages/arrive.ts). */
export const SLATE_WIDTH_SHARE = 1 / 3;
export function slateRoom(win: { w: number; h: number }) {
  return { w: win.w * SLATE_WIDTH_SHARE, h: roomForWindow(win).h };
}

/** `drawn`: how many columns are drawn. */
function fit(editor: Editor, id: SlateShape["id"], el: HTMLElement, drawn: number) {
  const cur = editor.getShape<SlateShape>(id);
  if (!cur || el.offsetWidth === 0) return;
  const p = cur.props;
  const page = pageBox.get() ?? SHEET;
  const natural = { w: el.offsetWidth, h: el.offsetHeight };
  const cards = !!el.querySelector(".ck-slate-card");
  if (isWide(cur) && cards) {
    // GT-109: a Slate just added: as wide as the page, from where it was put down
    const { x, size } = placeWide(editor, natural, drawn);
    editor.run(() => editor.updateShape<SlateShape>({ id, type: SLATE_TYPE, x, props: { ...size, snug: true }, meta: { wide: false } }), { history: "ignore" });
    // a long night: the page grows with it, before anything is pulled back inside it
    sizePage(editor);
    return;
  }
  if (!(p.scale > 0)) {
    // First sizing: fitted to a third of the window's width (and its
    // height); it grows from where it was put, inside the window.
    const room = slateRoom(windowSize(editor));
    const s = Math.min(room.w / natural.w, room.h / natural.h);
    const next = cards ? { scale: s, w: natural.w * s, h: natural.h * s, snug: true } : fitBoard(natural, 0, page, room);
    const at = cur.meta?.corner || isWide(cur) ? { x: cur.x, y: cur.y } : { x: cur.x + (p.w - next.w) / 2, y: cur.y + (p.h - next.h) / 2 };
    const d = arriveDeltaNow(editor, { ...at, w: next.w, h: next.h });
    editor.run(() => editor.updateShape<SlateShape>({ id, type: SLATE_TYPE, x: at.x + d.x, y: at.y + d.y, props: next }), { history: "ignore" });
    return;
  }
  const f = fitBoard(natural, p.scale || 1, page);
  // GT-31: a Slate placed before the margin round its cards went: moved by that margin, its cards stay where they were
  const copy = p.snug ? null : el.querySelector<HTMLElement>(".ck-slate-copy");
  if (copy) {
    const m = (parseFloat(getComputedStyle(copy).getPropertyValue("--ck-slate-margin")) || 0) * (p.scale || 1);
    editor.run(() => editor.updateShape<SlateShape>({ id, type: SLATE_TYPE, x: cur.x + m, y: cur.y + m, props: { ...f, snug: true } }), { history: "ignore" });
    return;
  }
  if (Math.abs(f.w - p.w) < 0.5 && Math.abs(f.h - p.h) < 0.5 && f.scale === p.scale) return;
  editor.run(() => editor.updateShape<SlateShape>({ id, type: SLATE_TYPE, props: f }), { history: "ignore" });
}
