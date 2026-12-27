import type { BetNotes, Note, NoteOwner, Slot } from "./gameNotes";
import { notesOf } from "./gameNotes";
import { obj, str } from "./gameBets";
import type { LadderAnswer } from "./ladder";

// Pure; tested in ladderRungs.test.ts. GT-138: what a ladder's board shows beside the ladder itself, from bettracker's
// answer for that ladder (its BT-245): the rungs with their bets, notes and games, the picks planned, the bets skipped.

export interface RungGame {
  /** The NBA's id of it: its board. */
  readonly id: string;
  /** "Knicks @ Cavaliers". */
  readonly name: string;
  readonly day: string;
}
export interface Line {
  readonly id: string;
  readonly text: string;
  readonly odds: string;
  readonly stake: string;
  readonly pill: { readonly label: string; readonly tone: string };
}
export interface RungBet extends Line {
  readonly day: string;
  readonly notes: BetNotes | null;
}
export interface Rung extends Omit<Line, "id"> {
  readonly number: number;
  readonly pending: boolean;
  readonly day: string;
  /** One, or a dutch's splits. */
  readonly bets: readonly RungBet[];
  /** A dutch's notes as a whole. */
  readonly notes: BetNotes | null;
  readonly games: readonly RungGame[];
}
export interface PlannedLine {
  readonly id: string;
  readonly text: string;
  readonly odds: string;
  readonly game: string;
  readonly day: string;
}
export interface Skipped {
  readonly id: string;
  readonly text: string;
  readonly odds: string;
  readonly why: string;
  /** "Woulda won"; "Skipped" while it is not known. */
  readonly label: string;
}

const list = (v: unknown) => (Array.isArray(v) ? v.map(obj) : []);
const pillOf = (v: unknown) => ({ label: str(obj(v).label), tone: str(obj(v).tone) });

function gamesOf(legs: readonly Record<string, unknown>[]): RungGame[] {
  const out = new Map<string, RungGame>();
  for (const l of legs) for (const id of Array.isArray(l.gameIds) ? l.gameIds.map(str).filter(Boolean) : []) if (!out.has(id)) out.set(id, { id, name: str(l.game), day: str(l.day) });
  return [...out.values()];
}

/** The rungs in order; none from a bettracker older than BT-245. */
export function rungsOf(a: LadderAnswer): Rung[] {
  return list(obj(a.ladder).rungs).flatMap((r, i): Rung[] => {
    const bets = list(r.bets).filter((b) => str(b.id)).map((b): RungBet => ({ id: str(b.id), text: str(b.text), odds: str(b.odds), stake: str(b.stake), pill: pillOf(b.pill), day: str(b.day), notes: notesOf(b.notes)[0] ?? null }));
    if (!bets.length) return [];
    return [{ number: typeof r.number === "number" ? r.number : i + 1, text: str(r.text), odds: str(r.odds), stake: str(r.stake), pill: pillOf(r.pill), pending: r.result === "pending", day: str(r.day), bets, notes: notesOf(r.notes)[0] ?? null, games: gamesOf(list(r.legs)) }];
  });
}
export const plannedOfLadder = (a: LadderAnswer): PlannedLine[] => list(obj(a.ladder).planned).filter((p) => str(p.id) && str(p.text)).map((p) => ({ id: str(p.id), text: str(p.text), odds: str(p.odds), game: str(p.game), day: str(p.day) }));
export const skippedOf = (a: LadderAnswer): Skipped[] => list(obj(a.ladder).skipped).filter((p) => str(p.id) && str(p.text)).map((p) => ({ id: str(p.id), text: str(p.text), odds: str(p.odds), why: str(p.why), label: str(p.label) }));

/** The ladder with its rungs only: the board's first page says what is planned and skipped apart. */
export function rungsOnly(a: LadderAnswer): LadderAnswer {
  const rows = a.ladder.rows.filter((r) => obj(r).kind !== "planned" && obj(r).kind !== "skipped");
  return { ...a, ladder: { ...a.ladder, rows } };
}

/** The answer with this one note saying something else (it was just saved): a bet's, or a dutch's as a whole. */
export function withRungNote(a: LadderAnswer, of: NoteOwner, slot: Slot, note: Note): LadderAnswer {
  const at = (v: unknown) => {
    const o = obj(v);
    const n = obj(o.notes);
    const whose = obj(n.of);
    return whose.kind === of.kind && whose.id === of.id ? { ...o, notes: { ...n, [slot]: note } } : v;
  };
  const rungs = obj(a.ladder).rungs;
  if (!Array.isArray(rungs)) return a;
  return { ...a, ladder: { ...a.ladder, rungs: rungs.map((r) => at({ ...obj(r), bets: list(obj(r).bets).map(at) })) } as LadderAnswer["ladder"] };
}

// ---- the page of each rung ----

export const rungPageName = (r: Pick<Rung, "number" | "text">) => `Rung ${r.number}${r.text ? ` · ${r.text}` : ""}`;

/** A page of the board made for a rung: the bets the rung had, and the name it was given (the owner may have changed it). */
export interface RungPage {
  readonly id: string;
  readonly name: string;
  readonly bets: readonly string[];
  readonly given: string;
}
export interface PagePlan {
  readonly make: readonly { readonly name: string; readonly bets: readonly string[] }[];
  readonly change: readonly RungPage[];
  /** Every bet a page was made for, ever: a page that was deleted is not made again. */
  readonly had: readonly string[];
}

/** What the board's pages need so that every rung has had its page: a rung is known by its bets, whatever its number is now. */
export function planPages(rungs: readonly Rung[], pages: readonly RungPage[], had: readonly string[]): PagePlan {
  const known = new Set(had);
  const make: { name: string; bets: string[] }[] = [];
  const change: RungPage[] = [];
  for (const r of rungs) {
    const bets = r.bets.map((b) => b.id);
    const name = rungPageName(r);
    const page = pages.find((p) => p.bets.some((b) => bets.includes(b)));
    if (page) {
      // a name typed by hand stays
      const next = { id: page.id, name: page.name === page.given ? name : page.name, bets, given: name };
      if (next.name !== page.name || next.given !== page.given || next.bets.join() !== page.bets.join()) change.push(next);
    } else if (!bets.some((b) => known.has(b))) make.push({ name, bets });
    bets.forEach((b) => known.add(b));
  }
  return { make, change, had: [...known] };
}
