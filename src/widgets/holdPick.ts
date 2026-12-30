import type { Editor, StateNode, TLShapeId } from "tldraw";

import { MATCHUP_AT } from "../slate/matchupAt";
import { HOVER_CHIPS } from "../slate/popupAim";
import { edgeResizeAt } from "../whiteboard/hoverResize";

// GT-68 (owner, 2026-12-18): "if i click inside the slate in the gauntlet this box appears for a split second and then
// vanishes it shouldnt appear at all". The box is the style panel (src/style/StylePanel.tsx), shown while something
// is picked. tldraw picks a shape on the press itself, so a press on a widget's card, note, chip or link picked the
// widget, and the panel came; then the click did its own thing (a note took the focus and the panel hid for it,
// hideForEditing.ts; a link opened a tab; the Board button dropped the pick) and the panel went.
// Here a plain press on what in a widget does something of its own when clicked (below) does not pick the widget: the pick is held back, and given
// only once the press moves (a drag from a card still moves the widget, as tldraw would). A click never picks it, so
// the panel is never drawn. Picking the widget on purpose (its edge, its header, a box drawn around it, Shift) is as
// before. (GT-63 did the same for the chips that pin a pop-up; this takes over that hold for every widget.)

// 2026-12-18 (owner: "clicking stuff inside the gauntlet doesnt do anything"): the first version held the pick for the
// whole card, so a click on a card's plain parts (its time, its empty space) did nothing at all: no pick, so no date
// bar, no resize, no delete. A click there picks the widget again, on the press, and the panel stays (no flash).

/** What in a Slate does something of its own when clicked: links, buttons, the chips with a pop-up, the notes. */
const SLATE_CONTENT = `a[href], button, ${HOVER_CHIPS}, ${MATCHUP_AT}, [data-testid="note"], .fk-gnote`;
/** Per widget kind: what in it a click is for (not a pick of the widget). Anything else in it picks it. */
const CONTENT: Record<string, string> = {
  "calendarkit-slate": SLATE_CONTENT,
  "sport-slate": SLATE_CONTENT,
  "tennis-slate": "a[href], button, input, summary",
  // (GT-154: a team in a bracket; an ordinary map has none)
  "linkkit-map": "[data-bracket-pick]",
  // the Bets widget and the Stats card: their links and buttons (the title, ⟳, a game's row). The rest of them takes
  // no presses of its own (a press there is on the widget itself, and picks it, as a press on a picture does)
  // (GT-90: and a note being typed in)
  "bets-day": "a[href], button, textarea",
  "bets-ladder": "a[href], button",
  "ladder-part": "a[href], button, textarea",
  "bets-planned": "a[href], button",
  injuries: "button",
  rosters: "a[href], button",
  lines: "button, textarea",
  "play-check": "button",
  angle: "a[href], button, textarea",
  "player-stats": "a[href], button",
  standings: "a[href], button, [data-st-games], [data-streak], [data-tip]",
  // (a game's row opens the game)
  rotations: "a[href], button, .clickable",
};

/** How far (screen px) a press may move and still be a click, as tldraw counts it: more is a drag, the widget is picked
    and moves. (It was 2: a click whose pointer slipped 3 px on a chip picked the Slate and lost the chip's pop-up.) */
export const CLICK_SLOP = 4;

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
    if (e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || editor.getCurrentToolId() !== "select") return;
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
    if (!press || press.moved || Math.hypot(e.clientX - press.x, e.clientY - press.y) <= CLICK_SLOP) return;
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
  // A press held still for half a second: tldraw starts the move then, with what is picked. Nothing is while the pick is
  // held back, so it gave up, and the drag that came after did nothing. While held, the move waits for the drag itself.
  const pointing = editor.getStateDescendant("select.pointing_shape") as (StateNode & Record<string, unknown>) | undefined;
  const longPress = pointing?.onLongPress as ((info: unknown) => void) | undefined;
  if (pointing && longPress)
    Object.defineProperty(pointing, "onLongPress", {
      value(this: StateNode, info: unknown) {
        if (!press || press.moved) longPress.call(this, info);
      },
      configurable: true,
      writable: true,
    });
  window.addEventListener("pointerdown", down, true);
  window.addEventListener("pointermove", move, true);
  window.addEventListener("pointerup", up, true);
  window.addEventListener("pointercancel", release, true);
  return () => {
    release();
    if (pointing && longPress) Object.defineProperty(pointing, "onLongPress", { value: longPress, configurable: true, writable: true });
    window.removeEventListener("pointerdown", down, true);
    window.removeEventListener("pointermove", move, true);
    window.removeEventListener("pointerup", up, true);
    window.removeEventListener("pointercancel", release, true);
  };
}
