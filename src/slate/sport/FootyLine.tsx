import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent as ReactMouseEvent } from "react";
import { createPortal } from "react-dom";

import { HOVER_CHIPS } from "../popupAim";
import { POP_SCALE_VAR } from "../popScale";
import { SLATE_TIME_ZONE } from "../today";
import { FOOTY_POPUPS } from "./footyHover";
import { footyLayer, type FootyKit } from "./footyKit";
import type { FootyData, NotesStore } from "./footyPinned";
import { openNote } from "./footyNotes";
import { hasNote, lineBox } from "./footyLines";
import "./footyLine.css";

// GT-151 (owner, 2026-12-28): on a Combined Slate a football match is one line across the widget, not a card.
// The line IS footykit's own card (its `SlateMatchCard`), laid out again by footyLine.css: every hover window, link,
// score and price on it is footykit's and works as on the card, and the rest of the whiteboard (Hide scores, Board,
// right-click) still finds the card. What is added here:
// - the pencil and the note: hidden while empty; the pencil opens it; a match with something written shows it by itself,
//   whatever the Slate's "Show notes" says (that switch is the NBA cards');
// - a hover window with what left the line (each side's last games, the stadium): the same card once more, showing only
//   those. It opens when the pointer rests on the line, not on a chip that has a window of its own.

/** How far a press may move and still be a click. */
const CLICK_SLOP = 4;
/** How long the pointer rests on a line before its window opens: longer than a way across it to a chip's window. */
const REST_MS = 300;
/** The window's grace after the pointer left (as footykit's own). */
const CLOSE_MS = 100;
/** Not the line itself: chips with a window of their own, links and buttons, the note. */
const NOT_LINE = `${HOVER_CHIPS}, a[href], button, .fk-card-note`;

type At = { x: number; top: number; bottom: number; s: number };
type Props = { kit: FootyKit; data: FootyData; id: string; store: NotesStore; /** the line's width, border to border */ width: number; teamLink: (teamId: string, day: string) => string; /** this match's score is hidden */ secret: boolean };

