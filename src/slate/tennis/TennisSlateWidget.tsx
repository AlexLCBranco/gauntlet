import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useDelaySvgExport, useEditor, useValue, type Editor } from "tldraw";

import { pageBox, sizePage } from "../../pages/keepFilled";
import { SHEET } from "../../pages/sheet";
import { useInExport } from "../../whiteboard/exportStyles";
import { Pop } from "../../widgets/Pop";
import { useRightClick, type MenuItem } from "../../widgets/rightClick";
import { DateBar } from "../DateBar";
import { ScoreCovers, showScore, toggleScores } from "../hideScores";
import { isSlateDate, slateDateLabel, slateToday, stepSlateDate } from "../today";
import { WIDE_COLS } from "../columns";
import { isWide, placeWide } from "../wide";
import { useChromeAsks } from "./chromeAsks";
import { useKitPress } from "./kitPress";
import { dayUrl, isTicked, matchLinks, tick, type MatchLink } from "./tennis";
import { checkTennisKit, getTennisKit, loadTennisKit, reachedTennisKit, subscribeTennisKit, type DayTournament, type TennisKit } from "./tennisKit";
import { TENNIS_SLATE_TYPE, type TennisSlateShape } from "./TennisSlateShape";
import "../calendarkit.css";
import "./tennis.css";

// The Tennis Slate's content (GT-156): loaded (lazily, by TennisSlateShape.tsx) with the first one a page shows.
// TennisKit's own Slate, always 1840 px wide, scaled as a whole. It asks TennisKit for the day itself, looks again every
// 30 seconds and when the tab comes back, and keeps what it drew when TennisKit stops; its hover box and its windows
// follow the widget's size. When it has nothing to draw, a message stands here instead, and the box keeps its size.

/** How often TennisKit is asked again while its kit is not here (the kit itself does the same for its matches). */
const AGAIN_MS = 30_000;

type KitState = "loading" | "ready" | "failed";

const setProps = (editor: Editor, id: TennisSlateShape["id"], step: string, props: Partial<TennisSlateShape["props"]>) => {
  editor.markHistoryStoppingPoint(step);
  editor.updateShape<TennisSlateShape>({ id, type: TENNIS_SLATE_TYPE, props });
};

