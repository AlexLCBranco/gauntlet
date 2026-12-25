import { lazy, Suspense } from "react";
import { atom, createShapeId, useEditor, useValue, type Editor, type TLShapeId, type TLUiToolItem } from "tldraw";

import { pageBox } from "../pages/keepFilled";
import { insideDelta, SHEET } from "../pages/sheet";
import { placed } from "../slate/AddSlate";
import type { Choice } from "./rotations";
import { ROTATIONS_TYPE, type RotationsShape } from "./RotationsShape";

// GT-124: the toolbar's "Rotations" button (key Q), next to Stats: it asks which of the three views, then of whom
// (RotationsPicker.tsx). The same list changes a widget already on the page (`openChange`).

/** Open: for a new widget (`change` null) or for the one it changes. */
const picker = atom<{ readonly change: TLShapeId | null } | null>("rotations picker", null);
const close = () => picker.set(null);

export function rotationsToolItem(): TLUiToolItem {
  return { id: "rotations", label: "tool.rotations" as never, icon: <div />, onSelect: () => picker.set(picker.get() ? null : { change: null }) };
}
export const openChange = (id: TLShapeId) => picker.set({ change: id });

/** One undo step: a Rotations widget in the middle of the view, inside the page, selected. It sizes itself once drawn. */
export function insertRotations(editor: Editor, choice: Choice) {
  const { w, h } = editor.getShapeUtil<RotationsShape>(ROTATIONS_TYPE).getDefaultProps();
  const view = editor.getViewportPageBounds();
  const at = { x: view.midX - w / 2, y: view.midY - h / 2, w, h };
  const d = insideDelta(at, pageBox.get() ?? SHEET);
  const id = createShapeId();
  editor.markHistoryStoppingPoint("add rotations");
  editor.createShape<RotationsShape>({ id, type: ROTATIONS_TYPE, x: at.x + d.x, y: at.y + d.y, props: choice });
  return placed(editor, id);
}

/** One undo step: the widget shows something else, as large as it was. */
export function changeRotations(editor: Editor, id: TLShapeId, choice: Partial<Choice>) {
  if (!editor.getShape(id)) return;
  editor.markHistoryStoppingPoint("change rotations");
  editor.updateShape<RotationsShape>({ id: id as RotationsShape["id"], type: ROTATIONS_TYPE, props: choice });
}

/** The list loads Hoop Rotations' kit: only when first opened. */
const Picker = lazy(() => import("./RotationsPicker"));
export function RotationsPicker() {
  const editor = useEditor();
  const open = useValue(picker);
  if (!open) return null;
  const shape = open.change ? editor.getShape<RotationsShape>(open.change as RotationsShape["id"]) : undefined;
  return (
    <Suspense fallback={null}>
      <Picker
        key={open.change ?? "new"}
        now={shape?.props ?? null}
        close={close}
        pick={(choice) => {
          close();
          if (open.change) changeRotations(editor, open.change, choice);
          else insertRotations(editor, choice);
        }}
      />
    </Suspense>
  );
}
