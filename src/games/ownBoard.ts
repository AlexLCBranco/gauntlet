import { CURRENT_GAME, gameDocKey } from "./gameBoards";
import { CURRENT_LADDER, ladderDocKey } from "./ladderBoards";

/** This tab shows a game's board (GT-60) or a ladder's (GT-137), not the whiteboard: the key of its own document. Its
    pages have no days and never leave for Saved boards. */
export const OWN_BOARD: string | null = CURRENT_GAME ? gameDocKey(CURRENT_GAME) : CURRENT_LADDER ? ladderDocKey(CURRENT_LADDER) : null;
/** The ladder of this board; null on a game's board, whatever else the address says. */
export const OWN_LADDER: string | null = CURRENT_GAME ? null : CURRENT_LADDER;
