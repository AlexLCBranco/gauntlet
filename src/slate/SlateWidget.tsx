import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { useEditor, useValue, type Editor, type TLShapeId } from "tldraw";

import { useInExport } from "../whiteboard/exportStyles";

import { fitBoard } from "../boards/fit";
import { pageBox } from "../pages/keepFilled";
import { arriveDeltaNow, roomForWindow, windowSize } from "../pages/arrive";
import { SHEET } from "../pages/sheet";
import { CONTROLS } from "../pages/edges";
import type { CalendarData, DayOdds, SlateNotes, SlateOdds } from "./calendarkit";
import { checkKit, getKit, KIT_CHECK_MS, subscribeKit, type Kit } from "./kit";
import { bundleNotesStorage, getBundle } from "../archive/store";

const NOTES_KEY = "ck:notes:v1";
import { SLATE_TYPE, type SlateShape } from "./SlateShape";
import { barPlace } from "./barPlace";
import { ScoreCovers, toggleScores } from "./hideScores";
import { InLayer, useNightCold, useSlateHover } from "./hover";
import { slateSizeOf } from "./slateMemory";
import { SLATE_TIME_ZONE, slateDateLabel, stepSlateDate } from "./today";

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
/** GT-7 (owner, 2026-11-16): always 2 columns, as the owner's copy-pastes
    (a one-game night: its one card). */
export const SLATE_COLS = 2;
const colsFor = (n: number) => Math.max(1, Math.min(SLATE_COLS, n));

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
  Promise.all([kit.loadCalendarData(), font]).then(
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

/** GT-11: a note open for typing is 3 lines and scrolls inside; the wheel over it scrolls the note, not the
    whiteboard (tldraw pans and zooms on a wheel it is given: a native listener here, before the canvas's own). */
export function useNoteWheel(content: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = content.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      const t = e.target instanceof Element ? e.target.closest("textarea") : null;
      // GT-29: footykit's field never scrolls itself: the box round it does
      const box = t?.closest<HTMLElement>(".fk-gnote-grow") ?? t;
      if (t && box && document.activeElement === t && box.scrollHeight > box.clientHeight) e.stopPropagation();
    };
    el.addEventListener("wheel", wheel);
    return () => el.removeEventListener("wheel", wheel);
  }, [content]);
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
  const { date, w, h, scale, hideNotes, hideScores, shownScores } = shape.props;
  // Drawn for an export: the shape is left as it is (exportStyles.tsx).
  const inExport = useInExport();
  const games = useMemo(() => (d.status === "ready" ? kit.slateGames(d.data, date) : null), [kit, d, date]);
  // null until the schedule is here, or on a night without games: nothing
  // asked. Over: every game final, in the snapshot or by ESPN's finals
  // (GT-5, the odds answer); the odds stop refreshing then.
  const dayOdds = useNightOdds(kit, s, games, date);
  const hover = useSlateHover(kit, editor, d.status === "ready" ? d.data : undefined, date);
  // GT-24: the cards' game button is "❄" on a cold game (nothing asked for a Slate from an archive file)
  const cold = useNightCold(kit, date, frozenKey ? null : games);
  // The date bar (‹ date ›) and ← / →: while this widget alone is selected.
  const lone = useValue("slate alone selected", () => editor.getOnlySelectedShapeId() === shape.id && editor.isIn("select.idle") && !editor.getEditingShapeId(), [editor, shape.id]);

  // Keep the box the size of the cards (boards/fit.ts). The first time
  // (scale 0) the whole night is fitted to a third of the window. Not an
  // undo step (showing or hiding the notes is one; the box follows it).
  // Until the schedule is here (or when it can't load) the box keeps its
  // place and size.
  useLayoutEffect(() => {
    const el = content.current;
    if (!games || !el || inExport) return;
    const measure = () => fit(editor, shape.id, el);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, games, hideNotes, inExport]);

  useNoteWheel(content);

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
            cols={colsFor(games.length)}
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
    [kit, s, SlateCopy, TeamLinkContext, ready, games, hideNotes, dayOdds, hover.teamLinks, cold],
  );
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
      data-kit={kit.kitSource}
      data-kit-version={kit.kitVersion}
      style={{ transform: `scale(${z})`, visibility: scale ? "visible" : "hidden" }}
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
      <ScoreCovers editor={editor} id={shape.id} root={content} hidden={hideScores} shown={shownScores} />
      {hover.node}
      {lone && scale > 0 && <DateBar editor={editor} id={shape.id} />}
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
  editor.updateShape<SlateShape>({ id, type: SLATE_TYPE, props: { date: next } });
}

