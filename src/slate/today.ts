// Pure, no calendarkit; tested in today.test.ts.

/** The owner's time zone (2026-10-31): "today" for a new Slate widget and
    the tip-off times on its cards. */
export const SLATE_TIME_ZONE = "America/Sao_Paulo";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The date (YYYY-MM-DD) it is at `now` in `timeZone`: what a Slate widget
    inserted then is pinned to. The same rule as calendarkit's Slate
    (`localDate`): the local calendar date, not the NBA's Eastern one. */
export function slateToday(now: number = Date.now(), timeZone: string = SLATE_TIME_ZONE): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** The hour a Slate day starts in São Paulo (owner's rule, 2026-11-21): a
    game that starts before 05:00 counts for the day before. */
export const SLATE_DAY_START_HOUR = 5;

/** The Slate day (YYYY-MM-DD) of an instant, for the Football and Combined
    Slates (GT-14, GT-21): São Paulo's calendar day, with 00:00 to 04:59
    counted for the day before. The same rule as footykit's `slateDayOf`. */
export function slateDayOf(instant: number = Date.now()): string {
  return slateToday(instant - SLATE_DAY_START_HOUR * 3_600_000);
}

export const isSlateDate =(s: unknown): s is string => typeof s === "string" && DAY.test(s);

/** "Sat, Oct 31, 2026": the date as the widget's placeholders show it. */
export function slateDateLabel(date: string): string {
  if (!isSlateDate(date)) return date;
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(new Date(`${date}T12:00:00Z`));
}

/** The night before (`dir` -1) or after (+1) `date`, as calendarkit's
    Slate steps with ← / →: every calendar day, game-less days included,
    kept within the season (`first`..`last`, the schedule's first and last
    game days) when known. Slate step 3 (owner, 2026-10-31 / speed session
    Part 4). */
export function stepSlateDate(date: string, dir: -1 | 1, first?: string, last?: string): string {
  if (!isSlateDate(date)) return date;
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dir);
  let next = d.toISOString().slice(0, 10);
  if (first && next < first) next = dir > 0 ? first : date < first ? date : first;
  if (last && next > last) next = dir < 0 ? last : date > last ? date : last;
  return next;
}
