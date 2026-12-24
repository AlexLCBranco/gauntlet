import type { DayMarks, OwnMark } from "../rosters/rosters";
import { teamAbbr, TEAMS } from "../stats/espn";
import { foldName, samePlayer } from "./names";

// Pure, no tldraw, no fetch; tested in injuries.test.ts. GT-80: what the Injuries widget shows, from the site's short
// copy of ESPN's list (api/_lib/injuries.js), the day's games and the players you watch.

export type Status = "out" | "doubtful" | "questionable" | "probable" | "maybe";
export interface Injury {
  /** ESPN's player id. */
  readonly id: string;
  /** ESPN's short name of his team ("NY"). */
  readonly team: string;
  /** "J. Brunson", and his full name. */
  readonly name: string;
  readonly full: string;
  readonly status: Status;
  /** "wrist", "ankle sprain"; "" when ESPN does not say. */
  readonly why: string;
  /** When ESPN last changed it (ISO); "" unknown. */
  readonly at: string;
  /** The day he is expected back (YYYY-MM-DD); "" unknown. */
  readonly back: string;
}
export interface Injuries {
  readonly api: 1;
  readonly stamp: string;
  readonly players: readonly Injury[];
}

/** What a line can say: ESPN's status, "back" (off its list), "none" (watched, on no list), or the owner's "playing" (GT-86). */
export type LineStatus = Status | "back" | "none" | "playing";

/** Each status: its word, and what it means in plain words (shown on hover). */
export const STATUS: Readonly<Record<LineStatus, { readonly word: string; readonly tip: string }>> = {
  out: { word: "Out", tip: "He does not play." },
  doubtful: { word: "Doubtful", tip: "He probably does not play." },
  questionable: { word: "Questionable", tip: "He may play or not: about half and half." },
  probable: { word: "Probable", tip: "He probably plays." },
  maybe: { word: "Maybe", tip: "He is a bit hurt. ESPN does not say yet if he plays." },
  playing: { word: "Playing", tip: "He plays." },
  back: { word: "Back", tip: "He is off ESPN's injury list. This line goes away after a day." },
  none: { word: "Not on the list", tip: "ESPN has no injury for him now." },
};
const WORST_FIRST = ["out", "doubtful", "questionable", "maybe", "probable", "playing", "back", "none"];

const isInjury = (v: unknown): v is Injury => {
  const p = v as Record<string, unknown> | null;
  return !!p && ["id", "team", "name", "full", "why", "at", "back"].every((k) => typeof p[k] === "string") && typeof p.status === "string" && p.status in STATUS;
};
/** The site's answer when it is one this code can draw, else null. */
export function usableInjuries(v: unknown): Injuries | null {
  const a = v as { api?: unknown; stamp?: unknown; players?: unknown } | null;
  return a && a.api === 1 && typeof a.stamp === "string" && Array.isArray(a.players) && a.players.every(isInjury) ? (a as Injuries) : null;
}

// ---- "New" and "Back" ----

/** Away this long (tab hidden or closed), the next look at the board counts as opening it. */
export const AWAY_MS = 30 * 60_000;
/** A player who came off the list stays this long as "Back". */
export const BACK_MS = 24 * 60 * 60_000;

/** What the marks are worked out from, kept in this browser. */
export interface Marks {
  /** Each player's status when the board was last opened before now: what "New" compares with. Null: never opened. */
  readonly base: Readonly<Record<string, string>> | null;
  /** Each player's status in the last list seen. */
  readonly now: Readonly<Record<string, string>> | null;
  readonly gone: readonly { readonly p: Injury; readonly at: number }[];
  /** When the board was last looked at. */
  readonly seen: number;
}
export const NO_MARKS: Marks = { base: null, now: null, gone: [], seen: 0 };

/** The board opened, or its tab come back to: after a real while away, "New" starts from what was seen last. */
export const opened = (m: Marks, at: number): Marks => ({ ...m, seen: at, base: m.now && at - m.seen > AWAY_MS ? m.now : m.base });

/** A list arrived; `before`: the players of the one before it (null: there was none). */
export function listed(m: Marks, before: readonly Injury[] | null, players: readonly Injury[], at: number): Marks {
  const now = Object.fromEntries(players.map((p) => [p.id, p.status]));
  const kept = m.gone.filter((g) => !(g.p.id in now) && at - g.at < BACK_MS);
  const left = (before ?? []).filter((p) => !(p.id in now) && !kept.some((g) => g.p.id === p.id)).map((p) => ({ p, at }));
  return { base: m.base ?? now, now, gone: [...kept, ...left], seen: at };
}

// ---- The lines ----

export interface Watched {
  readonly id: string;
  readonly name: string;
  readonly full: string;
  readonly team: string;
}
/** One line of the widget. */
export interface Line {
  readonly id: string;
  readonly team: string;
  readonly name: string;
  readonly full: string;
  readonly status: LineStatus;
  readonly why: string;
  readonly at: string;
  readonly back: string;
  /** Which of the day's games, in tip-off order. */
  readonly game: number;
  /** GT-86: the status is the owner's own mark, not ESPN's. */
  readonly mine?: true;
  /** GT-119: why the owner marked him. */
  readonly note?: string;
}
/** A game's two teams, by ESPN's short names. */
export type Game = readonly [away: string, home: string];

