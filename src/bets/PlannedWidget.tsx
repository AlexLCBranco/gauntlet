import { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useEditor, useValue, type Editor, type JsonValue } from "tldraw";

import { DateBar } from "../slate/DateBar";
import { useLinkPress } from "../slate/linkPress";
import { slateDayOf, stepSlateDate } from "../slate/today";
import { useInExport } from "../whiteboard/exportStyles";
import { watchBets } from "./betsData";
import { dayMonthOf, dayTitleOf, isBetsDay } from "./betsDay";
import { DrawBoundary } from "./DrawBoundary";
import { fitWidget } from "./fitWidget";
import { keepLines, usablePlanned, type PlannedDay } from "./planned";
import { askForPlanned, drawsPlanned, refreshPlanned, usePlanned, type PlannedKit } from "./plannedData";
import { PLANNED_TYPE, type PlannedShape } from "./PlannedShape";
import { BETS_LOGIN_URL, BETS_PLANNED_URL } from "./urls";
import { useKitThat } from "./useKitThat";
import "./bets.css";

// The Planned widget's content (GT-105): loaded (lazily, by PlannedShape.tsx) with the first one a page shows. The lines
// are drawn by the kit's `PlannedCard` (bettracker BT-171); "Place" and a placed pick open bettracker in a new tab.
// Live until its day is over (5:00 the next morning): then it keeps the lines it had (the shape's `kept`) and asks
// nothing. Only a past day this widget never had is asked for, once. A saved board always draws the kept lines.

/** What the widget shows (its `data-state`). */
type PlannedView = "loading" | "ready" | "empty" | "old" | "login" | "failed" | "over";

/** Whether the day is over; looked at again when the tab comes back. */
const useDayOver = (date: string) =>
  useSyncExternalStore(
    (fn) => {
      document.addEventListener("visibilitychange", fn);
      return () => document.removeEventListener("visibilitychange", fn);
    },
    () => date < slateDayOf(),
  );

export default function PlannedWidget({ shape }: { shape: PlannedShape }) {
  const editor = useEditor();
  const readonly = useValue("readonly", () => editor.getIsReadonly(), [editor]);
  const { kit, failed, again } = useKitThat(drawsPlanned);
  const { date, kept } = shape.props;
  const over = useDayOver(date);
  const lines = useMemo(() => (kit ? usablePlanned(kept[date], date, kit.PLANNED_API) : null), [kit, kept, date]);
  const shared = { shape, kit, kitFailed: failed, retryKit: failed ? again : undefined, lines };
  return readonly || (over && kept[date] !== undefined) ? <KeptPlanned {...shared} readonly={readonly} over={over} /> : <LivePlanned key={kit?.kitKey} {...shared} />;
}

type Shared = {
  shape: PlannedShape;
  kit: PlannedKit | null;
  kitFailed: boolean;
  retryKit?: () => void;
  /** The day's lines kept in the widget. */
  lines: PlannedDay | null;
};

function LivePlanned({ shape, kit, kitFailed, retryKit, lines }: Shared) {
  const editor = useEditor();
  const inExport = useInExport();
  const { date, kept } = shape.props;
  const d = usePlanned(date);
  useEffect(() => {
    if (kit) askForPlanned(kit, date);
  }, [kit, date]);
  useEffect(() => watchBets(), []);

  // The lines are kept with the widget (never an undo step), for when the day is over.
  const fresh = d.status === "ready" ? d.answer : null;
  useEffect(() => {
    if (!fresh || inExport || (kept[date] as { stamp?: unknown } | undefined)?.stamp === fresh.stamp) return;
    editor.run(() => editor.updateShape<PlannedShape>({ id: shape.id, type: PLANNED_TYPE, props: { kept: keepLines(kept, date, fresh as unknown as JsonValue) } }), { history: "ignore" });
  }, [editor, shape.id, kept, date, fresh, inExport]);

  const answer = d.answer ?? lines;
  let view: PlannedView;
  if (d.status === "login") view = "login";
  else if (!kit) view = kitFailed ? "failed" : "loading";
  else if (answer) view = d.status === "failed" ? "old" : answer.picks.length ? "ready" : "empty";
  else view = d.status === "failed" ? "failed" : "loading";
  const refresh = kit ? () => refreshPlanned(kit, date) : undefined;
  return <Planned shape={shape} kit={kit} view={view} answer={view === "login" ? null : answer} retry={retryKit ?? refresh} refresh={refresh} waiting={!!d.waiting} />;
}

/** A day that is over, or a saved board: the lines it had. */
function KeptPlanned({ shape, kit, kitFailed, retryKit, lines, readonly, over }: Shared & { readonly: boolean; over: boolean }) {
  const view: PlannedView = kit ? "over" : kitFailed ? "failed" : "loading";
  return <Planned shape={shape} kit={kit} view={view} answer={lines} retry={retryKit} readonly={readonly} dayOver={over} />;
}