/** Show or hide the widget's notes (GT-7): one undo step, saved on the
    widget; the notes themselves (calendarkit's) are never touched. */
export function toggleSlateNotes(editor: Editor, id: SlateShape["id"]) {
  const cur = editor.getShape<SlateShape>(id);
  if (!cur) return;
  editor.markHistoryStoppingPoint("slate notes");
  editor.updateShape<SlateShape>({ id, type: SLATE_TYPE, props: { hideNotes: !cur.props.hideNotes } });
}

const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
const inMenu = (t: EventTarget | null) => t instanceof Element && !!t.closest('.tlui-popover__content, [role="menu"], [role="dialog"], [role="listbox"]');

/** The whiteboard's floating controls (toolbar, style panel, page arrows…)
    and where they are; read at most every 300 ms (reading a box makes the
    browser lay out: the bar follows the camera). */
let controls: { at: number; rects: DOMRect[] } = { at: -Infinity, rects: [] };
function controlRects() {
  const now = performance.now();
  if (now - controls.at > 300) controls = { at: now, rects: CONTROLS.flatMap((sel) => [...document.querySelectorAll(sel)].map((el) => el.getBoundingClientRect())) };
  return controls.rects;
}


/**
 * The selected widget's night, "‹ Thu, Nov 13, 2026 ›", just above its
 * top-left corner at reading size (in the popups' layer). ‹ › and the
 * ← / → keys step the night as calendarkit's Slate does; Shift+← / →
 * and ↑ / ↓ still nudge the widget, and with anything else selected the
 * arrows nudge as always (owner's step 3 "arrow keys vs nudging").
 */
