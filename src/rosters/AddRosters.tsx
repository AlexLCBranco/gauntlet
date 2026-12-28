import { lazy, Suspense } from "react";
import { atom, useValue, type Editor, type TLUiToolItem } from "tldraw";

import { CURRENT_GAME, readGameBoards } from "../games/gameBoards";
import { placed } from "../slate/AddSlate";
import { newRosters, showRosters } from "./arrive";
import type { RostersShape } from "./RostersShape";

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

/** One undo step: a game's Rosters widget at the page's top left, or the first free place (GT-143: arrive.ts). Not picked: the
    style panel stands right there and would cover it. */
export function insertRosters(editor: Editor, game: Pick<RostersShape["props"], "game" | "day"> & Partial<RostersShape["props"]>) {
  editor.markHistoryStoppingPoint("add rosters");
  const id = newRosters(editor, editor.getCurrentPageId(), game);
  showRosters(editor, id);
  placed(editor, id);
  editor.selectNone();
  return id;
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