function Planned({
  shape,
  kit,
  view,
  answer,
  retry,
  refresh,
  waiting,
  readonly,
  dayOver,
}: {
  shape: PlannedShape;
  kit: PlannedKit | null;
  view: PlannedView;
  answer: PlannedDay | null;
  retry?: () => void;
  /** The refresh mark's click (a live widget only). */
  refresh?: () => void;
  /** Asked again too soon: bettracker is asked in a few seconds. */
  waiting?: boolean;
  readonly?: boolean;
  dayOver?: boolean;
}) {
  const editor = useEditor();
  const content = useRef<HTMLDivElement>(null);
  const inExport = useInExport();
  const { date, scale } = shape.props;
  const links = useLinkPress("a[href]");
  const drawn = view !== "loading";
  const lone = useValue("planned alone selected", () => editor.getOnlySelectedShapeId() === shape.id && editor.isIn("select.idle") && !editor.getEditingShapeId(), [editor, shape.id]);

  // Keep the box the size of what is drawn: the first time (scale 0) it is fitted to the window.
  useLayoutEffect(() => {
    const el = content.current;
    if (!drawn || !el || inExport || readonly) return;
    const measure = () => fitWidget(editor, shape.id, el);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, drawn, inExport, readonly]);

  // The same answer (its stamp unchanged) and kit: the lines are not drawn again.
  const card = useMemo(() => {
    if (!kit || !answer?.picks.length) return null;
    const { PlannedCard } = kit;
    return <PlannedCard day={answer} />;
  }, [kit, answer]);
  const own = (e: { stopPropagation: () => void; button?: number }) => {
    if (e.button === 2) return; // a right-click is not the button's (widgets/rightClick.tsx)
    e.stopPropagation();
    editor.markEventAsHandled(e as never);
  };
  return (
    <div
      ref={content}
      className="gb-bets gb-planned"
      data-testid="planned-widget"
      data-date={date}
      data-state={view}
      data-kit-version={kit?.kitVersion}
      data-stamp={answer?.stamp}
      data-waiting={waiting || undefined}
      style={{ transform: `scale(${scale || 1})`, visibility: scale || !drawn ? "visible" : "hidden" }}
      {...links}
    >
      <div className="gb-head">
        <a className="gb-title" href={BETS_PLANNED_URL} target="_blank" rel="noopener" draggable={false} title="Open your planned picks in bettracker, in a new tab" data-testid="planned-title">
          Planned · {dayTitleOf(date)}
        </a>
        {refresh && !inExport && (
          <button
            type="button"
            className="gb-refresh"
            data-testid="planned-refresh"
            data-waiting={waiting || undefined}
            title={waiting ? "bettracker was asked a moment ago. It is asked again in a few seconds, by itself." : "Get the planned picks from bettracker again"}
            aria-label="Get the planned picks from bettracker again"
            onPointerDown={own}
            onPointerUp={own}
            onClick={refresh}
          >
            ⟳
          </button>
        )}
        {view === "old" && (
          <span className="gb-old" data-testid="planned-old" title="bettracker did not answer. These are the last planned picks it gave. They may have changed since.">
            Old: bettracker did not answer
          </span>
        )}
        {view === "over" && dayOver && card && (
          <span className="gb-about" data-testid="planned-over" title="This day is over, so this list does not change any more. bettracker has the newest.">
            Day over: the list stays as it was
          </span>
        )}
      </div>
      {card && (
        <DrawBoundary key={`${kit?.kitKey} ${date}`} version={answer?.stamp} what={`The planned picks of ${dayMonthOf(date)}`} log={`The planned widget could not draw the picks of ${date}`} retry={retry} waiting={waiting} own={own}>
          {card}
        </DrawBoundary>
      )}
      {!card && (
        <div className="gb-msg" data-testid="planned-message">
          {view === "loading" && "Getting the planned picks…"}
          {answer && (view === "empty" || view === "old" || view === "over") && `No planned picks on ${dayMonthOf(date)}`}
          {!answer && view === "over" && "This board has no planned picks saved for this day."}
          {view === "login" && (
            <>
              <a className="gb-link" href={BETS_LOGIN_URL} target="_blank" rel="noopener" draggable={false} data-testid="planned-login">
                Log in to bettracker
              </a>
              <span>It opens in a new tab. Your planned picks show here after you log in.</span>
            </>
          )}
          {view === "failed" && (
            <>
              bettracker did not answer
              {retry && (
                <button type="button" className="gb-retry" data-testid="planned-retry" disabled={waiting} onPointerDown={own} onPointerUp={own} onClick={retry}>
                  {waiting ? "Trying again in a few seconds…" : "Try again"}
                </button>
              )}
            </>
          )}
        </div>
      )}
      {!readonly && lone && scale > 0 && !inExport && <DateBar editor={editor} id={shape.id} unit="day" step={(dir) => stepPlanned(editor, shape.id, dir)} />}
    </div>
  );
}

/** The day before or after, one undo step (as a Slate's). */
function stepPlanned(editor: Editor, id: PlannedShape["id"], dir: -1 | 1) {
  const cur = editor.getShape<PlannedShape>(id);
  if (!cur || !isBetsDay(cur.props.date)) return;
  editor.markHistoryStoppingPoint("planned day");
  editor.updateShape<PlannedShape>({ id, type: PLANNED_TYPE, props: { date: stepSlateDate(cur.props.date, dir) } });
}
