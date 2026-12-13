// Pure, no DOM, no tldraw; tested in flip.test.ts.
//
// GT-46 (owner, 2026-12-11): Saved boards opens on the newest board and ← →
// flips day by day. The boards stand in a row, oldest first: by their day
// (GT-43), then, on one day, in the whiteboard's page order, then by when
// they were saved. "1 of 2" counts the pages of one day.

import { listedDay, type ListedBoard } from "./list";

type Flippable = Pick<ListedBoard, "day" | "savedAt" | "order">;

/** Oldest day first; on one day, the whiteboard's page order, then the first saved first. */
export function dayOrder<T extends Flippable>(boards: readonly T[]): T[] {
  return [...boards].sort((a, b) => {
    const da = listedDay(a);
    const db = listedDay(b);
    if (da !== db) return da < db ? -1 : 1;
    const oa = a.order ?? "";
    const ob = b.order ?? "";
    if (oa !== ob) return oa < ob ? -1 : 1;
    return a.savedAt < b.savedAt ? -1 : a.savedAt > b.savedAt ? 1 : 0;
  });
}

/** Where board `i` of a list in day order stands on its day: its day, and "n of how many" (1 of 1 when it is alone). */
export function dayPlace(list: readonly Flippable[], i: number): { day: string; n: number; of: number } {
  const day = listedDay(list[i]!);
  let first = i;
  while (first > 0 && listedDay(list[first - 1]!) === day) first -= 1;
  let of = 0;
  for (let k = first; k < list.length && listedDay(list[k]!) === day; k++) of += 1;
  return { day, n: i - first + 1, of };
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Sat 14 Nov 2026" for "2026-11-14". */
export function shortDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${WEEKDAYS[new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay()]} ${d} ${MONTHS[m! - 1]} ${y}`;
}

/** "14 Nov" for "2026-11-14". */
export function dayAndMonth(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m! - 1]}`;
}

/** The title of board `i`: "Sat 14 Nov 2026", or "Sat 14 Nov · 1 of 2" when its day has more than one page. */
export function dayTitle(list: readonly Flippable[], i: number): string {
  const { day, n, of } = dayPlace(list, i);
  if (of < 2) return shortDay(day);
  return `${shortDay(day).replace(/ \d{4}$/, "")} · ${n} of ${of}`;
}
