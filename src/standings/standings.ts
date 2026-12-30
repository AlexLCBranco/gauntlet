// Pure, no DOM, no tldraw; tested in standings.test.ts. GT-152: the days and words of the Standings widget.

import { standingsOn, type DatedStandings } from "calendarkit/src/data/standings";
import type { CalendarData } from "calendarkit/src/data/model";

import { shortDayNoYear } from "../pages/pageDay";

/** The widget at 100%: always this big, whatever the table says, so it never changes size by itself (standings.css). */
export const NATURAL = { w: 1240, h: 656 } as const;

export const dayBefore = (day: string): string => new Date(Date.parse(`${day}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

/** CalendarKit's own table as it stood before the games of `day`: at the end of the day before. */
export const tableBefore = (data: CalendarData, day: string): DatedStandings => standingsOn(data, dayBefore(day));

/** What stands over the tables. `day` null: today's. `through`: the last day with a game that counts, if any. */
export function headWords(day: string | null, today: string, through: string | null | undefined): { readonly title: string; readonly counts: string } {
  return {
    title: day ? `Before the games of ${shortDayNoYear(day)}` : `Today's standings (${shortDayNoYear(today)})`,
    counts: through ? `Counts every game up to ${shortDayNoYear(through)}` : "No games played yet",
  };
}
