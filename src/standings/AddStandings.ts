import { createShapeId, type Editor, type TLShapePartial } from "tldraw";

import { arrivalRoom, arriveDeltaNow, shrinkToFit } from "../pages/arrive";
import { placed } from "../slate/AddSlate";
import { STANDINGS_TYPE, type StandingsShape } from "./StandingsShape";

/** The size a new Standings widget has here: its own, or smaller when the window has no room for that. */
export function newStandingsSize(editor: Editor): { w: number; h: number } {
  const { w, h } = editor.getShapeUtil<StandingsShape>(STANDINGS_TYPE).getDefaultProps();
  const s = shrinkToFit({ w, h }, arrivalRoom(editor));
  return { w: w * s, h: h * s };
}

/** One undo step: a Standings widget with its top left corner at `corner`, else in the middle of the view; inside the window, selected. */
export function insertStandings(editor: Editor, corner?: { x: number; y: number }) {
  const size = newStandingsSize(editor);
  const view = editor.getViewportPageBounds();
  const at = corner ?? { x: view.midX - size.w / 2, y: view.midY - size.h / 2 };
  const d = arriveDeltaNow(editor, { x: at.x, y: at.y, ...size });
  const id = createShapeId();
  editor.markHistoryStoppingPoint("add standings");
  editor.createShape({ id, type: STANDINGS_TYPE, x: at.x + d.x, y: at.y + d.y, props: size } as TLShapePartial<StandingsShape>);
  return placed(editor, id);
}