type Entry = Omit<Line, "game">;
/**
 * GT-86: the owner's marks of the day over the list. A mark wins over ESPN's status; a player marked Out or Questionable
 * who is on no list gets a line of his own. Two of one name on the list: the mark is for the one on its team.
 */
function withMarks(list: readonly Entry[], own: DayMarks): Entry[] {
  const all = [...list];
  for (const [name, mark] of Object.entries(own)) {
    const team = teamAbbr(mark.team) ?? mark.team;
    const same = all.filter((p) => foldName(p.full) === name);
    const p = same.length > 1 ? same.find((x) => x.team === team) : same[0];
    const line = { team, status: mark.status, at: "", back: "", mine: true as const, ...(mark.note && { note: mark.note }) };
    // why he is hurt stays, unless he plays; when ESPN changed it and when he is back are ESPN's news, not his mark's
    if (p) all[all.indexOf(p)] = { ...p, ...line, why: mark.status === "playing" ? "" : p.why };
    else if (mark.status !== "playing") all.push({ id: `mark:${name}`, name: shortName(mark.full), full: mark.full, why: "", ...line });
  }
  return all;
}

/** The day's lines: only the teams that play, game by game in tip-off order, away team first, the worst status on top. */
export function dayLines(players: readonly Injury[], marks: Marks, games: readonly Game[], at: number, own: DayMarks = {}): Line[] {
  const all = withMarks([
    ...players,
    ...marks.gone.filter((g) => at - g.at < BACK_MS && !players.some((p) => p.id === g.p.id)).map((g) => ({ ...g.p, status: "back" as const, why: "", at: new Date(g.at).toISOString(), back: "" })),
  ], own);
  return games.flatMap((teams, game) =>
    teams.flatMap((team) =>
      all
        .filter((p) => p.team === team)
        .sort((a, b) => WORST_FIRST.indexOf(a.status) - WORST_FIRST.indexOf(b.status))
        .map((p) => ({ id: p.id, team, name: p.name, full: p.full, status: p.status, why: p.why, at: p.at, back: p.back, game, ...(p.mine && { mine: p.mine }), ...(p.note && { note: p.note }) })),
    ),
  );
}

/** A watched player on no line: marked as playing, with its reason, or on no list. */
const playingOr = (mark?: OwnMark) => (mark ? { status: "playing" as const, mine: true as const, ...(mark.note && { note: mark.note }) } : { status: "none" as const });
/** The watched players' lines (one on no list has a line too, when his team plays), and everybody else's. */
export function splitWatched(lines: readonly Line[], watched: readonly Watched[], games: readonly Game[], own: DayMarks = {}): { top: Line[]; rest: Line[] } {
  const isTop = (l: Line) => watched.some((w) => samePlayer(w, l));
  const extra = watched
    .filter((w, i) => !lines.some((l) => samePlayer(w, l)) && watched.findIndex((x) => samePlayer(x, w)) === i)
    .map((w): Line => ({ ...w, ...playingOr(own[foldName(w.full)]), why: "", at: "", back: "", game: games.findIndex((g) => g.includes(w.team)) }))
    .filter((l) => l.game >= 0);
  const top = [...lines.filter(isTop), ...extra].sort((a, b) => a.game - b.game);
  return { top, rest: lines.filter((l) => !isTop(l)) };
}

export const isNew = (m: Marks, l: Pick<Line, "id" | "status" | "mine">) => !!m.base && !l.mine && l.status in STATUS && l.status !== "back" && l.status !== "none" && m.base[l.id] !== l.status;

// ---- Words ----

/** "just now", "5 min ago", "2 h ago", "3 days ago". */
export function ago(iso: string, now: number): string {
  const min = Math.floor((now - Date.parse(iso)) / 60_000);
  if (!iso || Number.isNaN(min)) return "";
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "1 day ago" : `${d} days ago`;
}

/** "back ~Jan 10"; more than half a year away "back ~Oct 2027"; "" when unknown or already past on `day`. */
export function backText(back: string, day: string): string {
  if (!back || back < day) return "";
  const at = new Date(`${back}T12:00:00Z`);
  const far = at.getTime() - Date.parse(`${day}T12:00:00Z`) > 183 * 24 * 60 * 60_000;
  return `back ~${new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", ...(far ? { year: "numeric" } : { day: "numeric" }) }).format(at)}`;
}

/** "Jalen Brunson" → "J. Brunson", as ESPN shortens it. */
export function shortName(full: string): string {
  const [first, ...rest] = full.trim().split(/\s+/);
  return first && rest.length ? `${first[0]}. ${rest.join(" ")}` : full;
}
export const teamName = (abbr: string) => TEAMS.find((t) => t.abbr === abbr)?.name ?? abbr;