export function DateBar({ editor, id, sport }: { editor: Editor; id: TLShapeId; /** GT-14: a sport Slate's bar: days, not nights; `step` moves its day; `notes` (GT-24: a Slate with note boxes) shows or hides them */ sport?: { step: (dir: -1 | 1) => void; notes?: () => void } }) {
  const propsOf = () => editor.getShape(id)?.props as { date?: string; hideNotes?: boolean; hideScores?: boolean } | undefined;
  const date = useValue("slate date", () => propsOf()?.date ?? "", [editor, id]);
  const hidden = useValue("slate notes hidden", () => !!propsOf()?.hideNotes, [editor, id]);
  const noScores = useValue("slate scores hidden", () => !!propsOf()?.hideScores, [editor, id]);
  const stepBy = (dir: -1 | 1) => (sport ? sport.step(dir) : stepSlate(editor, id as SlateShape["id"], dir));
  const stepRef = useRef(stepBy);
  stepRef.current = stepBy;
  const unit = sport ? "day" : "night";
  const at = useValue(
    "slate bar place",
    () => {
      const b = editor.getShapePageBounds(id);
      if (!b) return null;
      const p = editor.pageToScreen({ x: b.minX, y: b.minY });
      const q = editor.pageToScreen({ x: b.maxX, y: b.maxY });
      return { x: Math.round(p.x), y: Math.round(p.y), r: Math.round(q.x), b: Math.round(q.y) };
    },
    [editor, id],
  );
  const bar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el || !at) return;
    const win = { w: document.documentElement.clientWidth, h: window.innerHeight };
    const p = barPlace(at, el.offsetWidth, el.offsetHeight, win, controlRects());
    el.style.left = `${p.left}px`;
    el.style.top = `${p.top}px`;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
      if (typing(e.target) || inMenu(e.target) || editor.getOnlySelectedShapeId() !== id) return;
      e.preventDefault();
      e.stopPropagation();
      stepRef.current(e.key === "ArrowLeft" ? -1 : 1);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [editor, id]);
  if (!at) return null;
  // A press on the bar keeps the keys on the whiteboard (the bar is outside
  // tldraw's box: a click there would leave the whiteboard unfocused, and
  // tldraw then stops nudging with the arrows).
  const keepFocus = (e: { preventDefault(): void }) => e.preventDefault();
  const back = () => {
    editor.getContainer().focus({ preventScroll: true });
    editor.focus();
  };
  const step = (dir: -1 | 1) => {
    stepBy(dir);
    back();
  };
  return (
    <InLayer>
      <div ref={bar} className="gs-slate-bar" data-testid="slate-date-bar" onPointerDown={keepFocus}>
        <button type="button" aria-label={`Previous ${unit}`} title={`Previous ${unit} (←)`} data-testid="slate-prev" onClick={() => step(-1)}>
          ‹
        </button>
        <span data-testid="slate-date">{slateDateLabel(date)}</span>
        <button type="button" aria-label={`Next ${unit}`} title={`Next ${unit} (→)`} data-testid="slate-next" onClick={() => step(1)}>
          ›
        </button>
        <button
          type="button"
          className="gs-slate-scores"
          aria-pressed={noScores}
          title={noScores ? "Show every score again" : "Hide every score on this Slate"}
          data-testid="slate-scores"
          onClick={() => {
            toggleScores(editor, id);
            back();
          }}
        >
          {noScores ? "Show scores" : "Hide scores"}
        </button>
        {(!sport || sport.notes) && <button
          type="button"
          className="gs-slate-notes"
          aria-pressed={hidden}
          title={hidden ? "Show the notes" : "Hide the notes (they are kept)"}
          data-testid="slate-notes"
          onClick={() => {
            if (sport?.notes) sport.notes();
            else toggleSlateNotes(editor, id as SlateShape["id"]);
            back();
          }}
        >
          {hidden ? "Show notes" : "Hide notes"}
        </button>}
      </div>
    </InLayer>
  );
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

/** A new Slate's room: a third of the window's width (owner, speed
    session Part 3: fitted to the whole page was far too big), and the
    height a new thing may take (pages/arrive.ts). */
export const SLATE_WIDTH_SHARE = 1 / 3;
export function slateRoom(win: { w: number; h: number }) {
  return { w: win.w * SLATE_WIDTH_SHARE, h: roomForWindow(win).h };
}

function fit(editor: Editor, id: SlateShape["id"], el: HTMLElement) {
  const cur = editor.getShape<SlateShape>(id);
  if (!cur || el.offsetWidth === 0) return;
  const p = cur.props;
  const page = pageBox.get() ?? SHEET;
  const natural = { w: el.offsetWidth, h: el.offsetHeight };
  if (!(p.scale > 0)) {
    // First sizing (speed session Part 3): the night (2 columns, GT-7)
    // fitted to a third of the window's width (and its height); placed
    // new, it grows from where it was put, inside the window.
    const room = slateRoom(windowSize(editor));
    // …or at the size the owner last gave an NBA Slate (slateMemory.ts)
    const s = slateSizeOf("nba") ?? Math.min(room.w / natural.w, room.h / natural.h);
    const next = el.querySelector(".ck-slate-card") ? { scale: s, w: natural.w * s, h: natural.h * s, snug: true } : fitBoard(natural, 0, page, room);
    const at = cur.meta?.corner ? { x: cur.x, y: cur.y } : { x: cur.x + (p.w - next.w) / 2, y: cur.y + (p.h - next.h) / 2 };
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
