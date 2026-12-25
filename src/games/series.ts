import { finalScore, type CalendarData } from "calendarkit/src/data/model";
import { leagueSeries, seriesStatus } from "calendarkit/src/data/series";

import type { Roster } from "../rosters/rosters";

// GT-95: the season series as a game board's bar says it, by calendarkit's own rules (which games count, who leads).
// Pure; tested in series.test.ts.

type Game = CalendarData["games"][number];

export interface SeriesSquare {
  readonly id: string;
  /** The winner's short name ("NYK"); "" = not over yet, or its score is hidden. */
  readonly winner: string;
  /** This board's own game. */
  readonly here: boolean;
}
export interface BarSeries {
  /** "Game 3 of 4 · GSW leads 2–0". */
  readonly words: string;
  readonly squares: readonly SeriesSquare[];
  /** The games before this one that are over (ids). */
  readonly before: readonly string[];
}

const ROTATIONS_GAME = "https://rotationkit.vercel.app/?game=";
/** Where a game of the box opens: Hoop Rotations once it is over; before that it has no page there (undefined). */
export const rotationsGame = (g: Game) => (g.status === "final" ? ROTATIONS_GAME + g.gameId : undefined);
export const isRotationsGame = (url: string) => url.startsWith(ROTATIONS_GAME);

/** The series `g` is in (null: none, as in the play-offs). `g` as the bar knows it: over before the schedule says so. */
export function barSeries(data: CalendarData, g: Game, hideScore: boolean): BarSeries | null {
  const s = leagueSeries(data).get(g.gameId);
  if (!s) return null;
  // a hidden score is a game not played yet: neither its square nor "who leads" gives it away
  const own: Game = hideScore ? { ...g, status: "scheduled" } : g;
  const games = s.series.games.map((x) => (x.gameId === g.gameId ? own : x));
  const tri = (id: number) => [g.awayTeam, g.homeTeam].find((t) => t.teamId === id)?.teamTricode ?? "?";
  const winner = (x: Game) => {
    const r = finalScore(x, x.awayTeam.teamId);
    return r ? tri((r.win ? x.awayTeam : x.homeTeam).teamId) : "";
  };
  return {
    words: s.n === 1 ? "First game between them this season." : `Game ${s.n} of ${games.length} · ${seriesStatus({ ...s.series, games }, tri)}`,
    squares: games.map((x) => ({ id: x.gameId, winner: winner(x), here: x.gameId === g.gameId })),
    before: games.slice(0, s.n - 1).filter(winner).map((x) => x.gameId),
  };
}

/** "Brunson played all 3": how many of the earlier games he was in; "" when his team's file does not say it of each one. */
export function playedWords(p: { id: number; name: string }, before: readonly string[], roster: Roster | null | undefined): string {
  const on = roster?.players.find((x) => x.id === p.id)?.on;
  const at = before.map((id) => on?.[roster?.games?.findIndex((g) => g[0] === id) ?? -1]);
  if (!at.length || at.some((x) => x === undefined)) return "";
  const [n, all] = [at.filter((x) => x === "1").length, at.length];
  if (all === 1) return `${p.name} ${n ? "played in" : "missed"} the earlier game`;
  if (n === all) return `${p.name} played ${all === 2 ? "both" : `all ${all}`}`;
  return `${p.name} played ${n ? `${n} of ${all}` : `none of the ${all}`}`;
}
