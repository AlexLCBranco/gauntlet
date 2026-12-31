import type { Editor } from "tldraw";

import { boardGame } from "../games/barGame";
import { OWN_BOARD } from "../games/ownBoard";
import { placeMap } from "../maps/AddMap";
import { createFilledWhiteboardBracket } from "../maps/linkkit";
import { mapListChanged } from "../maps/mapList";
import { realDayOf } from "../pages/pageDay";
import { daysOfPages } from "../pages/pageDayLive";
import { keepMade } from "../widgets/copies";
import type { BracketChoice } from "./fill";

/** The day of the board on screen; null: a free board. */
const boardDay = (editor: Editor): string | null => (OWN_BOARD ? boardGame()?.day || null : realDayOf(daysOfPages(editor), editor.getCurrentPageId()));

/**
 * GT-154: a new LinkKit bracket filled with the NBA playoffs, the NBA Cup or a football cup (GT-155), on the current page: one undo step.
 * `still`: whether it is still wanted once the teams are known. Why not, for the picker, or null when done.
 */
export async function insertBracket(editor: Editor, choice: BracketChoice, corner: { x: number; y: number } | undefined, still: () => boolean): Promise<string | null> {
  let mark;
  try {
    const { seedBracket } = await import("./seed");
    mark = await seedBracket(choice, boardDay(editor));
  } catch (error) {
    console.warn("Gauntlet: the bracket's teams didn't load", error);
    return "The teams did not load. Try again.";
  }
  if (!still()) return null;
  const made = createFilledWhiteboardBracket(mark.filled);
  if ("refused" in made) {
    console.warn("Gauntlet: the bracket was refused", made.refused);
    return "The bracket could not be made. This browser's storage may be full.";
  }
  mapListChanged();
  // plain JSON: tldraw keeps nothing else in a meta
  placeMap(editor, made.id, "add bracket", { bracket: JSON.parse(JSON.stringify(mark)) }, corner);
  keepMade(made.id);
  // ready to play: the style panel of a selected widget lies over the first game of a bracket as wide as the window
  editor.selectNone();
  return null;
}
