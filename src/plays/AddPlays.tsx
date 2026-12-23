import { lazy, Suspense } from "react";
import { atom, createShapeId, useValue, type Editor, type TLUiToolItem } from "tldraw";

import { CURRENT_GAME, readGameBoards } from "../games/gameBoards";
import { pageBox } from "../pages/keepFilled";
import { insideDelta, SHEET } from "../pages/sheet";
import { placed } from "../slate/AddSlate";
import { PLAYS_TYPE, type PlaysShape } from "./PlaysShape";

// GT-92: the toolbar's "Play check" button (key F), next to Lines. On a game's own board a click puts it on the page for
// that game; on the main whiteboard it asks which game of the page's day (../widgets/GamePicker.tsx).

const pickerOpen = atom("play check picker open", false);
const closePicker = () => pickerOpen.set(false);

export function playsToolItem(editor: Editor): TLUiToolItem {
  return {
    id: "plays",
    label: "tool.plays" as never,
    icon: <div />,
    onSelect: () => {
      if (CURRENT_GAME) insertPlays(editor, { game: CURRENT_GAME, day: readGameBoards()[CURRENT_GAME]?.day ?? "" });
      else pickerOpen.set(!pickerOpen.get());
    },
  };
}

/** One undo step: a game's Play check in the middle of the view, inside the page, selected. It sizes itself once drawn. */
export function insertPlays(editor: Editor, game: Pick<PlaysShape["props"], "game" | "day"> & Partial<PlaysShape["props"]>) {
  const { w, h } = editor.getShapeUtil<PlaysShape>(PLAYS_TYPE).getDefaultProps();
  const view = editor.getViewportPageBounds();
  const at = { x: view.midX - w / 2, y: view.midY - h / 2, w, h };
  const d = insideDelta(at, pageBox.get() ?? SHEET);
  const id = createShapeId();
  editor.markHistoryStoppingPoint("add play check");
  editor.createShape<PlaysShape>({ id, type: PLAYS_TYPE, x: at.x + d.x, y: at.y + d.y, props: game });
  return placed(editor, id);
}

/** The list reads the schedule with calendarkit's code: loaded when first opened. */
const GamePicker = lazy(() => import("../widgets/GamePicker"));
export function PlaysPicker() {
  return useValue(pickerOpen) ? (
    <Suspense fallback={null}>
      <GamePicker tool="plays" hint="Click a game to check a player's plays in it." close={closePicker} insert={insertPlays} />
    </Suspense>
  ) : null;
}
