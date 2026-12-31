// Pure, no DOM, no tldraw; tested in fill.test.ts. GT-154: the lists LinkKit's bracket is filled in from, out of CalendarKit's
// own playoff picture and Cup bracket, and who plays at home where LinkKit's own mark can't tell.

import type { LiveBracket, LiveMatch } from "calendarkit/src/data/cupLive";
import { FIRST_ROUND, playoffPicture, type PlayoffSide } from "calendarkit/src/data/playoffPicture";
import type { Standings } from "calendarkit/src/data/standings";
import { TEAM_BY_ID, type Conference } from "calendarkit/src/data/teams";

import type { FilledBracket, FilledMatch, FilledSlot, FilledTeam } from "../maps/linkkit";
import { shortDayNoYear } from "../pages/pageDay";

export type BracketKind = "nba-playoffs" | "nba-cup" | "football-cup";
/** What is chosen in the picker; a football cup by FootyKit's name for it ("eng.league_cup"). */
export type BracketChoice = { readonly kind: "nba-playoffs" | "nba-cup" } | { readonly kind: "football-cup"; readonly comp: string };

/** A team's place in its conference and its share of games won, by its name in the bracket. */
export type Places = Readonly<Record<string, { readonly place: number; readonly pct: number }>>;

/** What a bracket widget keeps of how it was filled in (its shape's meta `bracket`): "Reset to the seeds" uses it. */
export interface BracketMark {
  readonly kind: BracketKind;
  /** The day it was filled in for (YYYY-MM-DD). */
  readonly day: string;
  /** On a board with a day: the standings before that day's games. */
  readonly before: boolean;
  readonly filled: FilledBracket;
  /** The playoffs only. */
  readonly places?: Places;
}

export const BRACKET_NAMES: Record<BracketKind, string> = { "nba-playoffs": "NBA playoffs", "nba-cup": "NBA Cup", "football-cup": "Football cup" };
const CONFS = ["West", "East"] as const;
const nameOf = (id: number) => TEAM_BY_ID.get(id)?.name ?? "";
const won = (match: string): FilledSlot => ({ winnerOf: match });

const PLAYOFF_ROUNDS = ["Play-in", "Last spot", "First round", "Second round", "West and East finals", "NBA Finals"] as const;

/** The playoffs if the season ended with this table: seeds 1 to 6 wait in the first round, 7 to 10 start in the play-in. */
export function playoffsList(standings: Pick<Standings, Conference>): { filled: FilledBracket; places: Places } {
  const { matches, seeds } = playoffPicture(standings);
  const teams: FilledTeam[] = [];
  const places: Record<string, { place: number; pct: number }> = {};
  const team = (s: PlayoffSide): FilledSlot => {
    const key = String(s.teamId);
    teams.push({ key, name: nameOf(s.teamId), seed: s.seed });
    places[nameOf(s.teamId)] = { place: s.seed, pct: s.pct };
    return { team: key };
  };
  const rounds: FilledMatch[][] = PLAYOFF_ROUNDS.map(() => []);
  for (const c of CONFS) {
    const add = (round: number, key: string, slots: FilledMatch["slots"], hover: string, home = true) =>
      rounds[round]!.push({ key: `${key}-${c}`, slots, hover: `${c}: ${hover}`, ...(home ? { home: "better-seed" as const } : {}) });
    const start = (key: `PI-${Conference}-78` | `PI-${Conference}-910`): FilledMatch["slots"] => [team(matches[key].a!), team(matches[key].b!)];
    add(0, "78", start(`PI-${c}-78`), "7th against 8th. The winner is in the playoffs. The loser gets one more game.");
    add(0, "910", start(`PI-${c}-910`), "9th against 10th. The loser is out.");
    add(1, "last", [{ loserOf: `78-${c}` }, won(`910-${c}`)], "The winner gets the last spot in the playoffs. The loser is out.");
    const seed = (n: number): FilledSlot => (n === 7 ? won(`78-${c}`) : n === 8 ? won(`last-${c}`) : team(seeds[c][n - 1]!));
    for (const [i, [hi, lo]] of FIRST_ROUND.entries()) add(2, `r1-${i + 1}`, [seed(hi), seed(lo)], `number ${hi} against number ${lo}`);
    add(3, "r2-1", [won(`r1-1-${c}`), won(`r1-2-${c}`)], "second round");
    add(3, "r2-2", [won(`r1-3-${c}`), won(`r1-4-${c}`)], "second round");
    // who is at home here can hang on the play-in: homeRow
    add(4, "cf", [won(`r2-1-${c}`), won(`r2-2-${c}`)], "the winner goes to the NBA Finals", false);
  }
  rounds[5]!.push({ key: "final", slots: [won("cf-West"), won("cf-East")], hover: "The team that won more of its games plays at home" });
  return { filled: { name: BRACKET_NAMES["nba-playoffs"], teams, rounds: rounds.map((m, i) => ({ name: PLAYOFF_ROUNDS[i], matches: m })) }, places };
}

