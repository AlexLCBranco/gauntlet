// Pure, no DOM, no tldraw; tested in list.test.ts.
//
// GT-32 step 2: the "Saved boards" page lists every copy in the library
// (format.ts) by its day and name, newest first, with a search.

import { dayMonth } from "../archive/format";

/** One saved board in the list: what the page shows of a copy, without its content. */
export interface ListedBoard {
  /** The file's name in the library folder ("abc_1.json"). */
  readonly file: string;
  readonly page: string;
  /** The day its name says ("2026-12-08"), or null. */
  readonly day: string | null;
  readonly savedAt: string;
  /** How many things are on it. */
  readonly things: number;
  /** GT-44: its picture is in the folder. */
  readonly picture?: boolean;
  /** GT-45: the whiteboard page it is a copy of. */
  readonly pageId?: string;
  /** GT-45: its place in the whiteboard's page order (tldraw's page index). */
  readonly order?: string;
  /** GT-45: set when its day is only the day it was saved: what "Fix days" guesses from. */
  readonly fix?: { readonly widgets: readonly string[]; readonly texts: readonly string[] };
}

/** The day a board is listed under: the day its name says, else the day it was saved (in the owner's zone). */
export function listedDay(b: Pick<ListedBoard, "day" | "savedAt">, timeZone = "America/Sao_Paulo"): string {
  if (b.day) return b.day;
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(Date.parse(b.savedAt));
}

/** Newest day first; on one day, the last saved first. */
export function newestFirst<T extends Pick<ListedBoard, "day" | "savedAt">>(boards: readonly T[]): T[] {
  return [...boards].sort((a, b) => {
    const da = listedDay(a);
    const db = listedDay(b);
    if (da !== db) return da < db ? 1 : -1;
    return a.savedAt < b.savedAt ? 1 : a.savedAt > b.savedAt ? -1 : 0;
  });
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "Tuesday 8 December 2026" for "2026-12-08". */
export function longDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${WEEKDAYS[weekday]} ${d} ${MONTHS[m - 1]} ${y}`;
}

/** Whether a board matches the search: every word is in its name or its day (written "2026-12-08", "8/12" or "Tuesday 8 December 2026"). */
export function matches(b: Pick<ListedBoard, "page" | "day" | "savedAt">, search: string): boolean {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const day = listedDay(b);
  const [, m, d] = day.split("-").map(Number);
  const text = `${b.page} ${day} ${d}/${m} ${longDay(day)} ${dayMonth(b.savedAt)}`.toLowerCase();
  return words.every((w) => text.includes(w));
}
