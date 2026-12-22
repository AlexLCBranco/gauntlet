import { seasonOf, type PlayedGame } from "../rosters/rosters";
import type { ListedGame } from "./gameBoards";

// Pure, no DOM, no fetch; tested in pastGames.test.ts. GT-87: "Past boards" in a game board's bar: the earlier boards
// with the same teams, in three groups, newest first.

/** The game whose board is open: its id, day, and its teams' names (as the list of game boards has them) and short names. */
export interface ThisGame {
  readonly id: string;
  readonly day: string;
  readonly away: string;
  readonly home: string;
  readonly awayTri: string;
  readonly homeTri: string;
}
/** An earlier game of the two teams; `board`: null when it has none. */
export interface Earlier {
  readonly id: string;
  readonly day: string;
  readonly board: ListedGame | null;
}
export interface PastBoards {
  /** The two teams' earlier games this season. */
  readonly between: readonly Earlier[];
  /** The other earlier game boards with the away team, and with the home team. */
  readonly away: readonly ListedGame[];
  readonly home: readonly ListedGame[];
}
/** At most this many lines a group. */
export const PAST_LINES = 10;

const newest = (a: { day: string }, b: { day: string }) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0);

/** `played`: one of the two teams' games this season (none while Hoop Rotations has not answered: then only games with a board). */
export function pastBoards(game: ThisGame, boards: readonly ListedGame[], played: readonly PlayedGame[]): PastBoards {
  const earlier = boards.filter((b) => b.id !== game.id && !!b.day && b.day < game.day);
  const has = (b: ListedGame, team: string) => b.away === team || b.home === team;
  const season = seasonOf(game.id);
  const teams = [game.awayTri, game.homeTri];
  const games: Earlier[] = played
    .filter(([id, day, a, h]) => id !== game.id && day < game.day && teams.includes(a) && teams.includes(h))
    .map(([id, day]) => ({ id, day, board: earlier.find((b) => b.id === id) ?? null }));
  // a board of theirs whose game Hoop Rotations does not have (yet)
  for (const b of earlier) if (has(b, game.away) && has(b, game.home) && seasonOf(b.id) === season && !games.some((g) => g.id === b.id)) games.push({ id: b.id, day: b.day, board: b });
  const others = earlier.filter((b) => !games.some((g) => g.id === b.id)).sort(newest);
  const withTeam = (team: string) => others.filter((b) => has(b, team)).slice(0, PAST_LINES);
  return { between: games.sort(newest).slice(0, PAST_LINES), away: withTeam(game.away), home: withTeam(game.home) };
}
