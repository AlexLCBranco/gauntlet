import { createShapeId, type Editor, type TLUiToolItem } from "tldraw";

import { pageBox } from "../pages/keepFilled";
import { insideDelta, SHEET } from "../pages/sheet";
import { placed } from "../slate/AddSlate";
import { LINES_TYPE, type LinesShape } from "./LinesShape";

/** GT-88: the toolbar's "Lines" button (key D): a click puts an empty Lines widget on the page. */
export function linesToolItem(editor: Editor): TLUiToolItem {
  return { id: "lines", label: "tool.lines" as never, icon: <div />, onSelect: () => insertLines(editor) };
}

/** One undo step: a Lines widget in the middle of the view, inside the page, selected. It sizes itself once drawn. */
export function insertLines(editor: Editor) {
  const { w, h } = editor.getShapeUtil<LinesShape>(LINES_TYPE).getDefaultProps();
  const view = editor.getViewportPageBounds();
  const at = { x: view.midX - w / 2, y: view.midY - h / 2, w, h };
  const d = insideDelta(at, pageBox.get() ?? SHEET);
  const id = createShapeId();
  editor.markHistoryStoppingPoint("add lines");
  editor.createShape<LinesShape>({ id, type: LINES_TYPE, x: at.x + d.x, y: at.y + d.y });
  return placed(editor, id);
}
