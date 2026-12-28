import type { Editor } from "tldraw";

import { newRosters } from "../rosters/arrive";
import { ROSTERS_TYPE, type RostersShape } from "../rosters/RostersShape";
import { matchIdOf, readGameBoards, setRostersPut } from "./gameBoards";

/**
 * GT-132: a game board has its game's rosters on page 1 by itself: a new one at once, one from before the next time it is
 * open `beforeStart`. Once for each board (the list of game boards remembers it), so one that was deleted stays away.
 * Not an undo step: Ctrl+Z never takes it off.
 */
export function putFirstRosters(editor: Editor, game: string, beforeStart: boolean): void {
  const board = readGameBoards()[game];
  const page = editor.getPages()[0];
  // GT-145: the Rosters are the NBA's
  if (matchIdOf(game) || !board || !page || board.rosters === "put" || editor.getIsReadonly()) return;
  const things = [...editor.getPageShapeIds(page.id)].map((id) => editor.getShape(id)!);
  const there = things.some((s) => s.type === ROSTERS_TYPE && (s as RostersShape).props.game === game);
  if (!there) {
    if (board.rosters !== "new" && !beforeStart) return;
    editor.run(() => newRosters(editor, page.id, { game, day: board.day }), { history: "ignore" });
  }
  setRostersPut(game);
}
