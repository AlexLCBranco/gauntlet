import { STATUS, type Status } from "../injuries/injuries";

// Pure, no DOM, no tldraw; tested in angle.test.ts. GT-111: the Angle card on a game's board: why he likes a team, which
// bet pays in each of the four outcomes, and the picks it puts on bettracker's plan (its BT-183).

/** What a pick is a bet on: the team's win, or the reason. */
export type Bet = "ML" | "Edge";
/** The three buttons. */
export type Choice = Bet | "Both";
export const CHOICES: readonly Choice[] = ["ML", "Edge", "Both"];

/** bettracker takes a reason up to here (its src/lib/angle.ts), and a pick's text up to here (its src/lib/ladderPlan.ts). */
export const REASON_MAX = 300;
export const TEXT_MAX = 200;

/** One of the four outcomes, and which bets pay in it. */
export interface Cell {
  readonly holds: boolean;
  readonly wins: boolean;
  readonly pays: readonly Bet[];
}
/** The grid, row by row: the reason holds, then fails; the team wins, then loses. */
export const CELLS: readonly Cell[] = [true, false].flatMap((holds) => [true, false].map((wins) => ({ holds, wins, pays: [...(wins ? (["ML"] as const) : []), ...(holds ? (["Edge"] as const) : [])] })));
export const paysText = (c: Cell) => (c.pays.length === 2 ? "ML and Edge pay" : c.pays.length ? `Only ${c.pays[0]} pays` : "Nothing pays");

export interface TeamOdds {
  readonly away: number;
  readonly home: number;
}
export type Side = keyof TeamOdds;
/** The team's odds to win: what he typed, else the game bar's; null: none. */
export const mlOdds = (side: Side, typed: TeamOdds, bar: TeamOdds): number | null => typed[side] || bar[side] || null;

/** Odds as typed ("1,85", "1.85"): 0 for an empty box (back to the bar's); null when they are no odds. */
export function readOdds(text: string): number | null {
  const t = text.trim().replace(",", ".");
  if (!t) return 0;
  const n = /^\d{1,4}(\.\d{1,3})?$/.test(t) ? Number(t) : NaN;
  return n > 1 ? n : null;
}
export const oddsText = (n: number | null) => (n ? n.toFixed(2) : "");

/** The game's teams, from "Knicks @ Cavaliers", or (GT-145) from a football match's "Arsenal x Chelsea", home team first. */
export function teamsOf(name: string): { away: string; home: string } {
  if (!name.includes(" @ ") && name.includes(" x ")) {
    const [home = "", away = ""] = name.split(" x ");
    return { away, home };
  }
  const [away = "", home = ""] = name.split(" @ ");
  return { away, home };
}

// ---- GT-112: "if Green is OUT" ----

/** A player's status as the card last saw it; "": not known yet. */
export type Saw = "" | "plays" | Status;
/** When a card counts: one player, and what he must do. */
export interface When {
  readonly full: string;
  /** As the roster writes him ("Green", "F. Wagner"). */
  readonly name: string;
  /** The NBA's short name of his team. */
  readonly team: string;
  readonly is: "out" | "plays";
  readonly saw: Saw;
  /** When the game starts (ms; 0 = not known): from then on `saw` stays, as on the Rosters. */
  readonly tip: number;
}
/** "on": it counts; "off": it does not (dimmed); "open": not decided. Only Out and Playing decide. */
export type Lit = "on" | "off" | "open";
export function litOf(when: Pick<When, "is" | "saw"> | undefined): Lit {
  if (!when) return "on";
  return when.saw === "out" || when.saw === "plays" ? (when.saw === when.is ? "on" : "off") : "open";
}
export const whenText = (w: Pick<When, "name" | "is">) => (w.is === "out" ? `if ${w.name} is OUT` : `if ${w.name} plays`);
/** Why the card is lit or dimmed, in plain words. */
export function whenNow(w: Pick<When, "is" | "saw">): string {
  if (!w.saw) return "We don't know yet if he plays.";
  const he = w.saw === "plays" ? "He plays" : `He is ${STATUS[w.saw].word}`;
  const lit = litOf(w);
  return lit === "open" ? `${he}: not decided yet.` : `${he}, so this card ${lit === "on" ? "counts" : "does not count"}.`;
}

