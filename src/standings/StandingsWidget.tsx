import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useEditor, useValue, type Editor } from "tldraw";

import { barGame, boardGame } from "../games/barGame";
import { OWN_BOARD } from "../games/ownBoard";
import { realDayOf } from "../pages/pageDay";
import { daysOfPages } from "../pages/pageDayLive";
import { DateBar } from "../slate/DateBar";
import { getKit, kitReady, subscribeKit } from "../slate/kit";
import { usePopScale } from "../slate/popScale";
import { retrySlateData, useSlateData, watch } from "../slate/SlateWidget";
import { isSlateDate, SLATE_TIME_ZONE, slateDayOf } from "../slate/today";
import { useInExport } from "../whiteboard/exportStyles";
import { useRightClick, type MenuItem } from "../widgets/rightClick";
import { dayBefore, headWords, NATURAL, tableBefore } from "./standings";
import { STANDINGS_TYPE, type StandingsShape } from "./StandingsShape";
import { hoopsjunkieLink, leagueStandings, MOVE_DAYS, StandingsView, teamCalendarUrl, TeamLinkContext } from "./table";
import { useTableHover } from "./useTableHover";
import "./standings.css";

// The Standings widget's content (GT-152): CalendarKit's own table (table.ts) over the schedule the Slates read, once
// per page. Its box is one fixed size, scaled as a whole: nothing in it can change the size on the page.

/** The day of the page the widget is on; "" for a page with none (a free board). */
function useDayOfPage(editor: Editor, id: StandingsShape["id"]): string {
  // a game's board: its game's day
  barGame.use();
  const own = OWN_BOARD ? (boardGame()?.day ?? "") : null;
  const page = useValue(
    "day of the page of the standings",
    () => {
      const at = OWN_BOARD ? undefined : editor.getAncestorPageId(id);
      return at ? (realDayOf(daysOfPages(editor), at) ?? "") : "";
    },
    [editor, id],
  );
  return own ?? page;
}

