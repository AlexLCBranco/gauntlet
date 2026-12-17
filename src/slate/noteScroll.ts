import { useEffect, type RefObject } from "react";

// GT-66: a Slate note longer than its 3-line box (GT-11) scrolls inside, on the whiteboard as on the sites.
// - The wheel over a note that can scroll is the note's: the browser scrolls it (smoothly, by the wheel's amount),
//   and the whiteboard never gets the wheel, so it never pans or zooms there, also at the note's ends. Before,
//   tldraw's canvas took every wheel (it scrolls nothing itself) unless the note was open for typing, and footykit's
//   field sends a wheel over a note not clicked into on to the page behind it (right on footykit's site; the
//   whiteboard has no page to scroll). Ctrl + wheel there does nothing (no zoom of the whiteboard or the browser).
// - A press on the note's scrollbar drags the scrollbar: the whiteboard never sees it (no pick, no move, no
//   selection box), and the note does not open for typing.
// One listener of each per widget, on its content, in the capture phase: before the kits' own listeners on the
// note's field and before tldraw's on its canvas.

/** A Slate note's box, either kit's. */
const NOTE_BOX = '[data-testid="note"], .fk-gnote, .ck-gnote';

const scrolls = (el: HTMLElement) => {
  if (el.scrollHeight <= el.clientHeight + 1) return false;
  const oy = getComputedStyle(el).overflowY;
  return oy === "auto" || oy === "scroll";
};

/** The scrolling part of the note under `t` (its box, or its field, whichever overflows), or null. */
export function noteScroller(t: EventTarget | null): HTMLElement | null {
  if (!(t instanceof Element)) return null;
  const box = t.closest(NOTE_BOX);
  if (!box) return null;
  for (let p: Element | null = t; p; p = p.parentElement) {
    if (p instanceof HTMLElement && scrolls(p)) return p;
    if (p === box) break;
  }
  return null;
}

/** Whether a press at (clientX, clientY) on `t` is on a note's scrollbar (the widget may be scaled and zoomed). */
export function onNoteScrollbar(t: EventTarget | null, clientX: number): boolean {
  if (!(t instanceof HTMLElement) || !t.closest(NOTE_BOX) || !scrolls(t)) return false;
  const r = t.getBoundingClientRect();
  if (!r.width || !t.offsetWidth) return false;
  const x = (clientX - r.left) * (t.offsetWidth / r.width);
  return x >= t.clientLeft + t.clientWidth;
}

/** The notes of the widget drawn in `content` scroll with the wheel and their scrollbar (see the top of this file). */
export function useNoteScroll(content: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = content.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      if (!noteScroller(e.target)) return;
      e.stopPropagation();
      if (e.ctrlKey || e.metaKey) e.preventDefault();
    };
    const press = (e: PointerEvent | MouseEvent) => {
      if (onNoteScrollbar(e.target, e.clientX)) e.stopPropagation();
    };
    el.addEventListener("wheel", wheel, { capture: true, passive: false });
    el.addEventListener("pointerdown", press);
    el.addEventListener("mousedown", press);
    return () => {
      el.removeEventListener("wheel", wheel, { capture: true });
      el.removeEventListener("pointerdown", press);
      el.removeEventListener("mousedown", press);
    };
  }, [content]);
}
