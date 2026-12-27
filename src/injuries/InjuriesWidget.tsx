import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useEditor, useValue, type Editor } from "tldraw";

import { fitWidget } from "../bets/fitWidget";
import { DateBar } from "../slate/DateBar";
import { getKit, kitReady, subscribeKit } from "../slate/kit";
import { retrySlateData, useSlateData } from "../slate/SlateWidget";
import { MARK_TIP, markItems, whyTip } from "../rosters/markItems";
import { setMark, useDayMarks } from "../rosters/marks";
import { useButtonPress } from "../rosters/press";
import { nextMark, triOf, type DayMarks, type LineStatus as RosterStatus } from "../rosters/rosters";
import { WhyPop } from "../rosters/WhyPop";
import { slateDateLabel, slateDayOf, stepSlateDate } from "../slate/today";
import { teamAbbr } from "../stats/espn";
import { useInExport } from "../whiteboard/exportStyles";
import { useRightClick, type MenuItem } from "../widgets/rightClick";
import { ago, backText, dayLines, isNew, NO_MARKS, splitWatched, STATUS, teamName, type Game, type Line, type Marks } from "./injuries";
import { refreshInjuries, setWatched, useInjuries, useMarks, useWatched } from "./injuriesData";
import { samePlayer } from "./names";
import { INJURIES_TYPE, KEEP_DAYS, type InjuriesShape } from "./InjuriesShape";
import { WatchPlayer } from "./WatchPlayer";
import "./injuries.css";

// GT-80: the Injuries widget's content. The day's games (which teams play, in tip-off order) are calendarkit's, the
// same schedule the Slates draw; who is hurt is ESPN's list as it is NOW (injuriesData.ts). So a day that is over is
// never drawn from today's list: it keeps the lines it had (the shape's `kept`), and asks nothing.
// GT-86: the owner's own marks (../rosters/marks.ts, shared with the Rosters widget) win over ESPN's statuses.

type View = "loading" | "ready" | "old" | "failed" | "no-schedule" | "over";

export default function InjuriesWidget({ shape }: { shape: InjuriesShape }) {
  const editor = useEditor();
  const readonly = useValue("readonly", () => editor.getIsReadonly(), [editor]);
  const over = shape.props.date < slateDayOf();
  return over || readonly ? <KeptInjuries shape={shape} readonly={readonly} /> : <LiveInjuries shape={shape} />;
}

function LiveInjuries({ shape }: { shape: InjuriesShape }) {
  const editor = useEditor();
  const inExport = useInExport();
  const { date, kept } = shape.props;
  const kit = useSyncExternalStore(subscribeKit, getKit);
  useEffect(() => void kitReady(), []);
  const schedule = useSlateData(kit);
  const d = useInjuries();
  const marks = useMarks();
  const own = useDayMarks(date);
  const games = useMemo(() => {
    if (!kit || schedule.status !== "ready") return null;
    return kit.slateNight(schedule.data, date).map(({ game }): Game => [teamAbbr(game.awayTeam?.teamTricode ?? "") ?? "", teamAbbr(game.homeTeam?.teamTricode ?? "") ?? ""]);
  }, [kit, schedule, date]);
  const lines = useMemo(() => (games && d.answer ? dayLines(d.answer.players, marks, games, d.now, own) : null), [games, d.answer, marks, d.now, own]);

  // The lines are kept with the widget (never an undo step), for when the day is over.
  useEffect(() => {
    if (!lines || inExport || JSON.stringify(kept[date]) === JSON.stringify(lines)) return;
    const days = Object.entries({ ...kept, [date]: lines }).sort(([a], [b]) => (a < b ? 1 : -1));
    editor.run(() => editor.updateShape<InjuriesShape>({ id: shape.id, type: INJURIES_TYPE, props: { kept: Object.fromEntries(days.slice(0, KEEP_DAYS)) } }), { history: "ignore" });
  }, [editor, shape.id, kept, date, lines, inExport]);

  let view: View;
  if (schedule.status === "failed") view = "no-schedule";
  else if (!lines) view = d.status === "failed" ? "failed" : "loading";
  else view = d.status === "failed" ? "old" : "ready";
  return (
    <Injuries
      shape={shape}
      view={view}
      lines={lines ?? []}
      games={games ?? []}
      marks={marks}
      own={own}
      now={d.now}
      waiting={!!d.waiting}
      refresh={refreshInjuries}
      retry={view === "no-schedule" && kit ? () => retrySlateData(kit) : refreshInjuries}
    />
  );
}

