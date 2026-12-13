// Pure, no DOM, no tldraw; tested in pageDay.test.ts.
//
// GT-43 (owner, 2026-12-11): every page knows the day it is about, not the
// day it was saved. The day is picked in this order:
//   1. the day set by hand (page meta `day`, "Change day" on the whiteboard);
//   2. the day of its Slates and Bets widgets (if they differ, the day most
//      of them have; a tie: the earliest);
//   3. the day the page was made (page meta `made`, kept from now on);
//   4. the day in its name ("Board 14/11");
//   5. the day it was saved.
// The whiteboard shows it next to the page arrows, the library copy keeps
// it (`day`, `dayFrom`), and "/?date=" finds a page by it.

import { dayInName, isoDay, parseDay } from "./dayLink";

/** Where a page's day came from. "saved" is only a guess (GT-45 "Fix days" asks about those). */
export type DayFrom = "hand" | "widget" | "made" | "name" | "saved";

/** The shapes that are about one day: their `date` prop ("2026-11-14"). */
export const DAY_WIDGET_TYPES: readonly string[] = ["calendarkit-slate", "sport-slate", "bets-day"];

export const isIsoDay = (v: unknown): v is string => typeof v === "string" && parseDay(v) !== null;

/** "2026-11-14" for a moment, in this browser's own time zone. */
export function localDay(d: Date): string {
  return isoDay({ year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() });
}

/** The days of the page's Slates and Bets widgets, one per widget (repeats kept: they count as votes). */
export function widgetDays(shapes: readonly { readonly type: string; readonly props?: unknown }[]): string[] {
  const out: string[] = [];
  for (const s of shapes) {
    if (!DAY_WIDGET_TYPES.includes(s.type)) continue;
    const date = (s.props as { date?: unknown } | undefined)?.date;
    if (isIsoDay(date)) out.push(date);
  }
  return out;
}

/** The day most of them have; a tie goes to the earliest. Null for none. */
export function mostDays(days: readonly string[]): string | null {
  const count = new Map<string, number>();
  for (const d of days) count.set(d, (count.get(d) ?? 0) + 1);
  let best: string | null = null;
  let n = 0;
  for (const [d, c] of count) if (c > n || (c === n && best !== null && d < best)) [best, n] = [d, c];
  return best;
}

export interface DayParts {
  /** Page meta `day`: set by hand. */
  readonly hand?: unknown;
  /** widgetDays of the page's shapes. */
  readonly widgets: readonly string[];
  /** Page meta `made`: the day the page was made. */
  readonly made?: unknown;
  /** The page's name. */
  readonly name: string;
  /** The day it was saved (or today, when it was never saved). */
  readonly saved: string;
  /** Today, for a name day with no year ("14/11"). */
  readonly today: string;
}

/** The page's day and where it came from. */
export function pickDay(p: DayParts): { readonly day: string; readonly from: DayFrom } {
  if (isIsoDay(p.hand)) return { day: p.hand, from: "hand" };
  const w = mostDays(p.widgets);
  if (w) return { day: w, from: "widget" };
  if (isIsoDay(p.made)) return { day: p.made, from: "made" };
  const n = dayInName(p.name, p.today);
  if (n) return { day: isoDay(n), from: "name" };
  return { day: p.saved, from: "saved" };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "Sat 14 Nov 2026" for "2026-11-14". */
export function shortDay(iso: string): string {
  const d = parseDay(iso);
  if (!d) return iso;
  const weekday = new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay();
  return `${WEEKDAYS[weekday]} ${d.day} ${MONTHS[d.month - 1]} ${d.year}`;
}
