import { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore, type CSSProperties } from "react";
import { useEditor, useValue, type Editor } from "tldraw";

import { fitBoard } from "../../boards/fit";
import { arriveDeltaNow, windowSize } from "../../pages/arrive";
import { pageBox } from "../../pages/keepFilled";
import { SHEET } from "../../pages/sheet";
import { useInExport } from "../../whiteboard/exportStyles";
import { KIT_CHECK_MS } from "../kit";
import { DateBar, slateRoom } from "../SlateWidget";
import { SLATE_TIME_ZONE, slateDateLabel, stepSlateDate } from "../today";
import { checkFootyKit, getFootyKit, subscribeFootyKit, type FootyKit } from "./footyKit";
import type { FootyData } from "./footyPinned";
import { SPORT_SLATE_TYPE, type SportSlateShape } from "./SportSlateShape";
import "./sport.css";

// The Football Slate widget's content (GT-14), footykit's code: loaded
// (lazily, by SportSlateShape.tsx) with the first one a page shows. The
// cards are footykit's own, one `SlateMatchCard` per match of the day
// (`slateMatches`: the day starts at 05:00 São Paulo time, so a 04:30 start
// is on the day before), under footykit's header line, in two columns as
// the NBA Slate. Each card brings its live score and odds (`live`: one
// request per day however many cards and widgets show it).

/** Two columns, as the NBA Slate (a one-match day: its one card). */
export const SPORT_SLATE_COLS = 2;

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

/** The widget, drawn with the kit loaded now; a newer kit draws it again from scratch. */
export default function SportSlateWidget({ shape }: { shape: SportSlateShape }) {
  const kit = useSyncExternalStore(subscribeFootyKit, getFootyKit);
  useEffect(() => watch(), []);
  if (!kit) return null;
  return <SportSlate key={kit.kitKey} kit={kit} shape={shape} />;
}

/** The day before or after, one undo step. */
export function stepSportSlate(editor: Editor, id: SportSlateShape["id"], dir: -1 | 1) {
  const cur = editor.getShape<SportSlateShape>(id);
  if (!cur) return;
  editor.markHistoryStoppingPoint("slate date");
  editor.updateShape<SportSlateShape>({ id, type: SPORT_SLATE_TYPE, props: { date: stepSlateDate(cur.props.date, dir) } });
}

function SportSlate({ kit, shape }: { kit: FootyKit; shape: SportSlateShape }) {
  const editor = useEditor();
  const content = useRef<HTMLDivElement>(null);
  const { date, w, h, scale } = shape.props;
  const inExport = useInExport();
  const d = useSyncExternalStore(subscribeData, () => data);
  useEffect(() => load(kit), [kit]);
  const ready = d.status === "ready" ? d.data : undefined;
  const matches = useMemo(() => (ready ? kit.slateMatches(ready, date) : null), [kit, ready, date]);
  const lone = useValue("sport slate alone selected", () => editor.getOnlySelectedShapeId() === shape.id && editor.isIn("select.idle") && !editor.getEditingShapeId(), [editor, shape.id]);

  // Keep the box the size of the cards (as the NBA Slate): the first time
  // (scale 0) the whole day is fitted to a third of the window.
  useLayoutEffect(() => {
    const el = content.current;
    if (!matches || !el || inExport) return;
    const measure = () => fit(editor, shape.id, el);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, matches, inExport]);

  const { SlateMatchCard } = kit;
  const cards = useMemo(() => {
    if (!ready || !matches?.length) return null;
    const cols = Math.min(SPORT_SLATE_COLS, matches.length);
    // footykit's grid: cards share their 1 px borders (each track is a card less 1 px)
    const grid = { gridTemplateColumns: `repeat(${cols}, ${kit.SLATE_CARD_WIDTH - 1}px)`, "--fk-slate-pad": "8px" } as CSSProperties;
    return (
      <div className="fk-root gs-sport-grid" style={grid}>
        <div className="fk-slate-header" data-testid="sport-slate-header">
          {kit.slateHeaderLabel(date, ["Football"])}
        </div>
        {matches.map((m) => (
          <div key={m.id} className="gs-sport-cell" data-testid="sport-slate-cell" data-sport="football" data-start={m.start}>
            <SlateMatchCard data={ready} matchId={m.id} timeZone={SLATE_TIME_ZONE} live />
          </div>
        ))}
      </div>
    );
  }, [kit, SlateMatchCard, ready, matches, date]);

  const z = scale || 1;
  const keep = { width: w / z, height: h / z };
  const state = d.status === "ready" ? (matches!.length ? "ready" : "empty") : d.status;
  return (
    <div
      ref={content}
      className="gs-slate gs-sport-slate"
      data-testid="sport-slate-widget"
      data-sports={shape.props.sports}
      data-date={date}
      data-state={state}
      data-kit={kit.kitSource}
      data-kit-version={kit.kitVersion}
      style={{ transform: `scale(${z})`, visibility: scale ? "visible" : "hidden" }}
    >
      {state === "ready" ? (
        cards
      ) : state === "empty" ? (
        <Message date={date} text="No football matches on this day" />
      ) : state === "failed" ? (
        <Message date={date} text="The football matches did not load" size={keep} retry={() => load(kit)} editor={editor} />
      ) : (
        <div style={keep} />
      )}
      {lone && scale > 0 && <DateBar editor={editor} id={shape.id} sport={{ step: (dir) => stepSportSlate(editor, shape.id, dir) }} />}
    </div>
  );
}

/** The day and why there are no cards; with `retry`, a "Try again". */
function Message({ date, text, size, retry, editor }: { date: string; text: string; size?: { width: number; height: number }; retry?: () => void; editor?: Editor }) {
  return (
    <div className="gs-slate-msg" data-testid="sport-slate-message" style={size}>
      <b>{slateDateLabel(date)}</b>
      <span>{text}</span>
      {retry && (
        <button type="button" className="gs-slate-retry" data-testid="sport-slate-retry" onPointerDown={(e) => editor?.markEventAsHandled(e)} onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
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
    const s = Math.min(room.w / natural.w, room.h / natural.h);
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
