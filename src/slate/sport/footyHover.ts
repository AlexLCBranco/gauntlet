import { useEffect, useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type RefObject, type SyntheticEvent } from "react";
import { react, type Editor } from "tldraw";

// GT-24: footykit's cards on the whiteboard behave as on footykit's own
// Slate. The cards bring their own hover windows (the streak, the season
// series, the competition's table, the small hints) and links (a team name,
// ↗); sport.css lets the pointer reach them. What the whiteboard
// adds is here:
// - a click: the whiteboard keeps every press (a click never reaches the
//   card), so a link or button pressed and released on the spot is opened
//   here, and a press that moves still moves the widget (as ../hover.tsx);
// - the season-series window is drawn inside the card (the streak's and the
//   competition's are drawn on the page itself): inside a scaled widget it
//   would land in the wrong place at the wrong size, so it is put back where
//   footykit asked for it, at reading size;
// - a pan, a zoom or a press elsewhere closes the open window (GT-9).

/** How far a press may move and still be a click. */
const CLICK_SLOP = 4;
/** A football card. */
const CARD = ".fk-card";
/** The season-series window, drawn inside the widget (the streak's is on the page). */
const SERIES = ".fk-series-pop:not(.fk-streak-pop)";
/** footykit's hover windows, wherever they are drawn. */
export const FOOTY_POPUPS = ".fk-series-pop, .fk-cc-pop";
const POPUPS = FOOTY_POPUPS;
const PRESSABLE = "a[href], button:not(:disabled)";
/** GT-29: a card's note box and its ⇄: their presses are the note's own (./footyNotes.ts). */
export const FOOTY_NOTE = ".fk-gnote, .fk-gnote-head";

const inside = (t: EventTarget | null, sel: string) => (t instanceof Element ? t.closest<HTMLElement>(sel) : null);

const own = (e: SyntheticEvent) => {
  if (inside(e.target, POPUPS)) e.stopPropagation();
};

/** Clicks on a football card's links and buttons. Spread the result on the widget. */
export function useFootyPress() {
  const press = useRef<{ x: number; y: number; el: HTMLElement }>(undefined);
  useEffect(() => {
    const up = (e: PointerEvent) => {
      const p = press.current;
      press.current = undefined;
      if (!p || !p.el.isConnected || Math.hypot(e.clientX - p.x, e.clientY - p.y) > CLICK_SLOP) return;
      if (p.el instanceof HTMLAnchorElement) window.open(p.el.href, "_blank", "noopener");
      else p.el.click();
    };
    window.addEventListener("pointerup", up, true);
    return () => window.removeEventListener("pointerup", up, true);
  }, []);
  return {
    onPointerDownCapture: (e: ReactPointerEvent) => {
      if (e.button !== 0 || inside(e.target, POPUPS) || inside(e.target, FOOTY_NOTE) || !inside(e.target, CARD)) return;
      const el = inside(e.target, PRESSABLE);
      if (el) press.current = { x: e.clientX, y: e.clientY, el };
    },
    // a press in a hover window is the window's own (the season series' ◀ ▶, a game of the streak): React carries it
    // here from footykit's windows, also from those drawn on the page itself, and on to the whiteboard, which would
    // start a selection or a move under it
    ...Object.fromEntries((["onPointerDown", "onPointerUp", "onClick", "onDoubleClick", "onContextMenu"] as const).map((k) => [k, own])) as Record<"onPointerDown" | "onPointerUp" | "onClick" | "onDoubleClick" | "onContextMenu", typeof own>,
    // a drag from a card moves the widget: the browser's own drag of a logo or link would drop that link on the
    // whiteboard as a web box
    onDragStartCapture: (e: SyntheticEvent) => {
      if (inside(e.target, CARD)) e.preventDefault();
    },
    // the link or button was already opened on the pointer's release (or the press was a drag)
    onClickCapture: (e: ReactMouseEvent) => {
      if (!e.nativeEvent.isTrusted || inside(e.target, POPUPS) || inside(e.target, FOOTY_NOTE) || !inside(e.target, CARD)) return;
      const el = inside(e.target, PRESSABLE);
      if (!el) return;
      e.preventDefault();
      if (!(el instanceof HTMLAnchorElement)) e.stopPropagation();
    },
  };
}

/** Puts a season-series window drawn inside the scaled widget `root` where footykit asked for it (window pixels), at reading size. */
function placeSeries(root: HTMLElement, pop: HTMLElement) {
  const r = root.getBoundingClientRect();
  // GT-25: a card drawn smaller (a Combined Slate's, CSS zoom) draws its window smaller too
  const zoom = Number(pop.closest<HTMLElement>("[data-gs-zoom]")?.dataset.gsZoom) || 1;
  const s = (root.offsetWidth ? r.width / root.offsetWidth : 1) * zoom;
  const left = parseFloat(pop.style.left) || 0;
  const top = parseFloat(pop.style.top) || 0;
  const want = `translate(${(left - r.left) / s - left}px, ${(top - r.top) / s - top}px) scale(${1 / s})`;
  if (pop.style.transform === want) return;
  pop.style.transformOrigin = "0 0";
  pop.style.transform = want;
}

/** Tells footykit's cards the pointer left: their hover windows close (footykit's own rule, within 100 ms). */
function closeFootyPopups() {
  if (!document.querySelector(POPUPS)) return;
  const over = [...document.querySelectorAll<HTMLElement>(`${CARD} :hover`)].pop();
  over?.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: document.documentElement }));
}

/** The widget's football hover windows: the season series in its place, and all closed by a pan, a zoom or a press elsewhere. */
export function useFootyPopups(root: RefObject<HTMLElement | null>, editor: Editor) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const fix = () => el.querySelectorAll<HTMLElement>(SERIES).forEach((pop) => placeSeries(el, pop));
    const mo = new MutationObserver(fix);
    mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] });
    let first = true;
    const stop = react("football popups follow the camera", () => {
      editor.getCamera();
      if (!first) closeFootyPopups();
      first = false;
    });
    const down = (e: PointerEvent) => {
      if (!inside(e.target, POPUPS)) closeFootyPopups();
    };
    window.addEventListener("pointerdown", down, true);
    return () => {
      mo.disconnect();
      stop();
      window.removeEventListener("pointerdown", down, true);
    };
  }, [root, editor]);
}
