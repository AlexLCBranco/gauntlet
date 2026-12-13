// Pure, no DOM, no tldraw; tested in fixDays.test.ts.
//
// GT-45 (owner, 2026-12-11): his old pages are named "Page 1" to "Page 28",
// so their copies only know the day they were saved; the oldest have the
// day written by hand on the board ("14/11"). "Fix days" in Saved boards
// guesses each one's day and he says yes or changes it. The guess, in order:
//   1. the board's Slate or Bets day (sure);
//   2. a day typed on the board: "14/11", "14/11/2026", "14 Nov" (no year:
//      the closest one not after the day it was saved) (not sure);
//   3. a day between its neighbours, by page order (not sure).
// A day drawn with the pen can't be read: that board goes by its neighbours.

import { isoDay, parseDay, type Day } from "../pages/dayLink";
import { mostDays } from "../pages/pageDay";

const realDay = (year: number, month: number, day: number): boolean =>
  month >= 1 && month <= 12 && day >= 1 && day <= new Date(Date.UTC(year, month, 0)).getUTCDate();

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const FULL = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** 0-11 for "Nov", "November" or "Sept"; -1 for any other word. */
const monthOf = (word: string): number => {
  const w = word.toLowerCase();
  return MONTHS.findIndex((m, i) => w === m || w === FULL[i] || (i === 8 && w === "sept"));
};

/** The year for a day written without one: the closest that is not after `ref`. */
function yearFor(month: number, day: number, ref: Day): number | null {
  for (const year of [ref.year, ref.year - 1]) {
    if (!realDay(year, month, day)) continue;
    if (Date.UTC(year, month - 1, day) <= Date.UTC(ref.year, ref.month - 1, ref.day)) return year;
  }
  return null;
}

/**
 * The first real day typed in a text: "14/11", "14/11/2026", "14/11/26",
 * "14 Nov", "14 November 2026". No year: the closest not after `ref`
 * ("2026-12-11"). Wrong days ("31/02") are passed over. Null when none.
 */
export function typedDay(text: string, ref: string): string | null {
  const r = parseDay(ref);
  if (!r) return null;
  const found: { at: number; day: string }[] = [];
  const keep = (at: number, year: number | null, month: number, day: number) => {
    if (year === null) {
      const y = yearFor(month, day, r);
      if (y !== null) found.push({ at, day: isoDay({ year: y, month, day }) });
    } else if (realDay(year, month, day)) found.push({ at, day: isoDay({ year, month, day }) });
  };
  for (const m of text.matchAll(/(?<![\d/])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?![\d/])/g)) {
    const year = m[3] === undefined ? null : m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    keep(m.index, year, Number(m[2]), Number(m[1]));
  }
  for (const m of text.matchAll(/(?<!\d)(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?(?:\s+(\d{4}))?(?![A-Za-z])/g)) {
    const month = monthOf(m[2]);
    if (month < 0) continue;
    keep(m.index, m[3] === undefined ? null : Number(m[3]), month + 1, Number(m[1]));
  }
  found.sort((a, b) => a.at - b.at);
  return found[0]?.day ?? null;
}

/** One saved board, as "Fix days" sees it. */
export interface FixBoard {
  readonly file: string;
  /** Its place in the whiteboard's page order (tldraw's page index). */
  readonly order: string;
  readonly savedAt: string;
  /** The day it was saved ("2026-12-11"). */
  readonly savedDay: string;
  /** Its day, when it is known (not only the day it was saved). */
  readonly known: string | null;
  /** Its Slates' and Bets' days. */
  readonly widgets: readonly string[];
  /** The words on it, one entry per thing. */
  readonly texts: readonly string[];
}

export interface Guess {
  readonly file: string;
  readonly day: string;
  /** "widget": its Slate or Bets; "typed": a day written on it; "between": its neighbours; "saved": nothing else. */
  readonly how: "widget" | "typed" | "between" | "saved";
  /** Only a Slate or Bets day is sure. */
  readonly sure: boolean;
}

const dayNumber = (iso: string): number => {
  const d = parseDay(iso)!;
  return Date.UTC(d.year, d.month - 1, d.day) / 86_400_000;
};
const fromNumber = (n: number): string => {
  const d = new Date(n * 86_400_000);
  return isoDay({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() });
};

/** The boards in page order, oldest first (on one place: the first saved first). */
export function pageOrder<T extends Pick<FixBoard, "order" | "savedAt">>(boards: readonly T[]): T[] {
  return [...boards].sort((a, b) => (a.order !== b.order ? (a.order < b.order ? -1 : 1) : a.savedAt < b.savedAt ? -1 : a.savedAt > b.savedAt ? 1 : 0));
}

/** A guess for every board whose day is not known, oldest page first. */
export function guessDays(boards: readonly FixBoard[]): Guess[] {
  const ordered = pageOrder(boards);
  const first = new Map<string, Guess>();
  for (const b of ordered) {
    if (b.known) continue;
    const w = mostDays(b.widgets);
    if (w) {
      first.set(b.file, { file: b.file, day: w, how: "widget", sure: true });
      continue;
    }
    for (const t of b.texts) {
      const d = typedDay(t, b.savedDay);
      if (d) {
        first.set(b.file, { file: b.file, day: d, how: "typed", sure: false });
        break;
      }
    }
  }
  // The days to go by: known ones and the guesses above, in page order.
  const anchor = (b: FixBoard): string | null => b.known ?? first.get(b.file)?.day ?? null;
  const out: Guess[] = [];
  for (let i = 0; i < ordered.length; i++) {
    const b = ordered[i];
    if (b.known) continue;
    const had = first.get(b.file);
    if (had) {
      out.push(had);
      continue;
    }
    let p = i - 1;
    while (p >= 0 && !anchor(ordered[p])) p--;
    let n = i + 1;
    while (n < ordered.length && !anchor(ordered[n])) n++;
    const before = p >= 0 ? anchor(ordered[p]) : null;
    const after = n < ordered.length ? anchor(ordered[n]) : null;
    let day: string;
    if (before && after) {
      // Spread evenly between them, never past either.
      const [a, z] = [dayNumber(before), dayNumber(after)];
      const step = (z - a) * ((i - p) / (n - p));
      day = fromNumber(Math.round(a + (z >= a ? Math.max(0, step) : 0)));
      if (z < a) day = before;
    } else day = before ?? after ?? b.savedDay;
    out.push({ file: b.file, day, how: before || after ? "between" : "saved", sure: false });
  }
  return out;
}