// ---- GT-113: after the game ----

/** The final score. */
export type Final = TeamOdds;
/** Did the team he likes win; null: no team picked, or no score that says it. `draws`: a football match, where nobody won a draw. */
export const wonOf = (side: "" | Side, final: Final | undefined, draws = false): boolean | null =>
  !side || !final || (final.away === final.home && !draws) ? null : final[side] > final[side === "away" ? "home" : "away"];

/** His answer to "Did the reason hold?" */
export interface Held {
  /** null: taken back. */
  readonly is: boolean | null;
  /** The bets in bettracker that have been told it. */
  readonly told: string[];
}
/** What the game made of a cell: it came true, it can't any more, or it waits for his answer (or for the game). */
export function cameOf(c: Pick<Cell, "holds" | "wins">, won: boolean | null, held: boolean | null): "yes" | "no" | "open" {
  if (won === null) return "open";
  if (c.wins !== won || (held !== null && c.holds !== held)) return "no";
  return held === null ? "open" : "yes";
}
/** The placed bets that have not been told his answer yet, and the picks they came from. */
export function untold(picks: readonly AnglePick[], held: Held | undefined): { picks: string[]; bets: string[] } {
  const waits = (b: PlacedBet) => !!held && !held.told.includes(b.id);
  const of = picks.filter((p) => p.state === "placed" && p.bets.some(waits));
  return { picks: of.map((p) => p.id), bets: of.flatMap((p) => p.bets.filter(waits).map((b) => b.id)) };
}

/** A pick on the card. `state` and `bets` are what bettracker last said of it. */
export interface AnglePick {
  readonly id: string;
  readonly bet: Bet;
  /** The button it came from. */
  readonly choice: Choice;
  readonly text: string;
  readonly odds: number;
  /** "gone": not in bettracker any more. */
  readonly state: "waiting" | "placed" | "skipped" | "not-placed" | "gone";
  readonly bets: PlacedBet[];
}
export interface PlacedBet {
  readonly id: string;
  readonly text: string;
  readonly odds: number;
  readonly result: string;
  /** The bet in bettracker. */
  readonly url: string;
}

/** One pick as bettracker's plan takes it. */
export interface PlanPick {
  readonly id: string;
  readonly selection: string;
  readonly odds: number | null;
  readonly date: string;
  readonly createdAt: string;
  readonly game: string;
  readonly reason: string;
  readonly choice: Choice;
  readonly confidence: number | null;
  readonly board: string;
}
export interface Card {
  readonly game: string;
  readonly day: string;
  readonly team: string;
  readonly odds: number | null;
  readonly reason: string;
  /** 1 to 5; 0 = not said. */
  readonly sure: number;
  /** The game board's address. */
  readonly board: string;
}