/** A day that is over, or a saved board: the lines it had. */
function KeptInjuries({ shape, readonly }: { shape: InjuriesShape; readonly: boolean }) {
  return <Injuries shape={shape} view="over" lines={shape.props.kept[shape.props.date] ?? null} games={[]} marks={NO_MARKS} now={null} readonly={readonly} />;
}

function Injuries({
  shape,
  view,
  lines,
  games,
  marks,
  own: ownMarks,
  now,
  waiting,
  refresh,
  retry,
  readonly,
}: {
  shape: InjuriesShape;
  view: View;
  /** Null: a day that is over and was never seen here. */
  lines: Line[] | null;
  games: readonly Game[];
  marks: Marks;
  /** GT-86: the owner's marks of the day; none: the statuses can't be changed. */
  own?: DayMarks;
  /** Null: no "2 h ago" (a day that is over). */
  now: number | null;
  waiting?: boolean;
  refresh?: () => void;
  retry?: () => void;
  readonly?: boolean;
}) {
  const editor = useEditor();
  const content = useRef<HTMLDivElement>(null);
  const inExport = useInExport();
  const watched = useWatched();
  const { date, scale, watchedOnly } = shape.props;
  const lone = useValue("injuries alone selected", () => editor.getOnlySelectedShapeId() === shape.id && editor.isIn("select.idle") && !editor.getEditingShapeId(), [editor, shape.id]);
  const drawn = view !== "loading";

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

  const own = (e: { stopPropagation: () => void; button?: number }) => {
    if (e.button === 2) return; // a right-click is not the button's (widgets/rightClick.tsx)
    e.stopPropagation();
    editor.markEventAsHandled(e as never);
  };
  const { top, rest } = splitWatched(lines ?? [], watched, games, ownMarks);
  const shown = watchedOnly ? top : [...top, ...rest];
  const starred = (l: Line) => watched.some((w) => samePlayer(w, l));
  const canMark = !!ownMarks && !inExport;
  const hasLines = view === "ready" || view === "old" || (view === "over" && !!lines);

  /** GT-119: whose "Why…" is open, and where. */
  const [why, setWhy] = useState<{ player: string; x: number; y: number } | null>(null);
  const whyLine = why && shown.find((l) => l.id === why.player);

  // GT-85: a line's right-click menu, and the widget's
  useRightClick(shape.id, !inExport, {
    thing: (el) => {
      const row = el.closest<HTMLElement>("[data-player]");
      const player = row?.dataset.player;
      const l = shown.find((x) => x.id === player);
      if (!l) return null;
      const on = starred(l);
      const items: MenuItem[] = [{ id: "watch", label: on ? "Stop watching" : "Watch", tip: on ? "Take his star away" : "He goes on top, with a star", run: () => setWatched(l, !on) }];
      const openWhy = () => {
        const b = row!.querySelector(".gin-name")!.getBoundingClientRect();
        setWhy({ player: l.id, x: b.left, y: b.bottom + 4 });
      };
      if (canMark) items.push(...markItems(date, triOf(l.team), { full: l.full, name: l.name, status: rosterStatus(l), mine: l.mine }, openWhy));
      return { title: l.full, items };
    },
    widget: () => {
      const items: MenuItem[] = [{ id: "watched-only", label: watchedOnly ? "Show everyone" : "Watched only", run: () => setWatchedOnly(editor, shape.id, !watchedOnly) }];
      if (refresh && !waiting) items.push({ id: "refresh", label: "Get the injuries again", run: refresh });
      return items;
    },
  });

  // GT-86: a click on a status, or on its dot
  const presses = useButtonPress(editor, (what, button) => {
    const l = shown.find((x) => x.id === button.closest<HTMLElement>("[data-player]")?.dataset.player);
    if (l && canMark) setMark(date, triOf(l.team), l, what === "unmark" ? null : nextMark(rosterStatus(l)));
  });

  let message = "";
  if (view === "loading") message = "Getting the injuries…";
  else if (view === "failed") message = "ESPN did not answer, so there is no list yet.";
  else if (view === "no-schedule") message = "The list of games did not load.";
  else if (!hasLines) message = "This day is over. ESPN only tells who is hurt now, and this list was not open that day.";
  else if (view !== "over" && !games.length) message = "No NBA games on this day.";
  else if (watchedOnly && !shown.length) message = "None of the players you watch plays on this day.";
  else if (!shown.length) message = "Nobody in this day's games is on the injury list.";

  return (
    <div
      ref={content}
      className="gin"
      data-testid="injuries-widget"
      data-date={date}
      data-state={view}
      data-waiting={waiting || undefined}
      style={{ transform: `scale(${scale || 1})`, visibility: scale || !drawn ? "visible" : "hidden" }}
      {...presses}
    >
      <div className="gin-head">
        <b>Injuries</b>
        <span className="gin-day">{slateDateLabel(date).replace(/, \d{4}$/, "")}</span>
        {watchedOnly && <span className="gin-day">· watched only</span>}
        {refresh && !inExport && (
          <button
            type="button"
            className="gin-refresh"
            data-testid="injuries-refresh"
            data-waiting={waiting || undefined}
            title={waiting ? "ESPN was asked a moment ago. It is asked again in a few seconds, by itself." : "Get the injuries again"}
            aria-label="Get the injuries again"
            onPointerDown={own}
            onPointerUp={own}
            onClick={refresh}
          >
            ⟳
          </button>
        )}
      </div>
      {hasLines && shown.length > 0 && (
        <div className="gin-table" data-testid="injuries-list">
          {shown.map((l, i) => {
            const before = shown[i - 1];
            // a thin line between games, and under the watched players
            const cut = !!before && (i === top.length || (i > top.length && before.game !== l.game));
            const on = starred(l);
            const s = STATUS[l.status];
            return (
              <Fragment key={l.id}>
                {cut && <div className="gin-cut" data-testid="injuries-cut" />}
                <div className="gin-row" data-testid="injuries-line" data-player={l.id} data-status={l.status} data-watched={on || undefined} data-mine={l.mine}>
                  <button
                    type="button"
                    className="gin-star"
                    data-testid="injuries-star"
                    aria-pressed={on}
                    disabled={readonly}
                    title={on ? `Stop watching ${l.full}` : `Watch ${l.full}: he goes on top`}
                    aria-label={on ? `Stop watching ${l.full}` : `Watch ${l.full}`}
                    onPointerDown={own}
                    onPointerUp={own}
                    onClick={() => setWatched(l, !on)}
                  >
                    {on ? "★" : "☆"}
                  </button>
                  <span className="gin-team" title={teamName(l.team)}>
                    {l.team}
                  </span>
                  <span className="gin-name" title={l.full}>
                    {l.name}
                    {isNew(marks, l) && (
                      <span className="gin-new" data-testid="injuries-new" title="This changed since you last opened the board">
                        New
                      </span>
                    )}
                  </span>
                  <span className="gin-status">
                    {canMark ? (
                      <button type="button" data-do="mark" data-testid="injuries-status" title={`${whyTip(l.note)}${s.tip} Click to mark ${MARK_TIP[nextMark(rosterStatus(l))]}.`} aria-label={`${l.full}: ${s.word}`}>
                        {s.word}
                      </button>
                    ) : (
                      <span title={whyTip(l.note) + s.tip}>{s.word}</span>
                    )}
                    {l.mine &&
                      (canMark ? (
                        <button type="button" className="gin-dot" data-do="unmark" data-testid="injuries-dot" title={`${whyTip(l.note)}You set this. Click to go back to what ESPN says.`} aria-label={`Go back to what ESPN says about ${l.full}`} />
                      ) : (
                        <span className="gin-dot" data-testid="injuries-dot" title={`${whyTip(l.note)}You set this.`} />
                      ))}
                  </span>
                  <span className="gin-why">
                    {l.why}
                    {l.note && (
                      <span className={l.why ? "gin-note gin-after" : "gin-note"} data-testid="injuries-note" title="Why you marked him">
                        {l.note}
                      </span>
                    )}
                  </span>
                  <span className="gin-at" title="When ESPN last changed it">
                    {now === null ? "" : ago(l.at, now)}
                  </span>
                  <span className="gin-at" title="The day ESPN thinks he plays again">
                    {backText(l.back, date)}
                  </span>
                </div>
              </Fragment>
            );
          })}
        </div>
      )}
      {message && (
        <div className="gin-msg" data-testid="injuries-message">
          {message}
          {(view === "failed" || view === "no-schedule") && (
            <button type="button" className="gin-retry" data-testid="injuries-retry" disabled={waiting} onPointerDown={own} onPointerUp={own} onClick={retry}>
              {waiting ? "Trying again in a few seconds…" : "Try again"}
            </button>
          )}
        </div>
      )}
      <div className={view === "old" ? "gin-foot gin-old" : "gin-foot"} data-testid="injuries-foot">
        {view === "old" ? "ESPN did not answer. This is the last list it gave." : view === "over" && lines ? "Injuries from ESPN, as they were on this day." : "Injuries from ESPN"}
      </div>
      {why && whyLine?.mine && canMark && <WhyPop key={why.player} editor={editor} at={why} day={date} full={whyLine.full} note={whyLine.note} close={() => setWhy(null)} testid="injuries-menu-why" />}
      {!readonly && lone && scale > 0 && !inExport && (
        <DateBar editor={editor} id={shape.id} unit="day" step={(dir) => stepInjuries(editor, shape.id, dir)}>
          <button
            type="button"
            className="gs-slate-scores"
            aria-pressed={watchedOnly}
            title={watchedOnly ? "Show every hurt player again" : "Show only the players with a star"}
            data-testid="injuries-watched-only"
            onClick={() => setWatchedOnly(editor, shape.id, !watchedOnly)}
          >
            {watchedOnly ? "Show everyone" : "Watched only"}
          </button>
          <WatchPlayer playsToday={games.length ? (team) => games.some((g) => g.includes(team)) : undefined} />
        </DateBar>
      )}
    </div>
  );
}

/** A line's status as the Rosters call it: "" = nothing wrong with him. */
const rosterStatus = (l: Line): RosterStatus => (l.status === "playing" || l.status === "back" || l.status === "none" ? "" : l.status);

function setWatchedOnly(editor: Editor, id: InjuriesShape["id"], watchedOnly: boolean) {
  editor.markHistoryStoppingPoint("injuries watched only");
  editor.updateShape<InjuriesShape>({ id, type: INJURIES_TYPE, props: { watchedOnly } });
  editor.getContainer().focus({ preventScroll: true });
  editor.focus();
}

function stepInjuries(editor: Editor, id: InjuriesShape["id"], dir: -1 | 1) {
  const cur = editor.getShape<InjuriesShape>(id);
  if (!cur) return;
  editor.markHistoryStoppingPoint("injuries day");
  editor.updateShape<InjuriesShape>({ id, type: INJURIES_TYPE, props: { date: stepSlateDate(cur.props.date, dir) } });
}
