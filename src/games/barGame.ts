import { gameKey } from "../bets/gameNotes";
import { shared } from "../widgets/shared";
import { CURRENT_GAME, readGameBoards } from "./gameBoards";

/** GT-89: this board's game as the bar on top of it knows it (GameBarCard.tsx), once the schedule is there. */
export const barGame = shared<{
  readonly day: string;
  readonly over: boolean;
  /** The teams' short names ("NYK"); "" = not known. */
  readonly away: string;
  readonly home: string;
  /** GT-111: when it starts (ms; 0 = not known), and each team's odds to win (null: none now). */
  readonly tip: number;
  readonly odds: { readonly away: number | null; readonly home: number | null };
  /** GT-113: the final score, once it is over. */
  readonly score: { readonly away: number; readonly home: number } | null;
} | null>(() => null);

/** GT-111: the note of this board's game that the bar shows (read when asked for: it changes with every key typed). */
export const barNote = { now: () => "" };

/** This game board's game, for the widgets on it: "Knicks @ Cavaliers" and its day. Null on the whiteboard, and while the teams are not known. */
export function boardGame(): { game: string; day: string } | null {
  const g = CURRENT_GAME ? readGameBoards()[CURRENT_GAME] : undefined;
  if (!g) return null;
  const game = `${g.away} @ ${g.home}`;
  const day = barGame.get()?.day || g.day;
  return day && gameKey(game) ? { game, day } : null;
}