const cutAt = (t: string, max: number) => (t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`);
/** What the pick says: "Cavaliers ML", or the reason. */
export const pickText = (bet: Bet, c: Pick<Card, "team" | "reason">) => (bet === "ML" ? `${c.team} ML` : cutAt(oneLine(c.reason), TEXT_MAX));

/** A text on one line (the note in the bar has several). */
export const oneLine = (t: string) => t.replace(/\s+/g, " ").trim();

const betsOf = (choice: Choice): readonly Bet[] => (choice === "Both" ? ["ML", "Edge"] : [choice]);

/** The picks a button asks bettracker for: one, or for "Both" two apart, never one combination. */
export function newPicks(choice: Choice, c: Card, now: number, newId: () => string): { bet: Bet; plan: PlanPick }[] {
  return betsOf(choice).map((bet, i) => ({
    bet,
    plan: {
      id: newId(),
      selection: pickText(bet, c),
      odds: bet === "ML" ? c.odds : null,
      date: c.day,
      // the plan lists them in the order they were made
      createdAt: new Date(now + i).toISOString(),
      game: c.game,
      reason: oneLine(c.reason),
      choice,
      confidence: c.sure || null,
      board: c.board,
    },
  }));
}

/** Why a button can't be pressed now, in plain words; "" when it can. */
export function stops(choice: Choice, c: Pick<Card, "team" | "reason">, picks: readonly AnglePick[]): string {
  if (!c.team) return "Pick a team first.";
  const reason = oneLine(c.reason);
  if (choice !== "ML" && !reason) return "Write your reason first.";
  if (reason.length > REASON_MAX) return `Your reason is too long. Keep it under ${REASON_MAX} letters.`;
  // the same bet twice on the plan is a slip of the mouse
  const twice = betsOf(choice).find((bet) => picks.some((p) => p.state === "waiting" && p.bet === bet && p.text === pickText(bet, c)));
  return twice ? `${twice} is on your plan already.` : "";
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const STATES = ["waiting", "placed", "skipped", "not-placed"] as const;

/** What bettracker says of one pick (GET /bets/api/planned?pick=<id>). */
export interface PickAnswer {
  readonly state: (typeof STATES)[number];
  readonly bets: PlacedBet[];
  readonly stamp: string;
}
/** Its answer when it reads, for this pick, else null. */
export function readAnswer(v: unknown, id: string): PickAnswer | null {
  if (!isObj(v) || v.id !== id || !Array.isArray(v.bets)) return null;
  const state = STATES.find((s) => s === v.state);
  const bets = v.bets.flatMap((b: unknown): PlacedBet[] =>
    // an address on this site only
    isObj(b) && typeof b.id === "string" && typeof b.text === "string" && typeof b.odds === "number" && typeof b.result === "string" && typeof b.url === "string" && /^\/(?!\/)/.test(b.url)
      ? [{ id: b.id, text: b.text, odds: b.odds, result: b.result, url: b.url }]
      : [],
  );
  if (!state || bets.length !== v.bets.length) return null;
  return { state, bets, stamp: JSON.stringify([state, bets]) };
}

/** Nothing more is expected of it: it is asked for again only on ⟳. */
export const settled = (p: AnglePick) => p.state === "gone" || (p.state === "placed" && p.bets.every((b) => b.result !== "pending"));

/** The picks with what bettracker says of one of them; null: nothing new. */
export function withAnswer(picks: readonly AnglePick[], id: string, to: { readonly state: AnglePick["state"]; readonly bets: readonly PlacedBet[] }): AnglePick[] | null {
  const was = picks.find((p) => p.id === id);
  if (!was || JSON.stringify([was.state, was.bets]) === JSON.stringify([to.state, to.bets])) return null;
  return picks.map((p) => (p.id === id ? { ...p, state: to.state, bets: [...to.bets] } : p));
}

/** A line of the card's list: a pick still on the plan (or taken off it), or a bet placed from it. */
export interface PickLine {
  readonly key: string;
  readonly bet: Bet;
  readonly text: string;
  readonly odds: string;
  readonly label: string;
  readonly tone: "wait" | "live" | "win" | "loss" | "none";
  readonly url: string;
  readonly tip: string;
}
const RESULTS: Readonly<Record<string, readonly [label: string, tone: PickLine["tone"]]>> = {
  won: ["Won", "win"],
  "half-won": ["Half won", "win"],
  lost: ["Lost", "loss"],
  "half-lost": ["Half lost", "loss"],
  void: ["Money back", "none"],
  "cash-out": ["Cashed out", "none"],
};
const LABELS = { waiting: "Planned", skipped: "Skipped", "not-placed": "Not placed", gone: "Taken off", placed: "Placed" } as const;

/** `live`: the game is on now. */
export function linesOf(picks: readonly AnglePick[], live: boolean): PickLine[] {
  return picks.flatMap((p): PickLine[] => {
    if (p.state === "placed" && p.bets.length)
      return p.bets.map((b) => {
        const [label, tone] = b.result === "pending" ? (live ? (["LIVE", "live"] as const) : (["Open", "wait"] as const)) : (RESULTS[b.result] ?? [b.result, "none"]);
        return { key: `${p.id} ${b.id}`, bet: p.bet, text: b.text, odds: oddsText(b.odds), label, tone, url: b.url, tip: "Open this bet in bettracker, in a new tab" };
      });
    const url = p.state === "waiting" ? `/bets?place=${encodeURIComponent(p.id)}` : "";
    return [{ key: p.id, bet: p.bet, text: p.text, odds: oddsText(p.odds), label: LABELS[p.state], tone: p.state === "waiting" ? "wait" : "none", url, tip: url && "Place this bet in bettracker, in a new tab" }];
  });
}
