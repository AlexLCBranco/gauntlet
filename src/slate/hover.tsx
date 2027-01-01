import { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type SyntheticEvent } from "react";
import { react, type Editor, type TLShapeId } from "tldraw";

import type { CalendarData, NightCold, TeamLinks } from "./calendarkit";
import { GameBetLines, useGameBets } from "./CardBets";
import type { Kit } from "./kit";
import { hideStripResults } from "./hideScores";
import { noteField } from "./noteField";
import { onNoteScrollbar } from "./noteScroll";
import { InLayer, popLayer } from "./popLayer";
import { MATCHUP_TIP, matchupAt, matchupUrl } from "./matchupAt";
import { installPopupAim } from "./popupAim";
import { SLATE_TIME_ZONE } from "./today";
import { CLICK_SLOP } from "../widgets/holdPick";

export { InLayer, popLayer };

// Slate step 3 (speed session Part 4): hovering a Slate widget feels like
// hovering calendarkit's Slate in /calendar, without selecting the widget
// first. The popups are calendarkit's own (its tooltip, streak popup and
// season-series popup hooks, the ones /calendar's CalendarView uses), drawn
// outside the whiteboard's canvas, in one layer on the page itself
// (`popLayer`): fixed to the window, so a widget's box never clips them,
// no item covers them and they are drawn as big as the widget (GT-39,
// src/slate/popScale.ts; never under half size). The links on the cards (↗, a final score, a team) open
// in a new tab on a click; a press that moves still moves the widget.

/** Closes the open popup now, whichever Slate widget's it is: calendarkit's
    one-popup gate (CK-6) closes its holder at once when another claims it.
    Not the hooks' "pointer left" (an 80 ms grace for the trip into a
    popup): after a pan or zoom the browser hovers what is under the still
    pointer again, which cancelled that grace and kept the popup (GT-9). */
