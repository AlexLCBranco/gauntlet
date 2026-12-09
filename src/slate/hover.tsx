import { useEffect, useMemo, useRef, useSyncExternalStore, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { react, type Editor } from "tldraw";

import type { CalendarData, NightCold, TeamLinks } from "./calendarkit";
import type { Kit } from "./kit";

// Slate step 3 (speed session Part 4): hovering a Slate widget feels like
// hovering calendarkit's Slate in /calendar, without selecting the widget
// first. The popups are calendarkit's own (its tooltip, streak popup and
// season-series popup hooks, the ones /calendar's CalendarView uses), drawn
// outside the whiteboard's canvas, in one layer on the page itself
// (`popLayer`): fixed to the window, so a widget's box never clips them,
// no item covers them and they keep their reading size however small the
// widget is scaled. The links on the cards (↗, a final score, a team) open
// in a new tab on a click; a press that moves still moves the widget.

let layer: HTMLElement | null = null;
/** The one layer every Slate widget's popups and date bar are drawn in:
    a `.ck-root` (calendarkit's colours and font), above the whiteboard. */
export function popLayer(): HTMLElement {
  if (layer?.isConnected) return layer;
  layer = document.createElement("div");
  layer.className = "ck-root ck-slate-widget gs-slate-pops";
  layer.dataset.testid = "slate-popups";
  document.body.appendChild(layer);
  return layer;
}

/** Presses on what is drawn in the layer are its own: React would carry
    them (through the portal) to the whiteboard's canvas, which would start
    a selection under them. */
const own = (e: SyntheticEvent) => e.stopPropagation();
export function InLayer({ children }: { children: ReactNode }) {
  return createPortal(
    <div className="gs-slate-pop-host" onPointerDown={own} onPointerUp={own} onClick={own} onDoubleClick={own} onContextMenu={own}>
      {children}
    </div>,
    popLayer(),
  );
}

/** Closes the open popup now, whichever Slate widget's it is: calendarkit's
    one-popup gate (CK-6) closes its holder at once when another claims it.
    Not the hooks' "pointer left" (an 80 ms grace for the trip into a
    popup): after a pan or zoom the browser hovers what is under the still
    pointer again, which cancelled that grace and kept the popup (GT-9). */
const noPopup = () => {};
function closePopupsNow(kit: Kit) {
  kit.claimPopup(noPopup);
  kit.releasePopup(noPopup);
}

/**
 * GT-24: how cold each game of a night is where it is played (calendarkit's own store: one weather request per night
 * however many widgets show it, only for nights near today). A cold game's "⋯" button is drawn as "❄". `games` null:
 * nothing is asked (a Slate from an archive file, a night not loaded yet).
 */
export function useNightCold(kit: Kit, date: string, games: Parameters<ReturnType<Kit["liveColdStore"]>["show"]>[1] | null): NightCold | undefined {
  const cold = kit.liveColdStore();
  const night = useSyncExternalStore(
    useMemo(() => (fn: () => void) => cold.subscribe(date, fn), [cold, date]),
    () => cold.get(date),
  );
  useEffect(() => {
    if (games?.length) cold.show(date, games);
  }, [cold, date, games]);
  return night;
}

/** What of an open note takes presses itself (GT-4): its field and ⇄. */
const OWN_NOTE = 'textarea, [data-testid="note-switch"]';

/** How far a press may move and still be a click on a link. */
const CLICK_SLOP = 4;

/**
 * The widget's hover and links: spread `handlers` on the widget, give its
 * cards `teamLinks` (TeamLinkContext), render `node`. `date` is the night shown: a team link
 * opens that team's Calendar there.
 */
export function useSlateHover(kit: Kit, editor: Editor, data: CalendarData | undefined, date: string) {
  // calendarkit's hooks, from the kit shown (a newer kit draws the widget
  // again from scratch: SlateWidget's key)
  // GT-13: the day strips' squares get their matchups ("vs NYK", the logo,
  // its page) as in /calendar (calendarkit's CalendarView). A live kit older
  // than calendarkit 1.78.1 has no lookup: plain squares, as before.
  const stripGames = useMemo(() => (data && kit.stripGamesOf ? kit.stripGamesOf(data, kit.hoopsjunkieLink) : undefined), [kit, data]);
  const tooltip = kit.useTooltip(stripGames);
  const streak = kit.useStreakPopup(data, { gameLink: kit.hoopsjunkieLink });
  const series = kit.useSeriesPopup(data, { gameLink: kit.hoopsjunkieLink });
  // GT-24: the game button ("⋯", "❄" on a cold game) opens calendarkit's own little window of links, as on its Slate page
  const links = kit.useGameLinksPopup(data, { cold: kit.liveColdStore() });
  const all = [tooltip, streak, series, links];
  const hideRef = useRef(() => {});
  hideRef.current = () => {
    tooltip.handlers.onMouseLeave();
    streak.handlers.onMouseLeave();
    series.handlers.onMouseLeave();
    links.handlers.onMouseLeave();
  };

  // The popups stay with what they point at: a pan or zoom, or a press
  // anywhere but on a popup (moving or scaling the widget), closes them at
  // once (GT-9).
  useEffect(() => {
    let first = true;
    const stop = react("slate popups follow the camera", () => {
      editor.getCamera();
      if (!first) closePopupsNow(kit);
      first = false;
    });
    const down = (e: PointerEvent) => {
      if (!(e.target instanceof Node && layer?.contains(e.target))) closePopupsNow(kit);
      // GT-4: a press anywhere but in the open note saves it and closes it
      // (owner's click-away rule; tldraw may keep the focus where it was)
      const open = document.activeElement;
      // (calendarkit's notes only: a football card's are footykit's, sport/footyNotes.ts)
      if (open instanceof HTMLTextAreaElement && open.closest(".gs-slate .ck-slate-card") && !(e.target instanceof Element && (open.contains(e.target) || open.closest(".ck-slate-card")?.contains(e.target.closest(OWN_NOTE)))))
        open.blur();
    };
    window.addEventListener("pointerdown", down, true);
    return () => {
      stop();
      window.removeEventListener("pointerdown", down, true);
    };
  }, [kit, editor]);

  // A link (↗, a final score, a team; on a card or in a popup) opens in a
  // new tab when clicked; a note (GT-4) opens for typing. The whiteboard
  // keeps the press (its click never reaches the card), so a drag that
  // starts on one still moves the widget.
  const press = useRef<{ x: number; y: number; href?: string; note?: HTMLElement }>(undefined);
  useEffect(() => {
    const up = (e: PointerEvent) => {
      const p = press.current;
      press.current = undefined;
      if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > CLICK_SLOP) return;
      if (p.href) window.open(p.href, "_blank", "noopener");
      // after the whiteboard's own handling of the release (it takes the
      // focus back to its canvas), so the note keeps it
      const note = p.note;
      if (note) setTimeout(() => note.isConnected && note.click());
    };
    window.addEventListener("pointerup", up, true);
    return () => window.removeEventListener("pointerup", up, true);
  }, []);
  const teamLinks = useMemo<TeamLinks>(() => ({ href: (teamId) => kit.teamCalendarUrl(teamId, date) }), [kit, date]);

  const handlers = {
    onMouseOver: (e: SyntheticEvent) => all.forEach((h) => h.handlers.onMouseOver(e)),
    onFocus: (e: SyntheticEvent) => all.forEach((h) => h.handlers.onFocus(e)),
    onMouseLeave: () => hideRef.current(),
    onBlur: tooltip.handlers.onBlur,
    // GT-4: presses in an open note (its field, its ⇄) are the note's
    // (caret, selecting text, switching), never the whiteboard's (no
    // select, no move of the widget)
    onPointerDown: (e: ReactPointerEvent) => {
      if ((e.target as Element).closest?.(OWN_NOTE)) e.stopPropagation();
    },
    onPointerDownCapture: (e: ReactPointerEvent) => {
      const note = e.button === 0 ? (e.target as Element).closest?.<HTMLElement>('[data-testid="note"][data-editable]') : null;
      if (note) press.current = { x: e.clientX, y: e.clientY, note };
      const a = e.button === 0 ? (e.target as Element).closest?.<HTMLAnchorElement>("a[href]") : null;
      if (!a) return;
      const team = kit.teamLinkTarget(a);
      if (team) a.href = teamLinks.href(team.teamId);
      press.current = { x: e.clientX, y: e.clientY, href: a.href };
    },
    // The link was opened on the pointer's release (or the press was a drag)
    onClickCapture: (e: ReactMouseEvent) => {
      if ((e.target as Element).closest?.("a[href]")) e.preventDefault();
    },
  };

  return {
    handlers,
    teamLinks,
    node: (tooltip.node || streak.node || series.node || links.node) && (
      <InLayer>
        {tooltip.node}
        {streak.node}
        {series.node}
        {links.node}
      </InLayer>
    ),
  };
}