export function FootyLine({ kit, data, id, store, width, teamLink, secret }: Props) {
  const { SlateMatchCard } = kit;
  const root = useRef<HTMLDivElement>(null);
  const { zoom, card } = lineBox(width);

  // ---- the note
  const written = useSyncExternalStore(
    useCallback((fn: () => void) => store.subscribe(id, fn), [store, id]),
    () => hasNote(store.get(id)),
  );
  const [opened, setOpened] = useState(false);
  const [asked, setAsked] = useState(0);
  const field = () => root.current?.querySelector<HTMLElement>('.fk-gnote [data-testid="note-text"]') ?? null;
  // the pencil: the whiteboard keeps every press, so it is answered on the release, on the spot (as the Board button)
  const press = useRef<{ x: number; y: number }>(undefined);
  useEffect(() => {
    const up = (e: PointerEvent) => {
      const p = press.current;
      press.current = undefined;
      if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > CLICK_SLOP) return;
      setOpened(true);
      setAsked((n) => n + 1);
    };
    window.addEventListener("pointerup", up, true);
    return () => window.removeEventListener("pointerup", up, true);
  }, []);
  // after the whiteboard's own handling of the release (it takes the focus back to its canvas)
  useEffect(() => {
    if (!asked) return;
    const t = setTimeout(() => openNote(field()));
    return () => clearTimeout(t);
  }, [asked]);
  // Left empty, the note goes away again. Not while its marks menu is open, nor when the browser's window lost the focus.
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);
  const left = () => {
    clearTimeout(leaving.current);
    leaving.current = setTimeout(() => {
      if (!document.hasFocus() || root.current?.querySelector(".fk-card-note")?.contains(document.activeElement)) return;
      if (document.querySelector('[data-testid="marks-menu"]')) return left();
      setOpened(false);
    }, 200);
  };
  useEffect(() => () => clearTimeout(leaving.current), []);

  // ---- the hover window
  const [at, setAt] = useState<At>();
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  const grace = useRef<ReturnType<typeof setTimeout>>(undefined);
  // footykit's one-window gate: another window opening, a pan, a zoom or a press elsewhere closes this one
  const [close] = useState(() => {
    const c = () => {
      clearTimeout(grace.current);
      kit.releasePopup?.(c);
      setAt(undefined);
    };
    return c;
  });
  useEffect(
    () => () => {
      clearTimeout(rest.current);
      clearTimeout(grace.current);
      kit.releasePopup?.(close);
    },
    [kit, close],
  );
  const onMouseMove = (e: ReactMouseEvent) => {
    clearTimeout(rest.current);
    clearTimeout(grace.current);
    const t = e.target as Element;
    if (at || e.buttons || !root.current?.contains(t) || t.closest(FOOTY_POPUPS) || t.closest(NOT_LINE)) return;
    const x = e.clientX;
    rest.current = setTimeout(() => {
      const row = root.current?.querySelector(".fk-card-time")?.getBoundingClientRect();
      // a chip's window is still open: it stays
      if (!row || footyLayer().childElementCount) return;
      kit.claimPopup?.(close);
      setAt({ x, top: row.top, bottom: row.bottom, s: parseFloat(getComputedStyle(root.current!).getPropertyValue(POP_SCALE_VAR)) || 1 });
    }, REST_MS);
  };
  const onMouseLeave = () => {
    clearTimeout(rest.current);
    clearTimeout(grace.current);
    grace.current = setTimeout(close, CLOSE_MS);
  };

  const names = (() => {
    const m = data.snap.matches.find((x) => x.id === id);
    return m ? `${data.team(m.h).short} v ${data.team(m.a).short}` : "";
  })();
  const open = written || opened;
  return (
    <div
      ref={root}
      className="gs-line"
      data-note={open ? "open" : "closed"}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      onPointerDownCapture={() => clearTimeout(rest.current)}
      onFocus={(e) => {
        // a note being emptied stays until it is left
        if (!(e.target as Element).closest(".fk-card-note")) return;
        clearTimeout(leaving.current);
        setOpened(true);
      }}
      onBlur={left}
    >
      <div className="gs-sport-zoom" data-gs-zoom={zoom} style={{ zoom }}>
        <SlateMatchCard data={data} matchId={id} timeZone={SLATE_TIME_ZONE} teamLink={teamLink} live notes={open ? store : undefined} width={card} />
      </div>
      <button
        type="button"
        className="gs-line-pencil"
        data-testid="line-pencil"
        data-capture-exclude="true"
        aria-label={`Write a note: ${names}`}
        title="Write a note"
        onPointerDown={(e) => {
          if (e.button === 0) press.current = { x: e.clientX, y: e.clientY };
        }}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="M2.5 13.5l.8-3.2 7.6-7.6a1.4 1.4 0 0 1 2 0l.4.4a1.4 1.4 0 0 1 0 2l-7.6 7.6zM9.7 3.9l2.4 2.4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      </button>
      {at && <LineWindow kit={kit} data={data} id={id} at={at} secret={secret} names={names} />}
    </div>
  );
}

/** What left the line: each side's last games as squares, and the stadium. In the football windows' own layer. */
function LineWindow({ kit, data, id, at, secret, names }: { kit: FootyKit; data: FootyData; id: string; at: At; secret: boolean; names: string }) {
  const { SlateMatchCard } = kit;
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const [w, h] = [el.offsetWidth * at.s, el.offsetHeight * at.s];
    const below = at.bottom + 6;
    el.style.left = `${Math.max(8, Math.min(at.x - w / 2, innerWidth - w - 8))}px`;
    el.style.top = `${below + h <= innerHeight - 8 ? below : Math.max(8, at.top - 6 - h)}px`;
    // "Hide scores": this match's own square and the hints that spell its result give nothing away
    if (!secret) return;
    el.querySelectorAll(`.fk-fg-sq[data-match="${id}"]`).forEach((sq) => sq.setAttribute("data-gs-secret", ""));
    el.querySelectorAll(".fk-form[title], .fk-fg[title]").forEach((x) => x.removeAttribute("title"));
  });
  return createPortal(
    <div ref={ref} className="fk-pop gs-line-pop" role="dialog" aria-label={`Last games and stadium: ${names}`} data-testid="line-popup" data-capture-exclude="true" style={{ transform: `scale(${at.s})` }}>
      <SlateMatchCard data={data} matchId={id} timeZone={SLATE_TIME_ZONE} gameMenu={false} />
    </div>,
    footyLayer(),
  );
}
