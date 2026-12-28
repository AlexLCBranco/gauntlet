import { gameKey } from "../bets/gameNotes";
import { shared } from "../widgets/shared";
import { CURRENT_GAME, readGameBoards, teamsText } from "./gameBoards";

/** GT-89: this board's game as the bar on top of it knows it (GameBarCard.tsx; a football match: MatchBarCard.tsx), once the schedule is there. */
export const barGame = shared<{
  readonly day: string;
  readonly over: boolean;
  /** The teams' short names ("NYK"); "" = not known, or a football match's. */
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

/** This game board's game, for the widgets on it: "Knicks @ Cavaliers" (GT-145: "Arsenal x Chelsea") and its day. Null on the whiteboard, and while the teams are not known. */
export function boardGame(): { game: string; day: string } | null {
  const g = CURRENT_GAME ? readGameBoards()[CURRENT_GAME] : undefined;
  if (!g) return null;
  const game = teamsText(g);
  const day = barGame.get()?.day || g.day;
  return day && (g.football ? g.home && g.away : gameKey(game)) ? { game, day } : null;
}

/** GT-145: every way the teams of a football match ("Arsenal x Chelsea") are written: as its board knows them, else only as
    they stand there. Undefined: not a football match. */
export function matchNames(game: string): readonly string[] | undefined {
  if (gameKey(game) || !game.includes(" x ")) return undefined;
  return [...game.split(" x "), ...Object.values(readGameBoards()).flatMap((g) => (g.football && teamsText(g) === game ? (g.names ?? []) : []))];
}