export default function TennisSlateWidget({ shape }: { shape: TennisSlateShape }) {
  const editor = useEditor();
  const inExport = useInExport();
  const readonly = useValue("readonly", () => editor.getIsReadonly(), [editor]);
  const { date, tournaments, w, h, scale, hideScores, shownScores } = shape.props;
  const ks = useSyncExternalStore(subscribeTennisKit, getTennisKit);
  const kit = ks.status === "ready" ? ks.kit : null;

  useEffect(() => {
    const look = () => void (getTennisKit().status === "ready" ? checkTennisKit() : loadTennisKit());
    const back = () => document.visibilityState === "visible" && look();
    look();
    const timer = setInterval(back, AGAIN_MS);
    window.addEventListener("focus", back);
    document.addEventListener("visibilitychange", back);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", back);
      document.removeEventListener("visibilitychange", back);
    };
  }, []);

  // how the kit says it goes, of the day and kit it is drawing
  const drawing = `${kit?.kitKey} ${date}`;
  const [said, setSaid] = useState<{ of: string; state: KitState }>({ of: "", state: "loading" });
  const live = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = live.current?.firstElementChild as HTMLElement | null | undefined;
    if (!root) return;
    const read = () => setSaid({ of: drawing, state: (root.dataset.state as KitState | undefined) ?? "loading" });
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["data-state"] });
    return () => mo.disconnect();
  }, [drawing]);
  const kitSays = kit && said.of === drawing ? said.state : "loading";
  const drawn = !!kit && kitSays === "ready";
  const off = ks.status === "failed" || kitSays === "failed";
  // while it is asked again the message stays, instead of blinking
  const [wasOff, setWasOff] = useState(false);
  useEffect(() => {
    if (off) setWasOff(true);
    else if (drawn) setWasOff(false);
  }, [off, drawn]);
  const [reached, setReached] = useState<boolean | null>(null);
  useEffect(() => {
    if (off) void reachedTennisKit().then(setReached);
  }, [off]);
  const chrome = useChromeAsks(!drawn && !off, off);
  const state = drawn ? "ready" : chrome === "asking" ? "asking" : (off || wasOff) && reached !== null ? "off" : "loading";

  // a picture of the page waits for the matches (tldraw gives up by itself after a few seconds)
  const pictureDone = useDelaySvgExport();
  useEffect(() => {
    if (drawn || off) pictureDone();
  }, [drawn, off, pictureDone]);

  const content = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = content.current;
    if (!el || inExport || readonly) return;
    const measure = () => fit(editor, shape.id, el, drawn);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, drawn, inExport, readonly]);

  // where its matches lead, for the right-click menu
  const [links, setLinks] = useState<ReadonlyMap<string, MatchLink>>(new Map());
  useEffect(() => {
    if (!drawn || inExport) return;
    let gone = false;
    void fetch(dayUrl(date), { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((day: unknown) => !gone && setLinks(matchLinks(day, date)))
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [drawn, date, inExport]);
  useRightClick(shape.id, !inExport, {
    thing: (el) => {
      const link = links.get(el.closest("[data-match]")?.getAttribute("data-match") ?? "");
      if (!link) return null;
      const items: MenuItem[] = [{ id: "open", label: "Open in TennisKit", href: link.open }];
      if (link.draw) items.push({ id: "draw", label: "See the draw", href: link.draw });
      return { title: link.names, items };
    },
    widget: () => (readonly ? [] : [{ id: "scores", label: hideScores ? "Show scores" : "Hide scores", run: () => toggleScores(editor, shape.id) }]),
  });

  const press = useKitPress(() => editor.getCurrentToolId() === "select");
  const lone = useValue("tennis slate alone selected", () => editor.getOnlySelectedShapeId() === shape.id && editor.isIn("select.idle") && !editor.getEditingShapeId(), [editor, shape.id]);
  const retry = () => (kit ? kit.refreshData() : void loadTennisKit());

  // only its day, its ticks and its kit draw it again: not a move or a resize of the box
  const ticks = tournaments.join(" ");
  const slate = useMemo(() => {
    if (!kit) return null;
    const { Slate } = kit;
    return <Slate key={kit.kitKey} day={date} tournaments={ticks ? ticks.split(" ") : undefined} />;
  }, [kit, date, ticks]);

  const z = scale || 1;
  // a message in the place of matches drawn before keeps their box; a new Slate's is as wide as the page, as they will be
  const pageW = useValue("page width", () => (pageBox.get() ?? SHEET).w, []);
  const messageSize = scale > 0 && !isWide(shape) ? { width: w / z, minHeight: h / z } : { width: Math.min(pageW, editor.getViewportScreenBounds().w), minHeight: 220 };
  return (
    <div
      ref={content}
      className="gs-slate gs-tennis"
      data-testid="tennis-slate-widget"
      data-date={date}
      data-state={state}
      data-scores={hideScores ? "hidden" : "shown"}
      data-kit-version={kit?.kitVersion}
      style={{ transform: `scale(${z})`, visibility: scale || inExport ? "visible" : "hidden" }}
      {...press}
    >
      {kit && (
        <div ref={live} hidden={!drawn}>
          {slate}
        </div>
      )}
      {!drawn && <Message date={date} state={state} reached={!!reached} refused={chrome === "refused"} size={messageSize} retry={retry} editor={editor} />}
      <ScoreCovers show={(key) => showScore(editor, shape.id, key)} mark={markSameDay} root={content} hidden={hideScores && drawn} shown={shownScores} />
      {lone && scale > 0 && !readonly && (
        <DateBar editor={editor} id={shape.id} unit="day" step={(dir) => stepDay(editor, shape.id, dir)} scores={() => toggleScores(editor, shape.id)}>
          <DayPicker editor={editor} id={shape.id} date={date} kit={kit} />
          {drawn && <Tournaments editor={editor} id={shape.id} date={date} picked={tournaments} kit={kit} />}
        </DateBar>
      )}
    </div>
  );
}

/** A player's "match before" played on this very day tells its result: hidden with the scores. */
function markSameDay(root: HTMLElement) {
  for (const since of root.querySelectorAll('.tk-match [data-testid="since"]')) {
    const before = since.nextElementSibling;
    if (before?.matches('[data-testid="before"]')) before.toggleAttribute("data-gs-same-day", /Played this day too/.test(since.textContent ?? ""));
  }
}

/** Why there are no matches here, in place of them. */
function Message({ date, state, reached, refused, size, retry, editor }: { date: string; state: string; reached: boolean; refused: boolean; size: { width: number; minHeight: number }; retry: () => void; editor: Editor }) {
  return (
    <div className="gs-slate-msg gs-tennis-msg" data-testid="tennis-slate-message" style={size}>
      <b>Tennis · {slateDateLabel(date)}</b>
      {state === "loading" && <span>Getting the matches…</span>}
      {state === "asking" && <span>Chrome is asking if this page may reach your PC. Click Allow.</span>}
      {state === "off" && (
        <>
          <span>{reached ? "Start TennisKit on this PC to see this." : "This only works on your PC. If this is your PC, start TennisKit."}</span>
          {refused && <span data-testid="tennis-refused">Chrome is not letting this page reach your PC. Click the icon to the left of the web address and allow it there.</span>}
          <button type="button" className="gs-slate-retry" data-testid="tennis-slate-retry" onPointerDown={(e) => editor.markEventAsHandled(e)} onClick={retry}>
            Try again
          </button>
        </>
      )}
    </div>
  );
}

/** The first and the last day TennisKit has, once known. */
let span: { first: string; last: string } | null = null;
const lastDay = () => (span ? (span.last > slateToday() ? span.last : slateToday()) : undefined);

function stepDay(editor: Editor, id: TennisSlateShape["id"], dir: -1 | 1) {
  const cur = editor.getShape<TennisSlateShape>(id);
  if (!cur) return;
  const date = stepSlateDate(cur.props.date, dir, span?.first, lastDay());
  if (date !== cur.props.date) setProps(editor, id, "slate date", { date });
}

/** The date box and "Today", in the date bar. */
function DayPicker({ editor, id, date, kit }: { editor: Editor; id: TennisSlateShape["id"]; date: string; kit: TennisKit | null }) {
  const box = useRef<HTMLInputElement>(null);
  const [, known] = useState(span);
  useEffect(() => {
    void kit?.daySpan().then(
      (s) => known((span = s)),
      () => {},
    );
  }, [kit]);
  // the box keeps what is being typed: it is only written in when the day changes
  useEffect(() => {
    if (box.current && box.current.value !== date) box.current.value = date;
  }, [date]);
  const back = () => {
    editor.getContainer().focus({ preventScroll: true });
    editor.focus();
  };
  const today = slateToday();
  return (
    <>
      <input
        ref={box}
        type="date"
        className="gs-tennis-day"
        defaultValue={date}
        min={span?.first}
        max={lastDay()}
        aria-label="Pick a day"
        title="Pick a day"
        data-testid="tennis-day"
        onPointerDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === "Enter" && back()}
        onChange={(e) => {
          const d = e.target.value;
          if (isSlateDate(d) && d !== date && e.target.validity.valid && d > "2000") setProps(editor, id, "slate date", { date: d });
        }}
      />
      <button type="button" className="gs-tennis-bar" data-testid="tennis-today" disabled={date === today} title="Show today" onClick={() => (setProps(editor, id, "slate date", { date: today }), back())}>
        Today
      </button>
    </>
  );
}

/** "Tournaments": which of the day's tournaments show. */
function Tournaments({ editor, id, date, picked, kit }: { editor: Editor; id: TennisSlateShape["id"]; date: string; picked: readonly string[]; kit: TennisKit }) {
  const [button, setButton] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<{ day: string; all: readonly DayTournament[] } | null>(null);
  useEffect(() => {
    if (!open) return;
    let gone = false;
    kit.tournamentsOn(date).then(
      (all) => !gone && setList({ day: date, all }),
      () => !gone && setOpen(false),
    );
    return () => {
      gone = true;
    };
  }, [open, kit, date]);
  const all = list?.day === date ? list.all : null;
  const ids = all?.map((t) => t.id) ?? [];
  return (
    <>
      <button ref={setButton} type="button" className="gs-tennis-bar" data-testid="tennis-tournaments" aria-expanded={open} title="Choose which tournaments show" onClick={() => setOpen(!open)}>
        {picked.length ? "Tournaments (some)" : "Tournaments"} ▾
      </button>
      {open && button && all && (
        <Pop editor={editor} button={button} close={() => setOpen(false)} label="Which tournaments show" testid="tennis-tournament-list">
          <p>{all.length ? "Tick the ones to show" : "No matches on this day"}</p>
          {all.map((t) => {
            const next = tick(picked, ids, t.id);
            return (
              <label key={t.id} title={next ? undefined : "One has to stay ticked"}>
                <input type="checkbox" checked={isTicked(picked, t.id)} disabled={!next} data-testid="tennis-tournament" data-id={t.id} onChange={() => next && setProps(editor, id, "slate tournaments", { tournaments: next })} />
                {t.name}
                <small>{t.matches === 1 ? "1 match" : `${t.matches} matches`}</small>
              </label>
            );
          })}
        </Pop>
      )}
    </>
  );
}

/** Keeps the box the size of what is drawn: its width is the owner's, its height follows the number of matches (never an undo step). */
function fit(editor: Editor, id: TennisSlateShape["id"], el: HTMLElement, drawn: boolean) {
  const cur = editor.getShape<TennisSlateShape>(id);
  if (!cur || el.offsetWidth === 0) return;
  const p = cur.props;
  const natural = { w: el.offsetWidth, h: el.offsetHeight };
  const update = (part: object) => editor.run(() => editor.updateShape<TennisSlateShape>({ id, type: TENNIS_SLATE_TYPE, ...part }), { history: "ignore" });
  if (!drawn) {
    if (!(p.scale > 0) || (isWide(cur) && (natural.w !== p.w || natural.h !== p.h))) update({ props: { scale: 1, ...natural } });
    return;
  }
  if (isWide(cur)) {
    // GT-109: a Slate just added is as wide as the page
    const { x, size } = placeWide(editor, natural, WIDE_COLS);
    update({ x, props: size, meta: { wide: false } });
  } else {
    const page = pageBox.get() ?? SHEET;
    const scale = p.scale > 0 ? p.scale : Math.min(1, page.w / natural.w);
    const size = { w: natural.w * scale, h: natural.h * scale };
    if (Math.abs(size.w - p.w) < 0.5 && Math.abs(size.h - p.h) < 0.5 && scale === p.scale) return;
    update({ props: { scale, ...size } });
  }
  // a long day reaches below the page: the page grows with it
  sizePage(editor);
}
