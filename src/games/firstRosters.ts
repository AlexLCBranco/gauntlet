import { createShapeId, type Editor } from "tldraw";

import { freeSpot } from "../pages/freeSpot";
import { ROSTERS_TYPE, type RostersShape } from "../rosters/RostersShape";
import { readGameBoards, setRostersPut } from "./gameBoards";
import { PAGE_START } from "./halftime";

/** The room both teams' short lists take (17 players and more): its real size is known only once it is drawn. */
const ROOM = { w: 400, h: 560 };

/**
 * GT-132: a game board has its game's rosters on page 1 by itself: a new one at once, one from before the next time it is
 * open `beforeStart`. Once for each board (the list of game boards remembers it), so one that was deleted stays away.
 * Not an undo step: Ctrl+Z never takes it off.
 */
export function putFirstRosters(editor: Editor, game: string, beforeStart: boolean): void {
  const board = readGameBoards()[game];
  const page = editor.getPages()[0];
  if (!board || !page || board.rosters === "put" || editor.getIsReadonly()) return;
  const things = [...editor.getPageShapeIds(page.id)].map((id) => editor.getShape(id)!);
  const there = things.some((s) => s.type === ROSTERS_TYPE && (s as RostersShape).props.game === game);
  if (!there) {
    if (board.rosters !== "new" && !beforeStart) return;
    const taken = things.flatMap((s) => (s.parentId === page.id ? (editor.getShapePageBounds(s.id) ?? []) : []));
    const v = editor.getViewportScreenBounds();
    const all = { x: 0, y: 0, w: Math.max(v.w, ...taken.map((b) => b.maxX)), h: Math.max(v.h, ...taken.map((b) => b.maxY)) };
    const at = freeSpot(ROOM, PAGE_START, taken, all);
    // `corner`: it grows from its top left corner once drawn (../bets/fitWidget.ts)
    editor.run(() => editor.createShape<RostersShape>({ id: createShapeId(), type: ROSTERS_TYPE, parentId: page.id, ...at, props: { game, day: board.day }, meta: { corner: true } }), { history: "ignore" });
  }
  setRostersPut(game);
}
