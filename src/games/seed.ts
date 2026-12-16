import { createShapeId, type Editor } from "tldraw";

import { SLATE_TYPE, type SlateShape } from "../slate/SlateShape";
import { markSeeded, readGameBoards } from "./gameBoards";

/** How far in from the view's top-left corner the game's card starts. */
const MARGIN = 40;

/**
 * GT-60: the first time a game board opens, page 1 gets that game's own card: a Slate of that one game (`onlyGame`,
 * drawn by calendarkit's kit as every Slate is), top left. Only once (the list remembers it), and never on a board
 * that already has something on it. Not an undo step: it is how the board starts.
 */
export function seedGameBoard(editor: Editor, game: string): boolean {
  const g = readGameBoards()[game];
  if (!g || g.seeded) return false;
  if (editor.getPages().some((p) => editor.getSortedChildIdsForParent(p.id).length > 0)) {
    markSeeded(game);
    return false;
  }
  const view = editor.getViewportPageBounds();
  editor.run(
    () => {
      editor.createShape<SlateShape>({
        id: createShapeId(),
        type: SLATE_TYPE,
        x: view.x + MARGIN,
        y: view.y + MARGIN,
        props: { date: g.day, onlyGame: game },
        // the widget's first sizing keeps this corner (SlateWidget.tsx)
        meta: { corner: true },
      });
    },
    { history: "ignore" },
  );
  markSeeded(game);
  return true;
}
