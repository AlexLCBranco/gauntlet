// Pure, no DOM, no tldraw; tested in extras.test.ts.
//
// GT-153: a day's board can have one more page, "Tue 29 Dec · Extras", made by a button the first time it is asked for.
// It is a page like any other; its meta `extras` is the id of the page it was made from.

import { shortDayNoYear } from "./pageDay";

export interface PageOfDay {
  readonly id: string;
  readonly day: string;
  /** Meta `extras`: the page it is the Extras of; none on any other page. */
  readonly extras?: unknown;
}

export const isExtras = (p: { readonly extras?: unknown }): p is { readonly extras: string } => typeof p.extras === "string";

export const extrasName = (day: string): string => `${shortDayNoYear(day)} · Extras`;

/** The Extras of the day of page `id`; null: none was made yet. */
export function extrasOf(pages: readonly PageOfDay[], id: string): string | null {
  const day = pages.find((p) => p.id === id)?.day;
  return pages.find((p) => p.day === day && isExtras(p))?.id ?? null;
}

/** Where "Back to the day" goes from an Extras: the page it was made from, else its day's first page; null: the day has no other page. */
export function dayPageOf(pages: readonly PageOfDay[], id: string): string | null {
  const me = pages.find((p) => p.id === id);
  const day = pages.filter((p) => p.day === me?.day && !isExtras(p));
  return (day.find((p) => p.id === me?.extras) ?? day[0])?.id ?? null;
}