const noPopup = () => {};
export function closePopupsNow(kit: Kit) {
  // GT-63: by force, so a pinned popup (calendarkit CK-88) closes too
  kit.claimPopup(noPopup, true);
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

/** What of a card's note takes presses itself (GT-4): its field and ⇄; GT-41: the marks spot (the eyes) and its menu,
    and the bar that styles the selected words (calendarkit CK-55, CK-56, CK-67). */
export const OWN_NOTE = '[data-testid="note-text"][contenteditable="true"], textarea, [data-testid="note-switch"], [data-testid="marks-spot"], [data-testid="marks-menu"], [data-testid="style-bar"]';

/** GT-63 (calendarkit CK-88): what a click pins the popup of: the record and fatigue tips, a streak, a season series, the game's "⋯". */
export const PINS = "[data-tip], [data-streak], [data-series-game], [data-game-links]";

/** GT-164: a link in a pop-up that a drag carries the widget by (a square of a player's last five). */
const CARRY = "[data-gs-carry]";
type Carry = { shape: HTMLElement; pointerId: number };

/** Hands a press on a pop-up, now a drag, to the whiteboard as a press on the widget: it moves from here as by its cards. */
function carryWidget(editor: Editor, { shape: el, pointerId }: Carry, from: { x: number; y: number }, e: PointerEvent) {
  const shape = editor.getShape(el.dataset.shapeId as TLShapeId);
  const canvas = el.closest(".tl-canvas");
  if (!shape || !canvas || !editor.isIn("select.idle")) return;
  canvas.setPointerCapture(pointerId); // as tldraw does on a press: the release comes to it wherever it is
  // `carried`: no edge of an item under the pop-up is resized (whiteboard/hoverResize.ts)
  const press = { carried: true, type: "pointer", target: "shape", shape, name: "pointer_down", point: { ...from, z: e.pressure }, pointerId, button: 0, isPen: e.pointerType === "pen", shiftKey: e.shiftKey, altKey: e.altKey, ctrlKey: e.ctrlKey || e.metaKey, metaKey: e.metaKey, accelKey: e.ctrlKey || e.metaKey } as const;
  editor.dispatch(press);
}

/** GT-133: a team's name. calendarkit opens the team's seven games from its logo and its name; here only the logo does. */
const onTeamName = (e: SyntheticEvent) => !!(e.target as Element).closest?.(".ck-slate-name");

/** The press a click would pin a popup with. */
type PinPress = { pin?: Element };

/**
 * The widget's hover and links: spread `handlers` on the widget, give its
 * cards `teamLinks` (TeamLinkContext), render `node`. `date` is the night shown: a team link
 * opens that team's Calendar there. `inBar`: the card in the bar on top of a game board.
 */
export function useSlateHover(kit: Kit, editor: Editor, data: CalendarData | undefined, date: string, scores?: { hidden: boolean; shown: readonly string[] }, frozen = false, inBar = false) {
  // calendarkit's hooks, from the kit shown (a newer kit draws the widget
  // again from scratch: SlateWidget's key)
  // GT-13: the day strips' squares get their matchups ("vs NYK", the logo,
  // its page) as in /calendar (calendarkit's CalendarView). A live kit older
  // than calendarkit 1.78.1 has no lookup: plain squares, as before.
  // GT-59: while the Slate hides its scores, the squares show no result (no green or red) unless shown again
  const hidden = !!scores?.hidden;
  const shownKey = scores?.shown.join("|") ?? "";
  const stripGames = useMemo(
    () => hideStripResults(data && kit.stripGamesOf ? kit.stripGamesOf(data, kit.hoopsjunkieLink) : undefined, hidden, shownKey ? shownKey.split("|") : []),
    [kit, data, hidden, shownKey],
  );
  const tooltip = kit.useTooltip(stripGames);
  const streak = kit.useStreakPopup(data, { gameLink: kit.hoopsjunkieLink });
  const series = kit.useSeriesPopup(data, { gameLink: kit.hoopsjunkieLink });
  // GT-110, GT-133: a team's logo: its seven games around this one. On its name the pointer has left the logo.
  const teamAround = kit.useTeamAroundPopup(data, { gameLink: kit.hoopsjunkieLink, timeZone: SLATE_TIME_ZONE });
  const around = {
    ...teamAround,
    handlers: {
      ...teamAround.handlers,
      onMouseOver: (e: SyntheticEvent) => (onTeamName(e) ? teamAround.handlers.onMouseLeave() : teamAround.handlers.onMouseOver(e)),
      onFocus: (e: SyntheticEvent) => (onTeamName(e) ? undefined : teamAround.handlers.onFocus(e)),
    },
  };
  const aroundHost = useRef<HTMLDivElement>(null);
  // the framed game's score stays hidden there while its card hides it (calendarkit.css)
  useLayoutEffect(() => {
    const g = aroundHost.current?.querySelector(".ck-around-game[data-current]");
    g?.toggleAttribute("data-gs-hidden", hidden && !scores?.shown.includes(`nba:${g.getAttribute("data-game-id")}`));
    // in the bar there is no room over the away team: under the whole bar, so the strip never covers the home team
    const strip = inBar && g?.closest<HTMLElement>(".ck-around-pop");
    const bar = strip && document.querySelector(".gs-game-bar");
    if (strip && bar) strip.style.top = `${bar.getBoundingClientRect().bottom + 2}px`;
  });
  // GT-24: the game button ("⋯", "❄" on a cold game) opens calendarkit's own little window of links, as on its Slate page
  // GT-71: with the owner's bets on that game above the links
  const bets = useGameBets(date, frozen);
  const links = kit.useGameLinksPopup(data, { cold: kit.liveColdStore(), extra: ({ gameId }) => <GameBetLines bets={bets} data={data} gameId={gameId} date={date} link={kit.hoopsjunkieLink} /> });
  const all = [tooltip, streak, series, around, links];
  const allRef = useRef(all);
  allRef.current = all;
  // GT-63: the chip a click just unpinned: the pointer still on it opens no hover popup until it leaves the chip
  const quiet = useRef<Element>(undefined);
  const hushed = (e: SyntheticEvent) => {
    if (quiet.current?.contains(e.target as Node)) return true;
    quiet.current = undefined;
    return false;
  };
  const hideRef = useRef(() => {});
  hideRef.current = () => {
    tooltip.handlers.onMouseLeave();
    streak.handlers.onMouseLeave();
    series.handlers.onMouseLeave();
    around.handlers.onMouseLeave();
    links.handlers.onMouseLeave();
  };

  // The popups stay with what they point at: a pan or zoom, or a press
  // anywhere but on a popup (moving or scaling the widget), closes them at
  // once (GT-9).
  useEffect(() => {
    // GT-67: the chips crossed on the way into an open pop-up don't take over
    installPopupAim();
    let first = true;
    const stop = react("slate popups follow the camera", () => {
      editor.getCamera();
      if (!first) closePopupsNow(kit);
      first = false;
    });
    const down = (e: PointerEvent) => {
      // GT-63: a press on a Slate's chip may be a click that pins its popup (the hooks close a pinned one elsewhere)
      const onPin = e.target instanceof Element && e.button === 0 && !!e.target.closest(".tl-shape, .gs-game-bar")?.contains(e.target.closest(PINS)) && !e.target.closest("a[href]");
      if (!onPin && !(e.target instanceof Node && popLayer().contains(e.target))) closePopupsNow(kit);
      // GT-4: a press anywhere but in the open note saves it and closes it
      // (owner's click-away rule; tldraw may keep the focus where it was)
      const open = noteField(document.activeElement);
      // (calendarkit's notes only: a football card's are footykit's, sport/footyNotes.ts)
      if (open && open.closest(".gs-slate .ck-slate-card") && !(e.target instanceof Element && (open.contains(e.target) || open.closest(".ck-slate-card")?.contains(e.target.closest(OWN_NOTE)))))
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
  const press = useRef<{ x: number; y: number; href?: string; note?: HTMLElement; carry?: Carry } & PinPress>(undefined);
  useEffect(() => {
    // GT-63: a press on a chip that moves is a drag: the Slate is picked (holdPick.ts) and moves, popups close
    const move = (e: PointerEvent) => {
      const p = press.current;
      if (!(p?.pin || p?.carry) || Math.hypot(e.clientX - p.x, e.clientY - p.y) <= CLICK_SLOP) return;
      const carry = p.carry;
      p.pin = undefined;
      closePopupsNow(kit);
      if (!carry) return;
      press.current = undefined; // a drag for good: back where it began, it opens nothing
      carryWidget(editor, carry, p, e);
    };
    const cancel = () => {
      press.current = undefined;
    };
    const up = (e: PointerEvent) => {
      const p = press.current;
      press.current = undefined;
      if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > CLICK_SLOP) return;
      // GT-63 (calendarkit CK-88): a click pins the chip's popup; a second click on it closes it. A kit with no pins: hover only.
      const pin = p.pin;
      // a pinned popup still open at the release: this click is on its own chip, and closes it
      if (pin?.isConnected) quiet.current = popLayer().querySelector("[data-pinned]") ? pin : undefined;
      if (pin?.isConnected) for (const h of allRef.current) (h.handlers as { onClick?: (e: SyntheticEvent) => void }).onClick?.({ target: pin, currentTarget: pin } as unknown as SyntheticEvent);
      if (p.href) window.open(p.href, "_blank", "noopener");
      // after the whiteboard's own handling of the release (it takes the
      // focus back to its canvas), so the note keeps it
      const note = p.note;
      if (note) setTimeout(() => note.isConnected && note.click());
    };
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", cancel, true);
    return () => {
      cancel();
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", cancel, true);
    };
  }, [editor, kit]);
  const teamLinks = useMemo<TeamLinks>(() => ({ href: (teamId) => kit.teamCalendarUrl(teamId, date) }), [kit, date]);

  const handlers = {
    onMouseOver: (e: SyntheticEvent) => {
      const at = matchupAt(e.target);
      if (at && !at.el.hasAttribute("data-gs-at")) {
        at.el.setAttribute("data-gs-at", "");
        at.el.title ||= MATCHUP_TIP;
      }
      if (!hushed(e)) all.forEach((h) => h.handlers.onMouseOver(e));
    },
    onFocus: (e: SyntheticEvent) => hushed(e) || all.forEach((h) => h.handlers.onFocus(e)),
    onMouseLeave: () => hideRef.current(),
    onBlur: tooltip.handlers.onBlur,
    // GT-4: presses in an open note (its field, its ⇄) are the note's
    // (caret, selecting text, switching), never the whiteboard's (no
    // select, no move of the widget)
    onPointerDown: (e: ReactPointerEvent) => {
      if ((e.target as Element).closest?.(OWN_NOTE)) e.stopPropagation();
    },
    onPointerDownCapture: (e: ReactPointerEvent) => {
      const t = e.target as Element;
      const note = e.button === 0 && !onNoteScrollbar(t, e.clientX) ? t.closest?.<HTMLElement>('[data-testid="note"][data-editable]') : null;
      if (note) press.current = { x: e.clientX, y: e.clientY, note };
      // GT-63: a plain press on a chip may be a click that pins its popup (the Slate is not picked by it: holdPick.ts)
      const pin = e.button === 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !t.closest?.(`a[href], ${OWN_NOTE}`) ? t.closest?.(PINS) : null;
      if (pin) press.current = { x: e.clientX, y: e.clientY, pin };
      // GT-69: the "@" opens both teams' schedules
      const at = e.button === 0 ? matchupAt(t) : undefined;
      if (at) press.current = { x: e.clientX, y: e.clientY, href: matchupUrl(at.gameId) };
      const a = e.button === 0 ? (e.target as Element).closest?.<HTMLAnchorElement>("a[href]") : null;
      if (!a) return;
      const team = kit.teamLinkTarget(a);
      if (team) a.href = teamLinks.href(team.teamId);
      // (React carries the pop-up's press here, so the widget is the one the pop-up is of; none in a game board's bar)
      const shape = a.matches(CARRY) ? e.currentTarget.closest<HTMLElement>(".tl-shape") : null;
      press.current = { x: e.clientX, y: e.clientY, href: a.href, carry: shape ? { shape, pointerId: e.pointerId } : undefined };
    },
    // The link was opened on the pointer's release (or the press was a drag)
    onClickCapture: (e: ReactMouseEvent) => {
      if ((e.target as Element).closest?.("a[href]")) e.preventDefault();
    },
  };

  return {
    handlers,
    teamLinks,
    node: (tooltip.node || streak.node || series.node || around.node || links.node) && (
      <InLayer>
        {tooltip.node}
        {streak.node}
        {series.node}
        <div ref={aroundHost}>{around.node}</div>
        {links.node}
      </InLayer>
    ),
  };
}
