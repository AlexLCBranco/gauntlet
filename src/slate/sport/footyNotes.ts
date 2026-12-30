import { useEffect, useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { noteField } from "../noteField";
import { onNoteScrollbar } from "../noteScroll";

// GT-29: a football card's note box on the whiteboard behaves as the NBA
// Slate widget's (GT-4, GT-11; ../hover.tsx). The box is footykit's own (its
// kit's card with `notes`): a text field that is always there. What the
// whiteboard adds is here:
// - a click on the box opens it for typing; a press that moves still moves
//   the widget and opens nothing (the field takes the caret only on the
//   pointer's release, on the spot);
// - while it is open, presses in it (the caret, selecting text) and on its ⇄
//   are the note's own, never the whiteboard's, and ⇄ keeps the field open;
// - a press anywhere else saves the note and closes it (footykit saves on
//   the field's blur, and as typed).
// GT-41: the field is footykit's styled-text box since FK-114 (a textarea
// before); presses on the marks spot (the eyes), its menu and the bar that
// styles the selected words are the note's own too, like ⇄.

/** How far a press may move and still be a click. */
const CLICK_SLOP = 4;
const BOX = ".fk-gnote";
const SWITCH = '.fk-gnote-switch, [data-testid="marks-spot"], [data-testid="marks-menu"], [data-testid="style-bar"]';
const CARD = ".fk-card";

const el = (t: EventTarget | null) => (t instanceof Element ? t : null);
const fieldOf = (t: EventTarget | null) => noteField(el(t)?.closest(BOX)?.querySelector('[data-testid="note-text"][contenteditable="true"], textarea') ?? null);
/** The note field being typed in, if it is a football card's on a Slate widget. */
const openField = () => {
  const a = noteField(document.activeElement);
  return a?.closest(`.gs-sport-slate ${BOX}`) ? a : null;
};

/** Opens a note's field for typing, the caret at its end. */
export function openNote(f: HTMLElement | null) {
  if (!f?.isConnected) return;
  f.focus({ preventScroll: true });
  // GT-41: a styled-text box takes the caret at its start; put it at the end, as the NBA notes do
  if (!f.isContentEditable) return;
  const r = document.createRange();
  r.selectNodeContents(f);
  r.collapse(false);
  document.getSelection()?.removeAllRanges();
  document.getSelection()?.addRange(r);
}

/** The football cards' notes. Spread the result on the widget (with the other handlers of the same names). */
export function useFootyNotes() {
  const press = useRef<{ x: number; y: number; field: HTMLElement }>(undefined);
  useEffect(() => {
    const up = (e: PointerEvent) => {
      const p = press.current;
      press.current = undefined;
      if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > CLICK_SLOP) return;
      // after the whiteboard's own handling of the release (it takes the focus back to its canvas)
      setTimeout(() => {
        openNote(p.field);
      });
    };
    // a press anywhere but in the open note, or on its card's ⇄, saves and closes it
    const down = (e: PointerEvent) => {
      const open = openField();
      if (!open) return;
      const t = el(e.target);
      if (t && (open.closest(BOX)!.contains(t) || (t.closest(SWITCH) && t.closest(CARD) === open.closest(CARD)))) return;
      open.blur();
    };
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointerdown", down, true);
    return () => {
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointerdown", down, true);
    };
  }, []);
  return {
    onPointerDownCapture: (e: ReactPointerEvent) => {
      const field = e.button === 0 && !onNoteScrollbar(e.target, e.clientX) ? fieldOf(e.target) : null;
      if (field && document.activeElement !== field) press.current = { x: e.clientX, y: e.clientY, field };
    },
    // the browser's own focus on a press: not before the release (a drag from a note moves the widget), and never
    // taken from the open field by its ⇄
    onMouseDownCapture: (e: ReactMouseEvent) => {
      // GT-66: a press on the note's scrollbar is the scrollbar's
      if (onNoteScrollbar(e.target, e.clientX)) return;
      const field = fieldOf(e.target);
      if ((field && document.activeElement !== field) || el(e.target)?.closest(SWITCH)) e.preventDefault();
    },
    // presses in the open field and on a ⇄ are the note's own
    onPointerDown: (e: ReactPointerEvent) => {
      const field = fieldOf(e.target);
      if ((field && document.activeElement === field) || el(e.target)?.closest(SWITCH)) e.stopPropagation();
    },
  };
}
