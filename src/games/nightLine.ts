import { SLATE_TIME_ZONE } from "../slate/today";

// Pure, no DOM; tested in nightLine.test.ts. GT-108: a game's line in the list the "Slate" button opens on a game board.

type Team = { readonly teamTricode: string; readonly score?: unknown };
/** A game of calendarkit's schedule, as much of it as the line needs. */
export interface NightGame {
  readonly status: string;
  readonly startTimeUtc: string | null;
  readonly awayTeam: Team;
  readonly homeTeam: Team;
}
type LiveScores = { readonly inPlay?: Readonly<Record<string, { readonly away: number; readonly home: number }>> } | undefined;

/** "21:30", the owner's time; a game with no start time yet says so. */
export const startWords = (g: Pick<NightGame, "startTimeUtc">) =>
  g.startTimeUtc ? new Intl.DateTimeFormat("en-GB", { timeZone: SLATE_TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(Date.parse(g.startTimeUtc)) : "No time yet";

/** The game's score, or null: not started, not known, or `hidden`. `over`: false while it is being played. */
export function scoreOf(g: NightGame, day: LiveScores, hidden: boolean): { away: number; home: number; over: boolean } | null {
  if (hidden) return null;
  if (g.status === "final") {
    const [away, home] = [Number(g.awayTeam.score), Number(g.homeTeam.score)];
    return away > 0 && home > 0 ? { away, home, over: true } : null;
  }
  const now = day?.inPlay?.[`${g.awayTeam.teamTricode}@${g.homeTeam.teamTricode}`];
  return now ? { away: now.away, home: now.home, over: false } : null;
}
