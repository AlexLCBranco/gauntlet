import { STATUS, type Injury, type Status } from "../injuries/injuries";
import { foldName } from "../injuries/names";
import { teamAbbr, teamOf } from "../stats/espn";

// Pure, no tldraw, no fetch; tested in rosters.test.ts. GT-81: what the Rosters widget shows, from the site's short copy
// of Hoop Rotations' team file (api/_lib/roster.js), ESPN's injury list (GT-80) and the owner's own marks.

export interface Player {
  /** The NBA's player id. */
  readonly id: number;
  /** "Brunson"; "F. Wagner" when two team-mates share the family name. */
  readonly name: string;
  readonly full: string;
  /** Games played for this team this season, and minutes in one. */
  readonly gp: number;
  readonly min: number;
  /** GT-95: a "1" for each of the roster's `games` he played in, else "0". Missing in an answer kept from before. */
  readonly on?: string;
}
export interface Roster {
  readonly api: 1;
  readonly season: string;
  /** The NBA's short name ("NYK"). */
  readonly team: string;
  readonly stamp: string;
  /** Most minutes a game first. */
  readonly players: readonly Player[];
  /** GT-87: the team's games played this season, oldest first. Missing in an answer kept from before. */
  readonly games?: readonly PlayedGame[];
}
/** A game played: its id, its day, and the NBA's short names of the away and the home team. */
export type PlayedGame = readonly [id: string, day: string, away: string, home: string];
const isPlayed = (v: unknown): v is PlayedGame => Array.isArray(v) && v.length === 4 && v.every((x) => typeof x === "string");

const isPlayer = (v: unknown): v is Player => {
  const p = v as Record<string, unknown> | null;
  return !!p && ["id", "gp", "min"].every((k) => typeof p[k] === "number") && typeof p.name === "string" && typeof p.full === "string" && (p.on === undefined || typeof p.on === "string");
};
/** "2026-27/NYK": what a roster is asked for by. */
export const rosterKey = (season: string, team: string) => `${season}/${team}`;
export const isRosterKey = (key: string) => /^\d{4}-\d{2}\/[A-Z]{3}$/.test(key);
/** The site's answer when it is that team's roster, else null. */
export function usableRoster(v: unknown, key: string): Roster | null {
  const r = v as Partial<Roster> | null;
  return r && r.api === 1 && typeof r.stamp === "string" && rosterKey(String(r.season), String(r.team)) === key && Array.isArray(r.players) && r.players.every(isPlayer) && (r.games === undefined || (Array.isArray(r.games) && r.games.every(isPlayed))) ? (r as Roster) : null;
}

/** "2026-27" for the game "0022600411": digits 4 and 5 of an NBA game id are its season. "" when it is no such id. */
export function seasonOf(gameId: string): string {
  const y = /^00\d(\d\d)\d{5}$/.exec(gameId)?.[1];
  return y ? `20${y}-${String((Number(y) + 1) % 100).padStart(2, "0")}` : "";
}

/** A team's nickname as every app of the owner writes it ("Knicks", "Trail Blazers"), from the NBA's short name. */
export const nickname = (tri: string) => teamOf(teamAbbr(tri) ?? "")?.short ?? tri;

/** Each team's own colour: calendarkit's table (its src/data/teamColors.ts, newer than the version used here). */
const TEAM_COLOR: Readonly<Record<string, string>> = {
  ATL: "#c8102e", BOS: "#007a33", BKN: "#5a5f66", CHA: "#00788c", CHI: "#ce1141", CLE: "#860038", DAL: "#00538c",
  DEN: "#1d4e89", DET: "#c8102e", GSW: "#1d428a", HOU: "#ce1141", IND: "#1f4f9a", LAC: "#c8102e", LAL: "#552583",
  MEM: "#5d76a9", MIA: "#98002e", MIL: "#00471b", MIN: "#236192", NOP: "#2b4a7a", NYK: "#006bb6", OKC: "#007ac1",
  ORL: "#0077c0", PHI: "#006bb6", PHX: "#e56020", POR: "#e03a3e", SAC: "#5a2d81", SAS: "#6b7177", TOR: "#ce1141",
  UTA: "#4b2e83", WAS: "#e31837",
};
/** The NBA's short name for a nickname ("Knicks" → "NYK"); "" when it is no team's. */
export const triOfNickname = (short: string) => Object.keys(TEAM_COLOR).find((tri) => nickname(tri) === short) ?? "";
/** The NBA's short name ("NYK") for ESPN's ("NY"). */
export const triOf = (abbr: string) => Object.keys(TEAM_COLOR).find((tri) => teamAbbr(tri) === abbr) ?? abbr;
export const teamColor = (tri: string) => TEAM_COLOR[tri] ?? "#3a3f4a";

// ---- Names ----

/** ESPN's line for a player, by his full name; two of that name: the one on his team, else none (never a guess). */
export function injuryOf(p: Pick<Player, "full">, team: string, injuries: readonly Injury[]): Injury | undefined {
  const name = foldName(p.full);
  const same = injuries.filter((i) => foldName(i.full) === name);
  return same.length > 1 ? same.find((i) => i.team === teamAbbr(team)) : same[0];
}