/** This season's Cup from its last eight on, the games already played filled in. */
export function cupList(cup: Pick<LiveBracket, "matches">): FilledBracket {
  const m = cup.matches;
  const teams: FilledTeam[] = [];
  const teamIn = (x: LiveMatch, side: "a" | "b"): FilledSlot => {
    const s = x[side];
    const key = s ? String(s.teamId) : `${x.key}-${side}`;
    teams.push({ key, name: s ? nameOf(s.teamId) : "", ...(s?.seed ? { seed: s.seed.seed } : {}) });
    return { team: key };
  };
  const match = (x: LiveMatch, slots: FilledMatch["slots"]): FilledMatch => {
    const [a, b] = [x.a, x.b];
    // marked by LinkKit from the seeds: left out where the schedule has it the other way round
    const better = a?.seed && b?.seed && a.seed.seed !== b.seed.seed ? (a.seed.seed < b.seed.seed ? a : b).teamId : undefined;
    const home = x.round !== "F" && (x.host === undefined || x.host === better);
    const loser = a && b && x.winner !== undefined ? (x.winner === a.teamId ? b : a).teamId : undefined;
    const score = x.score && [...x.score].sort((p, q) => q - p).join("-");
    const hover = loser !== undefined && score ? `${nameOf(x.winner!)} beat ${nameOf(loser)} ${score}` : x.round === "F" ? "Nobody plays at home in the Cup final" : undefined;
    return { key: x.key, slots, ...(x.winner === undefined ? {} : { winner: String(x.winner) }), ...(hover ? { hover } : {}), ...(home ? { home: "better-seed" as const } : {}) };
  };
  const rounds = [
    { name: "Last eight", matches: CONFS.flatMap((c) => ([1, 2] as const).map((n) => { const x = m[`QF-${c}-${n}`]; return match(x, [teamIn(x, "a"), teamIn(x, "b")]); })) },
    { name: "Semifinals", matches: CONFS.map((c) => match(m[`SF-${c}`], [won(`QF-${c}-1`), won(`QF-${c}-2`)])) },
    { name: "Cup final", matches: [match(m.F, [won("SF-West"), won("SF-East")])] },
  ];
  return { name: BRACKET_NAMES["nba-cup"], teams, rounds };
}

/**
 * Who plays at home in the playoffs' last two rounds, as CalendarKit has it: `0` the top row, `1` the bottom one, `null`
 * nobody marked. LinkKit's own mark goes by one number per team, and here that is not enough: a play-in team takes the
 * seed it won (the 7th seed always comes from the bottom row), and in the Finals the share of games won counts.
 */
export function homeRow(places: Places, round: "conference finals" | "finals", top: string, bottom: string): 0 | 1 | null {
  const [a, b] = [places[top], places[bottom]];
  if (!a || !b) return null;
  if (round === "finals") return a.pct === b.pct ? null : a.pct > b.pct ? 0 : 1;
  if (a.place > 6 && b.place > 6) return 1;
  return a.place < b.place ? 0 : 1;
}

/** Where the teams came from, in the widget's menu. */
export function seededWords({ kind, day, before, filled }: Pick<BracketMark, "kind" | "day" | "before" | "filled">): string {
  const d = shortDayNoYear(day);
  if (kind === "football-cup") return `${filled.name} as it was on ${d}`;
  return kind === "nba-cup" ? `The Cup as it was on ${d}` : before ? `Standings before the games of ${d}` : `Standings of ${d}`;
}

/** The mark on a shape, or null: an ordinary map. */
export function bracketMark(meta: unknown): BracketMark | null {
  const b = (meta as { bracket?: Partial<BracketMark> } | null | undefined)?.bracket;
  return b && typeof b === "object" && b.kind !== undefined && b.kind in BRACKET_NAMES && typeof b.day === "string" && Array.isArray(b.filled?.rounds) ? (b as BracketMark) : null;
}
