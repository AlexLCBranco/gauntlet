import { createShapeId, type Editor, type TLUiToolItem } from "tldraw";

import { betsDayFor } from "../bets/AddBets";
import { pageBox } from "../pages/keepFilled";
import { insideDelta, SHEET } from "../pages/sheet";
import { placed } from "../slate/AddSlate";
import { INJURIES_TYPE, type InjuriesShape } from "./InjuriesShape";

/** GT-80: the toolbar's "Injuries" button (key U): a click puts an Injuries widget for the page's day on the page. */
export function injuriesToolItem(editor: Editor): TLUiToolItem {
  return { id: "injuries", label: "tool.injuries" as never, icon: <div />, onSelect: () => insertInjuries(editor) };
}

/** One undo step: an Injuries widget in the middle of the view, inside the page, selected. It sizes itself once drawn. */
export function insertInjuries(editor: Editor, date = betsDayFor(editor)) {
  const { w, h } = editor.getShapeUtil<InjuriesShape>(INJURIES_TYPE).getDefaultProps();
  const view = editor.getViewportPageBounds();
  const at = { x: view.midX - w / 2, y: view.midY - h / 2, w, h };
  const d = insideDelta(at, pageBox.get() ?? SHEET);
  const id = createShapeId();
  editor.markHistoryStoppingPoint("add injuries");
  editor.createShape<InjuriesShape>({ id, type: INJURIES_TYPE, x: at.x + d.x, y: at.y + d.y, props: { date } });
  return placed(editor, id);
}
