import { createShapeId, type Editor, type TLUiToolItem } from "tldraw";

import { boardGame } from "../games/barGame";
import { pageBox } from "../pages/keepFilled";
import { insideDelta, SHEET } from "../pages/sheet";
import { placed } from "../slate/AddSlate";
import { betsDayFor } from "./AddBets";
import { PLANNED_TYPE, type PlannedShape } from "./PlannedShape";

/** GT-105: the toolbar's "Planned" button (key H), next to Ladder: a click puts the page's day's planned picks on the page. */
export function plannedToolItem(editor: Editor): TLUiToolItem {
  return { id: "planned", label: "tool.planned" as never, icon: <div />, onSelect: () => insertPlanned(editor) };
}

/** One undo step: a Planned widget for the page's day (today when it has none; on a game's board, the game's day) in the
    middle of the view, inside the page, selected. It sizes itself once it is drawn (PlannedWidget.tsx). */
export function insertPlanned(editor: Editor, date = boardGame()?.day ?? betsDayFor(editor)) {
  const { w, h } = editor.getShapeUtil<PlannedShape>(PLANNED_TYPE).getDefaultProps();
  const view = editor.getViewportPageBounds();
  const at = { x: view.midX - w / 2, y: view.midY - h / 2, w, h };
  const d = insideDelta(at, pageBox.get() ?? SHEET);
  const id = createShapeId();
  editor.markHistoryStoppingPoint("add planned");
  editor.createShape<PlannedShape>({ id, type: PLANNED_TYPE, x: at.x + d.x, y: at.y + d.y, props: { date } });
  return placed(editor, id);
}
