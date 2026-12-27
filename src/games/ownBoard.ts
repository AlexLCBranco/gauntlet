import type { Editor } from "tldraw";

import { CURRENT_GAME, gameDocKey } from "./gameBoards";
import { CURRENT_LADDER, ladderDocKey } from "./ladderBoards";

/** This tab shows a game's board (GT-60) or a ladder's (GT-137), not the whiteboard: the key of its own document. Its
    pages have no days and never leave for Saved boards. */
export const OWN_BOARD: string | null = CURRENT_GAME ? gameDocKey(CURRENT_GAME) : CURRENT_LADDER ? ladderDocKey(CURRENT_LADDER) : null;
/** GT-138: a change of the app's own (a widget's size, a rung's page) on a ladder's board that is only looked at. */
export function evenLooking(editor: Editor, fn: () => void): void {
  if (!OWN_LADDER || !editor.getIsReadonly()) return fn();
  editor.run(() => {
    editor.updateInstanceState({ isReadonly: false });
    try {
      fn();
    } finally {
      editor.updateInstanceState({ isReadonly: true });
    }
  });
}

/** The ladder of this board; null on a game's board, whatever else the address says. */
export const OWN_LADDER: string | null = CURRENT_GAME ? null : CURRENT_LADDER;
