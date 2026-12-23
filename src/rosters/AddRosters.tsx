import { lazy, Suspense } from "react";
import { atom, createShapeId, useValue, type Editor, type TLUiToolItem } from "tldraw";

import { CURRENT_GAME, readGameBoards } from "../games/gameBoards";
import { pageBox } from "../pages/keepFilled";
import { insideDelta, SHEET } from "../pages/sheet";
import { placed } from "../slate/AddSlate";
import { ROSTERS_TYPE, type RostersShape } from "./RostersShape";

// GT-81: the toolbar's "Rosters" button (key O), next to Injuries. On a game's own board a click puts that game's
// rosters on the page; on the main whiteboard it asks which game of the page's day (../widgets/GamePicker.tsx).

export const rostersPickerOpen = atom("rosters picker open", false);

export function rostersToolItem(editor: Editor): TLUiToolItem {
  return {
    id: "rosters",
    label: "tool.rosters" as never,
    icon: <div />,
    onSelect: () => {
      if (CURRENT_GAME) insertRosters(editor, { game: CURRENT_GAME, day: readGameBoards()[CURRENT_GAME]?.day ?? "" });
      else rostersPickerOpen.set(!rostersPickerOpen.get());
    },
  };
}

/** One undo step: a game's Rosters widget in the middle of the view, inside the page, selected. It sizes itself once drawn. */
export function insertRosters(editor: Editor, game: Pick<RostersShape["props"], "game" | "day"> & Partial<RostersShape["props"]>) {
  const { w, h } = editor.getShapeUtil<RostersShape>(ROSTERS_TYPE).getDefaultProps();
  const view = editor.getViewportPageBounds();
  const at = { x: view.midX - w / 2, y: view.midY - h / 2, w, h };
  const d = insideDelta(at, pageBox.get() ?? SHEET);
  const id = createShapeId();
  editor.markHistoryStoppingPoint("add rosters");
  editor.createShape<RostersShape>({ id, type: ROSTERS_TYPE, x: at.x + d.x, y: at.y + d.y, props: game });
  return placed(editor, id);
}

/** The list reads the schedule with calendarkit's code: loaded when first opened. */
const GamePicker = lazy(() => import("../widgets/GamePicker"));
const closePicker = () => rostersPickerOpen.set(false);
export function RostersPicker() {
  return useValue(rostersPickerOpen) ? (
    <Suspense fallback={null}>
      <GamePicker tool="rosters" hint="Click a game to put both rosters on the page." close={closePicker} insert={insertRosters} />
    </Suspense>
  ) : null;
}
