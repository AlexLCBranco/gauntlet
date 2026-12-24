import { createShapeId, type Editor, type TLUiToolItem } from "tldraw";

import { boardGame } from "../games/barGame";
import { readGameBoards } from "../games/gameBoards";
import { pageBox } from "../pages/keepFilled";
import { insideDelta, SHEET } from "../pages/sheet";
import { placed } from "../slate/AddSlate";
import { ANGLE_TYPE, type AngleShape } from "./AngleShape";

/** GT-111: the toolbar's "Angle" button on a game's board (no key: mouse only), next to Play check. */
export function angleToolItem(editor: Editor, game: string): TLUiToolItem {
  return { id: "angle", label: "tool.angle" as never, icon: <div />, onSelect: () => insertAngle(editor, game) };
}

/** One undo step: an empty Angle card for the board's game in the middle of the view, inside the page, selected. */
export function insertAngle(editor: Editor, game: string) {
  const g = readGameBoards()[game];
  const { w, h } = editor.getShapeUtil<AngleShape>(ANGLE_TYPE).getDefaultProps();
  const view = editor.getViewportPageBounds();
  const at = { x: view.midX - w / 2, y: view.midY - h / 2, w, h };
  const d = insideDelta(at, pageBox.get() ?? SHEET);
  const id = createShapeId();
  editor.markHistoryStoppingPoint("add angle");
  editor.createShape<AngleShape>({ id, type: ANGLE_TYPE, x: at.x + d.x, y: at.y + d.y, props: { game, name: g ? `${g.away} @ ${g.home}` : "", day: boardGame()?.day ?? g?.day ?? "" } });
  return placed(editor, id);
}