// ---- The owner's own marks ----

export type Mark = "playing" | "questionable" | "out";
/** One mark, kept per day and player (marks.ts). The player's name and team go with it: GT-86 shows it on Injuries. */
export interface OwnMark {
  readonly status: Mark;
  readonly full: string;
  /** The NBA's short name of his team. */
  readonly team: string;
  /** GT-119: why he marked him, in his own words. It goes when the mark goes. */
  readonly note?: string;
}
/** A day's marks, by the player's folded name. */
export type DayMarks = Readonly<Record<string, OwnMark>>;

/** The day's marks with this player marked; null: his mark taken off, and its reason with it. Another status keeps the reason. */
export function withMark(marks: DayMarks, team: string, full: string, status: Mark | null): DayMarks {
  const { [foldName(full)]: was, ...others } = marks;
  return status ? { ...others, [foldName(full)]: { status, full, team, ...(was?.note && { note: was.note }) } } : others;
}
/** The day's marks with the reason of a player's mark; "": none. No mark, no reason. */
export function withNote(marks: DayMarks, full: string, text: string): DayMarks {
  const mark = marks[foldName(full)];
  if (!mark) return marks;
  const { note: _was, ...rest } = mark;
  const note = text.trim();
  return { ...marks, [foldName(full)]: note ? { ...rest, note } : rest };
}
/** The reasons one click writes. */
export const QUICK_WHY = ["Twitter", "Rest spot"] as const;
/** A quick reason goes after what is typed already, once. */
export function withPick(text: string, pick: string): string {
  const t = text.trim();
  if (!t) return pick;
  return t.toLowerCase().includes(pick.toLowerCase()) ? t : `${t}, ${pick}`;
}

/** What a line shows: "" = he plays. ESPN's in-between words ("Doubtful", "Maybe") stay as ESPN says them. */
export type LineStatus = "" | Status;
/** "Out", "Questionable"; "Playing" for nothing wrong. */
export const STATUS_WORD = (s: LineStatus) => (s ? STATUS[s].word : "Playing");
/** What a click on a status makes of it: playing → questionable → out → playing. */
export const nextMark = (s: LineStatus): Mark => (s === "" ? "questionable" : s === "out" ? "playing" : "out");

/** A player's status: the owner's mark, else ESPN's list. `team`: the NBA's short name. */
export function statusOf(p: Pick<Player, "full">, team: string, injuries: readonly Injury[], marks: DayMarks): LineStatus {
  const mark = marks[foldName(p.full)];
  if (mark) return mark.status === "playing" ? "" : mark.status;
  return injuryOf(p, team, injuries)?.status ?? "";
}

// ---- The lines ----

export interface Line extends Player {
  readonly status: LineStatus;
  /** "wrist"; "" when ESPN does not say, or he is on no list. */
  readonly why: string;
  /** The status is the owner's, not the list's. */
  readonly mine: boolean;
  /** GT-119: why the owner marked him; missing: he did not say. */
  readonly note?: string;
}

/** One team's lines, in minutes order, whoever is Out at the end. */
export function teamLines(roster: Roster, injuries: readonly Injury[], marks: DayMarks): Line[] {
  const lines = roster.players.map((p): Line => {
    const hurt = injuryOf(p, roster.team, injuries);
    const mark = marks[foldName(p.full)];
    const status = statusOf(p, roster.team, injuries, marks);
    return { id: p.id, name: p.name, full: p.full, gp: p.gp, min: p.min, status, why: status ? (hurt?.why ?? "") : "", mine: !!mark, ...(mark?.note && { note: mark.note }) };
  });
  return [...lines.filter((l) => l.status !== "out"), ...lines.filter((l) => l.status === "out")];
}

/** The lines a widget keeps: what it shows for good once the game has started. */
export interface Kept {
  /** When they were last right (ms). */
  readonly at: number;
  /** First seen when the game had started already. */
  readonly late: boolean;
  readonly away: readonly Line[];
  readonly home: readonly Line[];
  /** GT-83: who was hidden then, on either team (ids). */
  readonly hidden: readonly number[];
}

/** GT-83: "Hide under 10 min": who that is. */
export const UNDER_MIN = 10;
export const underMin = (lines: readonly Line[]) => lines.filter((l) => l.min < UNDER_MIN);

/** A game is over by then (ms after its start). */
const GAME_MS = 3 * 3_600_000;
/**
 * The small line under a roster that has stopped: when its lines are from. `dayOf`: the day of an instant; `say`: a day
 * in words. Lines last seen on an earlier day than the game's say that day, never "tip-off".
 */
export function asOf(kept: Pick<Kept, "at" | "late">, game: { day: string; tip: number }, dayOf: (at: number) => string, say: (day: string) => string): string {
  const day = dayOf(kept.at);
  if (kept.late) return kept.at < game.tip + GAME_MS ? `Saved after the start, ${say(day)}` : `Saved after the game, ${say(day)}`;
  return day < game.day ? `As of ${say(day)}` : `As of ${say(game.day)}, tip-off`;
}
