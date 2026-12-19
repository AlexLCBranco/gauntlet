// Pure, no DOM, no tldraw; tested in flip.test.ts.
//
// GT-46 (owner, 2026-12-11): in Saved boards ← → flips day by day. The boards stand in a row, oldest first: by their day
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

// GT-49 (owner, 2026-12-11): a link for each day. "/library/?date=2026-11-14" opens that day's board (its first
// page; "&page=2" the second); the address follows the flips, so Back and bookmarks work.

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const realIso = (s: string): boolean => {
  const m = ISO.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return mo >= 1 && mo <= 12 && d >= 1 && d <= new Date(Date.UTC(y, mo, 0)).getUTCDate();
};
const dayNumber = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;

/** The address of board `i` ("?date=2026-11-14", "&page=2" for a day's second page). */
export function dayAddress(list: readonly Flippable[], i: number): string {
  const { day, n } = dayPlace(list, i);
  return n > 1 ? `?date=${day}&page=${n}` : `?date=${day}`;
}

/**
 * The board an address asks for, in a list in day order (oldest first): "?date=" (and "&page="), else "?open=<file>"
 * (older links). Neither, or a file that is gone: null, the page where you pick a board (GT-75). A day with no board:
 * the closest day (the older one on a tie), and a note.
 */
export function fromAddress<T extends Flippable & { readonly file: string }>(list: readonly T[], search: string): { index: number; note: string | null } | null {
  const newest = list.length - 1;
  const q = new URLSearchParams(search);
  const date = q.get("date");
  if (date !== null) {
    const want = date.trim();
    if (!realIso(want)) return { index: newest, note: `No board on "${want.slice(0, 40)}". Showing the newest board.` };
    let best = -1;
    for (let i = 0; i < list.length; i++) {
      const d = listedDay(list[i]!);
      if (d === want) {
        const page = Math.max(1, Math.floor(Number(q.get("page")) || 1));
        const { of } = dayPlace(list, i);
        return { index: i + Math.min(page, of) - 1, note: null };
      }
      const gap = Math.abs(dayNumber(d) - dayNumber(want));
      // The older wins a tie: it comes first in the list, and a later one must be strictly closer.
      if (best < 0 || gap < Math.abs(dayNumber(listedDay(list[best]!)) - dayNumber(want))) best = i;
    }
    if (best < 0) return { index: newest, note: null };
    // The closest day's first page.
    while (best > 0 && listedDay(list[best - 1]!) === listedDay(list[best]!)) best -= 1;
    return { index: best, note: `No board on ${dayAndMonth(want)}. Showing ${dayAndMonth(listedDay(list[best]!))}.` };
  }
  const open = q.get("open");
  const at = open ? list.findIndex((b) => b.file === open) : -1;
  return at >= 0 ? { index: at, note: null } : null;
}