export default function StandingsWidget({ shape }: { shape: StandingsShape }) {
  const editor = useEditor();
  const inExport = useInExport();
  const readonly = useValue("readonly", () => editor.getIsReadonly(), [editor]);
  const { pin, w } = shape.props;
  const kit = useSyncExternalStore(subscribeKit, getKit);
  // the kit brings CalendarKit's colours and font, and the live schedule
  useEffect(() => void kitReady(), []);
  useEffect(() => watch(), []);
  const schedule = useSlateData(kit);
  const data = schedule.status === "ready" ? schedule.data : undefined;

  const live = useDayOfPage(editor, shape.id);
  const still = readonly || inExport;
  // kept with the widget (never an undo step), for a saved copy of the page
  useEffect(() => {
    if (still || live === shape.props.day) return;
    editor.run(() => editor.updateShape<StandingsShape>({ id: shape.id, type: STANDINGS_TYPE, props: { day: live } }), { history: "ignore", ignoreShapeLock: true });
  }, [editor, shape.id, shape.props.day, live, still]);
  const day = pin || (still ? shape.props.day : live) || null;
  const today = slateDayOf();

  const root = useRef<HTMLDivElement>(null);
  const table = useMemo(() => (data ? (day ? tableBefore(data, day) : { standings: leagueStandings(data), games: data.games }) : null), [data, day]);
  const hover = useTableHover(editor, root, data, table?.games ?? []);
  const scale = w / NATURAL.w;
  usePopScale(root, editor, scale);

  const links = useMemo(() => ({ href: (teamId: number) => teamCalendarUrl(teamId, day ?? today) }), [day, today]);
  // drawn again only when what it shows changes, not when a pop-up opens
  const tables = useMemo(
    () =>
      data && (
        <TeamLinkContext.Provider value={links}>
          <StandingsView data={data} set="games" gameLink={hoopsjunkieLink} timeZone={SLATE_TIME_ZONE} today={today} date={day ? dayBefore(day) : undefined} />
        </TeamLinkContext.Provider>
      ),
    [data, links, today, day],
  );

  const lone = useValue("standings alone selected", () => editor.getOnlySelectedShapeId() === shape.id && editor.isIn("select.idle"), [editor, shape.id]);
  const [picking, setPicking] = useState(false);
  useEffect(() => {
    if (!lone) setPicking(false);
  }, [lone]);
  const setPin = (next: string) => {
    editor.markHistoryStoppingPoint("pin the standings");
    editor.updateShape<StandingsShape>({ id: shape.id, type: STANDINGS_TYPE, props: { pin: next } });
  };
  const unpin = () => {
    setPin("");
    setPicking(false);
    editor.getContainer().focus({ preventScroll: true });
    editor.focus();
  };
  const pinItem = pin ? "Pin to another day…" : "Pin to a day…";
  const unpinItem = live ? "Follow this page's day again" : "Show today's again";
  useRightClick(shape.id, !still, {
    widget: () => {
      // once the menu is gone, which takes the keys back to the whiteboard
      const items: MenuItem[] = [{ id: "pin", label: pinItem, run: () => setTimeout(() => (editor.select(shape.id), setPicking(true))) }];
      if (pin) items.push({ id: "unpin", label: unpinItem, run: unpin });
      return items;
    },
  });

  const words = table && headWords(day, today, table.standings.through);
  const state = data ? "ready" : schedule.status === "failed" ? "failed" : "loading";
  return (
    <div
      ref={root}
      className="gst ck-root"
      data-testid="standings-widget"
      data-state={state}
      data-day={day ?? ""}
      data-pinned={pin ? "" : undefined}
      style={{ width: NATURAL.w, height: NATURAL.h, transform: `scale(${scale})` }}
      {...hover.handlers}
    >
      {words && (
        <div className="gst-head">
          <b data-testid="standings-title-words">{words.title}</b>
          <span data-testid="standings-counts">
            {words.counts}
            {pin && " · pinned to this day"}
          </span>
        </div>
      )}
      {tables}
      {state === "ready" && (
        <div className="gst-key" data-testid="standings-key">
          <span>
            <i className="ck-st-key ck-st-key-playoffs" /> The first 6 are in the playoffs
          </span>
          <span>
            <i className="ck-st-key ck-st-key-playin" /> 7 to 10 play for the last 2 places
          </span>
          <span>▲ ▼ Places won or lost in {MOVE_DAYS} days</span>
          <span>Underlined number: tied with another team</span>
        </div>
      )}
      {state !== "ready" && (
        <div className="gst-msg" data-testid="standings-message">
          {state === "loading" ? (
            "Getting the standings…"
          ) : (
            <>
              The standings did not load.
              <button type="button" data-testid="standings-retry" onPointerDown={(e) => editor.markEventAsHandled(e)} onClick={() => kit && retrySlateData(kit)}>
                Try again
              </button>
            </>
          )}
        </div>
      )}
      {!inExport && hover.node}
      {lone && !still && (
        <DateBar editor={editor} id={shape.id} unit="day">
          {pin || picking ? (
            <PinBox pin={pin} focus={picking} set={setPin} />
          ) : (
            <button type="button" className="gst-bar" data-testid="standings-pin" title="Always show the standings before the games of one day" onClick={() => setPicking(true)}>
              {pinItem}
            </button>
          )}
          {pin && (
            <button type="button" className="gst-bar" data-testid="standings-unpin" onClick={unpin}>
              {unpinItem}
            </button>
          )}
        </DateBar>
      )}
    </div>
  );
}

/** The day it is pinned to, in the bar over the widget. */
function PinBox({ pin, focus, set }: { pin: string; focus: boolean; set: (day: string) => void }) {
  const box = useRef<HTMLInputElement>(null);
  // the box keeps what is being typed: it is only written in when the day changes
  useEffect(() => {
    if (box.current && box.current.value !== pin) box.current.value = pin;
  }, [pin]);
  // The right-click menu gives the keys back to the whiteboard when it is really gone, on a busy PC after the box got
  // them: until the person presses something (2 s at most), the box takes them again.
  useEffect(() => {
    const el = box.current;
    if (!focus || !el) return;
    let frame = 0;
    const take = () => el.focus({ preventScroll: true });
    const again = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(take);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      clearTimeout(end);
      el.removeEventListener("blur", again);
      window.removeEventListener("pointerdown", stop, true);
      window.removeEventListener("keydown", stop, true);
    };
    const end = setTimeout(stop, 2000);
    el.addEventListener("blur", again);
    window.addEventListener("pointerdown", stop, true);
    window.addEventListener("keydown", stop, true);
    take();
    return stop;
  }, [focus]);
  return (
    <label className="gst-pin">
      Before the games of
      <input
        ref={box}
        type="date"
        defaultValue={pin}
        data-testid="standings-pin-day"
        onPointerDown={(e) => e.stopPropagation()}
        onChange={(e) => {
          const d = e.target.value;
          if (isSlateDate(d) && d !== pin && e.target.validity.valid && d > "2000") set(d);
        }}
      />
    </label>
  );
}
