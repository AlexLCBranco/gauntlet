import type { Editor, TLShapeId } from "tldraw";

import { edgeResizeAt } from "../whiteboard/hoverResize";

// GT-68 (owner, 2026-12-18): "if i click inside the slate in the gauntlet this box appears for a split second and then
// vanishes it shouldnt appear at all". The box is the style panel (src/style/StylePanel.tsx), shown while something
// is picked. tldraw picks a shape on the press itself, so a press on a widget's card, note, chip or link picked the
// widget, and the panel came; then the click did its own thing (a note took the focus and the panel hid for it,
// hideForEditing.ts; a link opened a tab; the Board button dropped the pick) and the panel went.
// Here a plain press on what a widget's content is (below) does not pick the widget: the pick is held back, and given
// only once the press moves (a drag from a card still moves the widget, as tldraw would). A click never picks it, so
// the panel is never drawn. Picking the widget on purpose (its edge, its header, a box drawn around it, Shift) is as
// before. (GT-63 did the same for the chips that pin a pop-up; this takes over that hold for every widget.)

/** Per widget kind: what in it is its content (a click there is the content's, not a pick of the widget). */
const CONTENT: Record<string, string> = {
  // the NBA Slate: its cards (a note, a chip, the "⋯", a team, the Board button) and any link or button (Underdog)
  "calendarkit-slate": ".ck-slate-card, .gs-board-button, a[href], button",
  // the Football / Combined Slates: calendarkit's and footykit's cards
  "sport-slate": ".ck-slate-card, .fk-card, .gs-board-button, a[href], button",
  // the Bets widget and the Stats card: their links and buttons (the title, ⟳, a game's row). The rest of them takes
  // no presses of its own (a press there is on the widget itself, and picks it, as a press on a picture does)
  "bets-day": "a[href], button",
  "player-stats": "a[href], button",
};

/** How far a press may move before it is a drag: then the widget is picked and moves. */
const SLOP = 2;

/** The widget a press on `t` is a press on the content of, or undefined. */
export function contentPress(editor: Editor, t: EventTarget | null): TLShapeId | undefined {
  if (!(t instanceof Element)) return undefined;
  const el = t.closest<HTMLElement>(".tl-shape");
  const id = el?.dataset.shapeId as TLShapeId | undefined;
  const shape = id ? editor.getShape(id) : undefined;
  const sel = shape && CONTENT[shape.type];
  if (!sel) return undefined;
  const hit = t.closest(sel);
  return hit && el!.contains(hit) ? id : undefined;
}

/** Picks the pressed widget as tldraw would have on the press (its pick was held back while it could be a click). */
export function pickForDrag(editor: Editor, shapeId: TLShapeId | undefined) {
  const shape = shapeId ? editor.getShape(shapeId) : undefined;
  if (!shape || !editor.isIn("select.pointing_shape")) return;
  const outer = editor.getOutermostSelectableShape(shape);
  const sel = editor.getSelectedShapeIds();
  if (sel.includes(outer.id) || editor.isAncestorSelected(outer)) return;
  // inside a pick of several items: the drag moves them all (tldraw's own rule)
  if (sel.length > 1 && editor.getSelectionRotatedPageBounds()?.containsPoint(editor.inputs.getCurrentPagePoint())) return;
  editor.markHistoryStoppingPoint("selecting shape");
  editor.setSelectedShapes([outer.id]);
}

/** Starts the hold; returns its stop. */
export function holdWidgetPicks(editor: Editor): () => void {
  let press: { x: number; y: number; id: TLShapeId; unblock: () => void; moved?: boolean } | undefined;
  const release = () => {
    press?.unblock();
    press = undefined;
  };
  const down = (e: PointerEvent) => {
    release();
    if (e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || editor.getCurrentToolId() !== "select" || editor.getIsReadonly()) return;
    const id = contentPress(editor, e.target);
    if (!id) return;
    // picked already (on purpose): the press is tldraw's as before
    const outer = editor.getOutermostSelectableShape(id);
    if (editor.getSelectedShapeIds().includes(outer.id) || editor.isAncestorSelected(outer)) return;
    // a press in an item's edge band resizes it (hoverResize.ts), which needs the pick
    if (edgeResizeAt(editor, editor.screenToPage({ x: e.clientX, y: e.clientY }))) return;
    const unblock = editor.sideEffects.registerBeforeChangeHandler("instance_page_state", (prev, next) =>
      next.selectedShapeIds === prev.selectedShapeIds ? next : { ...next, selectedShapeIds: prev.selectedShapeIds },
    );
    press = { x: e.clientX, y: e.clientY, id, unblock };
  };
  const move = (e: PointerEvent) => {
    if (!press || press.moved || Math.hypot(e.clientX - press.x, e.clientY - press.y) <= SLOP) return;
    press.moved = true;
    press.unblock();
    pickForDrag(editor, press.id);
  };
  const up = () => {
    const p = press;
    release();
    // a click inside a widget leaves nothing else picked either (as a click on the empty page would)
    if (p && !p.moved && editor.getSelectedShapeIds().length > 0) editor.selectNone();
  };
  window.addEventListener("pointerdown", down, true);
  window.addEventListener("pointermove", move, true);
  window.addEventListener("pointerup", up, true);
  window.addEventListener("pointercancel", release, true);
  return () => {
    release();
    window.removeEventListener("pointerdown", down, true);
    window.removeEventListener("pointermove", move, true);
    window.removeEventListener("pointerup", up, true);
    window.removeEventListener("pointercancel", release, true);
  };
}
