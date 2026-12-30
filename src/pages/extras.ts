// Pure, no DOM, no tldraw; tested in extras.test.ts.
//
// GT-153: a day's board can have one more page, "Tue 29 Dec · Extras", made by a button the first time it is asked for.
// It is a page like any other; its meta `extras` is the id of the page it was made from.
// GT-162: so are its sport boards, "Tue 29 Dec · NBA": meta `sport`, and `sportOf` the id of the page it was made from.

import { isSport, SPORT_NAMES, type Sport } from "./daySports";
import { shortDayNoYear } from "./pageDay";

export interface PageOfDay {
  readonly id: string;
  readonly day: string;
  /** Meta `extras`: the page it is the Extras of; none on any other page. */
  readonly extras?: unknown;
  /** Meta `sport` and `sportOf`: which sport's board it is, and of which page; none on any other page. */
  readonly sport?: unknown;
  readonly sportOf?: unknown;
}

/** What a page's meta says of this. */
export const pageOfDay = (id: string, day: string, meta: { readonly extras?: unknown; readonly sport?: unknown; readonly sportOf?: unknown } | undefined): PageOfDay => ({ id, day, extras: meta?.extras, sport: meta?.sport, sportOf: meta?.sportOf });

/** The page this one was made from by a day's board (its Extras, a sport board); null: a page of its own. */
export const madeFrom = (p: { readonly extras?: unknown; readonly sportOf?: unknown } | undefined): string | null =>
  typeof p?.extras === "string" ? p.extras : typeof p?.sportOf === "string" ? p.sportOf : null;

export const isExtras = (p: { readonly extras?: unknown }): p is { readonly extras: string } => typeof p.extras === "string";

export const extrasName = (day: string): string => `${shortDayNoYear(day)} · Extras`;
export const sportPageName = (day: string, sport: Sport): string => `${shortDayNoYear(day)} · ${SPORT_NAMES[sport]}`;

/** The sport whose board a page is; null: none's. */
export const sportOfPage = (p: PageOfDay | undefined): Sport | null => (p && madeFrom(p) !== null && isSport(p.sport) ? p.sport : null);

/** The sport's board of a day; null: none was made yet. */
export const sportPageOf = (pages: readonly PageOfDay[], day: string, sport: Sport): string | null => pages.find((p) => p.day === day && sportOfPage(p) === sport)?.id ?? null;

/** The Extras of the day of page `id`; null: none was made yet. */
export function extrasOf(pages: readonly PageOfDay[], id: string): string | null {
  const day = pages.find((p) => p.id === id)?.day;
  return pages.find((p) => p.day === day && isExtras(p))?.id ?? null;
}

/** Where "Back to the day" goes from an Extras or a sport board: the page it was made from, else its day's first page; null: the day has no other page. */
export function dayPageOf(pages: readonly PageOfDay[], id: string): string | null {
  const me = pages.find((p) => p.id === id);
  const day = pages.filter((p) => p.day === me?.day && madeFrom(p) === null);
  return (day.find((p) => p.id === madeFrom(me)) ?? day[0])?.id ?? null;
}
