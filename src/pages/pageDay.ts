// Pure, no DOM, no tldraw; tested in pageDay.test.ts.
//
// GT-43 (owner, 2026-12-11): every page knows the day it is about, not the
// day it was saved. The day is picked in this order:
//   1. the day set by hand (page meta `day`, "Change day" on the whiteboard);
//   2. the day of its Slates and Bets widgets (if they differ, the day most
//      of them have; a tie: the earliest); with none, the day of its NBA Cup
//      tables pasted from CalendarKit (GT-56);
//   3. the day the page was made (page meta `made`, kept from now on); a
//      page made right after a page with a day by hand or by widget starts
//      with that page's day instead (GT-56: usually a second page of it);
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

/**
 * GT-56: a picture that knows its day: the NBA Cup table pasted from CalendarKit's "Copy as image" (CK-76) keeps
 * the table's day in its meta (`day`, set by pictureDay.ts). It counts like a Slate, but Slates and Bets win.
 */
export const PICTURE_DAY_TYPES: readonly string[] = ["image"];

/**
 * The days of the page's Slates and Bets widgets, one per widget (repeats kept: they count as votes).
 * A page with none: the days of its pictures that know their day (GT-56, the NBA Cup table).
 */
export function widgetDays(shapes: readonly { readonly type: string; readonly props?: unknown; readonly meta?: unknown }[]): string[] {
  const out: string[] = [];
  const pictures: string[] = [];
  for (const s of shapes) {
    if (DAY_WIDGET_TYPES.includes(s.type)) {
      const date = (s.props as { date?: unknown } | undefined)?.date;
      if (isIsoDay(date)) out.push(date);
    } else if (PICTURE_DAY_TYPES.includes(s.type)) {
      const day = (s.meta as { day?: unknown } | undefined)?.day;
      if (isIsoDay(day)) pictures.push(day);
    }
  }
  return out.length ? out : pictures;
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

/**
 * GT-56: the day a new page starts with (its meta `made`). Made right after a page whose day is set by hand or by
 * its widgets: that day (it is usually a second page for the same day). Otherwise: today.
 */
export function startDay(before: { readonly day: string; readonly from: DayFrom } | null, today: string): string {
  return before && (before.from === "hand" || before.from === "widget") ? before.day : today;
}

/** A page of the whiteboard and its day, in the list's order. */
export interface DayedPage {
  readonly id: string;
  readonly day: string;
  readonly from: DayFrom;
}

/** GT-117: which page of its day a page is: "page 2 of 2" (the first in the list is page 1). */
export function placeInDay(pages: readonly DayedPage[], id: string): { readonly n: number; readonly of: number } {
  const day = pages.find((p) => p.id === id)?.day;
  const same = pages.filter((p) => p.day === day);
  return { n: same.findIndex((p) => p.id === id) + 1, of: same.length };
}

/**
 * GT-117: the day a page is really about, or null: set by hand, by its widgets or by its name. A page that only knows
 * when it was made has one too when it stands beside such a page of the same day (its second page, made with "›").
 */
export function realDayOf(pages: readonly DayedPage[], id: string): string | null {
  const day = pages.find((p) => p.id === id)?.day;
  return pages.some((p) => p.day === day && (p.from === "hand" || p.from === "widget" || p.from === "name")) ? day! : null;
}

/** GT-117: the pages the list writes a day over: the first of every run of pages of one day. */
export function dayHeads(pages: readonly DayedPage[]): DayedPage[] {
  return pages.filter((p, i) => p.day !== pages[i - 1]?.day);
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

/** "Sat 14 Nov" for "2026-11-14". */
export const shortDayNoYear = (iso: string): string => shortDay(iso).replace(/ \d{4}$/, "");
