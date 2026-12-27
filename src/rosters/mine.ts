import { foldName } from "../injuries/names";
import type { DayMarks, OwnMark } from "./rosters";

// GT-141: what the owner set by hand in a Rosters widget, and putting it back. Pure: marks.ts and undoMine.ts keep it.

export interface MarkChange {
  /** The player's key in the day's marks. */
  readonly key: string;
  /** Missing: no mark. */
  readonly before?: OwnMark;
  readonly after?: OwnMark;
}
const same = (a?: OwnMark, b?: OwnMark) => JSON.stringify(a) === JSON.stringify(b);

export const changesOf = (before: DayMarks, after: DayMarks): MarkChange[] =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((k) => !same(before[k], after[k])).map((key) => ({ key, before: before[key], after: after[key] }));

/** The marks with these changes undone (`to` "before") or done again; a player changed since (in another tab) stays as he
    is. Null: nothing to do. */
export function applyChanges(marks: DayMarks, changes: readonly MarkChange[], to: "before" | "after"): DayMarks | null {
  const from = to === "before" ? "after" : "before";
  const next: Record<string, OwnMark> = { ...marks };
  let did = false;
  for (const c of changes) {
    if (!same(marks[c.key], c[from])) continue;
    did = true;
    const mark = c[to];
    if (mark) next[c.key] = mark;
    else delete next[c.key];
  }
  return did ? next : null;
}

/** The marks that are seen in a widget of these teams: theirs, and those of anybody on their lists (a mark goes by name,
    so a player who changed teams keeps it). */
export function marksOf(marks: DayMarks, teams: readonly string[], onLists: readonly { full: string }[]): DayMarks {
  const names = new Set(onLists.map((l) => foldName(l.full)));
  return Object.fromEntries(Object.entries(marks).filter(([key, m]) => teams.includes(m.team) || names.has(key)));
}
/** The day's marks without `mine`. */
export const withoutMarks = (marks: DayMarks, mine: DayMarks): DayMarks => Object.fromEntries(Object.entries(marks).filter(([key]) => !(key in mine)));

const count = (n: number, one: string, more: string) => (n ? [`${n} ${n === 1 ? one : more}`] : []);

/** How many things "Undo my changes" puts back, and which. */
export function sayMine(mine: DayMarks, hidden: number): { total: number; text: string } {
  const statuses = Object.keys(mine).length;
  const notes = Object.values(mine).filter((m) => m.note).length;
  const back = hidden === 1 ? "he comes back on every board of his team" : "they come back on every board of these teams";
  return {
    total: statuses + notes + hidden,
    text: [...count(statuses, "status", "statuses"), ...count(notes, "reason why", "reasons why"), ...count(hidden, "hidden player", "hidden players").map((t) => `${t} (${back})`)].join(" · "),
  };
}
