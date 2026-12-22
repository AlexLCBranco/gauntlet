import type { Kept, Line, LineStatus } from "../rosters/rosters";

// Pure, no DOM, no tldraw; tested in factSheet.test.ts. GT-87: a game board's fact sheet: what was known of the game,
// written once when the board is open after the game is over (factSheetLive.ts), for a later search by situation (I-15).
// Nothing on screen shows it.

/** Its place: the board's own document record (its `meta`), so it is saved, backed up and deleted with the board. */
export const FACTS = "facts";

export interface PlayerFact {
  /** The NBA's player id, and his full name. */
  readonly id: number;
  readonly full: string;
  /** "playing" only for a player the owner marked so. */
  readonly status: Exclude<LineStatus, ""> | "playing";
  readonly why: string;
  /** The status was the owner's own mark, not ESPN's. */
  readonly mine: boolean;
}
export interface TeamFacts {
  /** The NBA's short name ("NYK"), and the name on the board ("Knicks"). */
  readonly tri: string;
  readonly name: string;
  readonly score: number;
  /** The rest marks the bar showed: "B2B night 2", "3in4 game 3", "4d off before", "4d off after". */
  readonly rest: readonly string[];
  /** The odds to win the bar showed (decimal); null: none. */
  readonly odds: number | null;
  /** Who was not simply playing; null: no Rosters widget on the board. */
  readonly players: readonly PlayerFact[] | null;
}
export interface FactSheet {
  readonly v: 1;
  readonly game: string;
  readonly day: string;
  /** When it was written (ms). */
  readonly at: number;
  readonly away: TeamFacts;
  readonly home: TeamFacts;
  /** When the roster's lines are from (ms), and whether they were first seen after the start; null: no roster. */
  readonly roster: { readonly at: number; readonly late: boolean } | null;
}

/** A rest chip of calendarkit's card, as read from the page. */
export interface RestChips {
  /** "2": the second night of a back-to-back. */
  readonly night?: string;
  /** "4in6/2": the stretch, and which game of it this is. */
  readonly stretch?: string;
  /** Days off, and the side they are on: "after" = this game comes after them. */
  readonly days?: string;
  readonly side?: string;
}
export function restMarks(c: RestChips): string[] {
  const out: string[] = [];
  if (c.night) out.push(`B2B night ${c.night}`);
  const [stretch, nth] = (c.stretch ?? "").split("/");
  if (stretch) out.push(nth ? `${stretch} game ${nth}` : stretch);
  if (c.days) out.push(`${c.days}d off ${c.side === "after" ? "before" : "after"}`);
  return out;
}

const playersOf = (lines: readonly Line[]): PlayerFact[] =>
  lines.filter((l) => l.status || l.mine).map((l) => ({ id: l.id, full: l.full, status: l.status || "playing", why: l.why, mine: l.mine }));

/** Of the rosters of this game on the board: the one last right before the start, else the first one seen after it. */
export function bestRoster(all: readonly Kept[]): Kept | null {
  const before = all.filter((k) => !k.late).sort((a, b) => b.at - a.at);
  return before[0] ?? [...all].sort((a, b) => a.at - b.at)[0] ?? null;
}

export type TeamIn = Omit<TeamFacts, "players">;
export function factSheet(game: string, day: string, at: number, away: TeamIn, home: TeamIn, rosters: readonly Kept[]): FactSheet {
  const r = bestRoster(rosters);
  return {
    v: 1,
    game,
    day,
    at,
    away: { ...away, players: r && playersOf(r.away) },
    home: { ...home, players: r && playersOf(r.home) },
    roster: r && { at: r.at, late: r.late },
  };
}
