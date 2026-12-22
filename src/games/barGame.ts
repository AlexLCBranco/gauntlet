import { gameKey } from "../bets/gameNotes";
import { shared } from "../widgets/shared";
import { CURRENT_GAME, readGameBoards } from "./gameBoards";

/** GT-89: this board's game as the bar on top of it knows it (GameBarCard.tsx), once the schedule is there. */
export const barGame = shared<{ readonly day: string; readonly over: boolean; /** The teams' short names ("NYK"); "" = not known. */ readonly away: string; readonly home: string } | null>(() => null);

/** This game board's game, for the widgets on it: "Knicks @ Cavaliers" and its day. Null on the whiteboard, and while the teams are not known. */
export function boardGame(): { game: string; day: string } | null {
  const g = CURRENT_GAME ? readGameBoards()[CURRENT_GAME] : undefined;
  if (!g) return null;
  const game = `${g.away} @ ${g.home}`;
  const day = barGame.get()?.day || g.day;
  return day && gameKey(game) ? { game, day } : null;
}
