import { useEffect, type RefObject } from "react";
import { createShapeId, toRichText, type Editor } from "tldraw";

import { addPicturesAndAsk } from "./AskCategory";
import { withUse } from "./shelf";
import { changeShelf, placeStamp, type Stamp } from "./store";
import { todayLabel } from "./today";

// What the stamps tray and the library (GT-120) share: putting a stamp on
// the page, dragging one, and taking in a pasted or dropped picture.

type Point = { x: number; y: number };

/** GT-3: today's date (day/month, São Paulo) as a normal text, its middle
    at `point`, selected: fixed text, edited like any other. One undo step. */
export function placeToday(editor: Editor, point: Point, now: number = Date.now()) {
  const id = createShapeId();
  editor.markHistoryStoppingPoint("place today's date");
  editor.run(() => {
    editor.createShape({ id, type: "text", x: point.x, y: point.y, props: { richText: toRichText(todayLabel(now)) } });
    const b = editor.getShapePageBounds(id);
    if (b) editor.updateShape({ id, type: "text", x: point.x - b.w / 2, y: point.y - b.h / 2 });
    editor.select(id);
  });
  editor.setCurrentTool("select");
}

/** After a placing: keys go to the whiteboard (Enter types in what was
    placed, Delete deletes it), not to the toolbar's Stamps button, which
    keeps the keyboard focus after it is clicked (HANDOFF, "Broken"). */
export function focusPage(editor: Editor) {
  editor.focus();
  editor.getContainer().focus({ preventScroll: true });
}

/** Puts a stamp (null: today's date) on the page, its middle at `point`, and the keys back on the whiteboard. */
export function putDown(editor: Editor, stamp: Stamp | null, point: Point) {
  if (stamp) {
    void placeStamp(editor, stamp, point);
    void changeShelf((s) => withUse(s, [stamp.id], Date.now()));
  } else placeToday(editor, point);
  focusPage(editor);
}

/** Where a drag would drop: a page point, or null when the pointer is not
    over the page (on a panel, a toolbar, outside). */
export function dropPoint(editor: Editor, x: number, y: number): Point | null {
  const el = document.elementFromPoint(x, y);
  if (!el || !editor.getContainer().contains(el) || el.closest(".tlui-layout, .gw-picker")) return null;
  return editor.screenToPage({ x, y });
}

/** A press on a tile: a click, or (moved more than 4 px) a drag. Escape drops the drag. */
export function pressTile(e: React.PointerEvent, on: { click: (e: PointerEvent) => void; move: (e: PointerEvent) => void; drop: (e: PointerEvent) => void; end: () => void }) {
  e.preventDefault();
  e.stopPropagation();
  const start = { x: e.clientX, y: e.clientY };
  let moved = false;
  const move = (m: PointerEvent) => {
    moved ||= Math.hypot(m.clientX - start.x, m.clientY - start.y) > 4;
    if (moved) on.move(m);
  };
  const stop = () => {
    window.removeEventListener("pointermove", move, true);
    window.removeEventListener("pointerup", up, true);
    window.removeEventListener("pointercancel", stop, true);
    window.removeEventListener("keydown", key, true);
    on.end();
  };
  const up = (u: PointerEvent) => {
    if (moved) on.drop(u);
    else on.click(u);
    stop();
  };
  const key = (k: KeyboardEvent) => {
    if (k.key !== "Escape") return;
    k.preventDefault();
    k.stopImmediatePropagation();
    stop();
  };
  window.addEventListener("pointermove", move, true);
  window.addEventListener("pointerup", up, true);
  window.addEventListener("pointercancel", stop, true);
  window.addEventListener("keydown", key, true);
}

/** While `open`: a picture pasted with the pointer over the panel, or dropped on it, becomes a stamp. Both are seen
    first (capture, on the window), before tldraw takes them onto the page. */
export function usePicturesInto(editor: Editor, box: RefObject<HTMLElement | null>, open: boolean) {
  useEffect(() => {
    if (!open) return;
    const pictures = (d: DataTransfer | null) => [...(d?.files ?? [])].filter((f) => f.type.startsWith("image/"));
    const paste = (e: ClipboardEvent) => {
      const files = pictures(e.clipboardData).slice(0, 1);
      if (!box.current?.matches(":hover") || !files.length) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      void addPicturesAndAsk(editor, files);
    };
    const on = (e: DragEvent) => !!box.current && e.target instanceof Node && box.current.contains(e.target);
    const over = (e: DragEvent) => {
      if (!on(e)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const drop = (e: DragEvent) => {
      if (!on(e)) return;
      e.preventDefault();
      e.stopPropagation();
      void addPicturesAndAsk(editor, pictures(e.dataTransfer));
    };
    window.addEventListener("paste", paste, true);
    window.addEventListener("dragover", over, true);
    window.addEventListener("drop", drop, true);
    return () => {
      window.removeEventListener("paste", paste, true);
      window.removeEventListener("dragover", over, true);
      window.removeEventListener("drop", drop, true);
    };
  }, [open, editor, box]);
}
