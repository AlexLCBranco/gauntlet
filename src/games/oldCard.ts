import type { Editor } from "tldraw";

import { SLATE_TYPE, type SlateShape } from "../slate/SlateShape";
import { setGameScores } from "./gameBoards";

/**
 * GT-72: the game is in the bar on top now (GameBar.tsx). Boards made before have the game's own card on page 1 (a Slate
 * of that one game, `onlyGame`, put there by GT-60): it goes, also when it was locked, and everything else stays as it
 * is. Nothing has to move: the page starts under the bar, so it all comes down with the page, together. Looked for on
 * every open (a board from an older backup has its card again). Not an undo step: Ctrl+Z never brings it back.
 */
export function dropOldGameCard(editor: Editor, game: string): void {
  const first = editor.getPages()[0];
  if (!first) return;
  const cards = [...editor.getPageShapeIds(first.id)].filter((id) => {
    const s = editor.getShape<SlateShape>(id);
    return s?.type === SLATE_TYPE && s.props.onlyGame === game;
  });
  // a score hidden on the card stays hidden in the bar
  const hid = cards.some((id) => {
    const p = editor.getShape<SlateShape>(id)!.props;
    return p.hideScores && !p.shownScores.includes(`nba:${game}`);
  });
  if (hid) setGameScores(game, true);
  if (cards.length) editor.run(() => editor.deleteShapes(cards), { history: "ignore", ignoreShapeLock: true });
}
