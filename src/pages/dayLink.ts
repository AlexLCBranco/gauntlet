import type { Editor, TLPageId } from "tldraw";

import { SPORT_PARAM } from "./dayLine";
import { madeFrom } from "./extras";

// GT-23: a link opens the page of a given day. "/?date=2026-11-24" (from
// bettracker, say) jumps to the page whose NAME has that day in it; the
// owner names each daily page with its day by hand. The whiteboard lives in
// this browser's IndexedDB, so the other site can only send the day: the
// page is found here.

export interface Day {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

const realDay = (year: number, month: number, day: number): boolean => {
  if (month < 1 || month > 12 || day < 1) return false;
  return day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
};

/** The address's day, "2026-11-24" only; null when it is not a real day. */
export function parseDay(text: string): Day | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return realDay(year, month, day) ? { year, month, day } : null;
}

/** "24/11/2026", as the owner writes a day. */
export const showDay = (d: Day): string => `${String(d.day).padStart(2, "0")}/${String(d.month).padStart(2, "0")}/${d.year}`;

// Day first, then month, always: 24/11/2026, 24/11/26, 24/11; and 2026-11-24.
// Leading zeros optional; any other text around it ("24/11 NBA").
const DMY = /(?<![\d/])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?![\d/])/g;
const ISO = /(?<![\d-])(\d{4})-(\d{1,2})-(\d{1,2})(?![\d-])/g;

/** How well a page name says this day: 2 with the right year, 1 with no year, 0 not at all. */
export function nameMatch(name: string, d: Day): 0 | 1 | 2 {
  let best: 0 | 1 | 2 = 0;
  for (const m of name.matchAll(ISO)) {
    if (Number(m[1]) === d.year && Number(m[2]) === d.month && Number(m[3]) === d.day) return 2;
  }
  for (const m of name.matchAll(DMY)) {
    if (Number(m[1]) !== d.day || Number(m[2]) !== d.month) continue;
    if (m[3] === undefined) best = 1;
    else if (Number(m[3]) === (m[3].length === 2 ? d.year % 100 : d.year)) return 2;
  }
  return best;
}

/**
 * That day's page, from the pages in list order. A name with the right year
 * wins over a name with no year; among equals, the one furthest down.
 */
export function findDayPage<T extends { readonly name: string }>(pages: readonly T[], d: Day): T | null {
  let found: T | null = null;
  let score = 0;
  for (const p of pages) {
    const s = nameMatch(p.name, d);
    if (s > 0 && s >= score) {
      found = p;
      score = s;
    }
  }
  return found;
}

/**
 * GT-43: that day's page, found by each page's own day (pageDay.ts: set by hand, its Slates, made, name, saved);
 * GT-117: with more than one, its "page 1 of 2", the first in the list. No page has that day: by name only.
 */
export function findPageForDay<T extends { readonly name: string; readonly day: string | null }>(pages: readonly T[], d: Day): T | null {
  const iso = isoDay(d);
  return pages.find((p) => p.day === iso) ?? findDayPage(pages, d);
}

/** "2026-11-24", as an address or a widget keeps a day. */
export const isoDay = (d: Day): string => `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;

/**
 * GT-27: the day a page's name says, the other way round from nameMatch: "24/11/2026", "24/11/26", "2026-11-24" or
 * "24/11", with any other words around it. A day written with its year wins over one without; the first of each
 * kind counts. With no year ("24/11") it is the 24/11 nearest to `today` ("2026-12-08"): this year's, or the
 * one just before or after. Null when the name has no real day in it.
 */
export function dayInName(name: string, today: string): Day | null {
  for (const m of name.matchAll(ISO)) {
    const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (realDay(year, month, day)) return { year, month, day };
  }
  let bare: { month: number; day: number } | null = null;
  for (const m of name.matchAll(DMY)) {
    const [day, month] = [Number(m[1]), Number(m[2])];
    if (m[3] === undefined) {
      bare ??= { month, day };
      continue;
    }
    const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    if (realDay(year, month, day)) return { year, month, day };
  }
  const now = parseDay(today);
  if (!bare || !now) return null;
  const at = Date.UTC(now.year, now.month - 1, now.day);
  let best: Day | null = null;
  let gap = Infinity;
  for (const year of [now.year - 1, now.year, now.year + 1]) {
    if (!realDay(year, bare.month, bare.day)) continue;
    const g = Math.abs(Date.UTC(year, bare.month - 1, bare.day) - at);
    if (g < gap) [best, gap] = [{ year, ...bare }, g];
  }
  return best;
}

export const DAY_LINK_EVENT = "gauntlet:day-link";
/** A button on the note (GT-51: "Undo"); pressing it closes the note. */
export interface NoteAction {
  readonly label: string;
  readonly run: () => void;
}
export interface PageNote {
  readonly text: string;
  readonly action?: NoteAction;
}
/** A miss told before the note was on screen: it picks it up when it arrives. */
let waiting: PageNote | null = null;
/** The note told last. */
let last: PageNote | null = null;
export const takeWaitingNote = (): PageNote | null => {
  const text = waiting;
  waiting = null;
  return text;
};
/** A short note at the top of the whiteboard, gone by itself (DayLinkNote.tsx); GT-32's "put back" says its outcome with it too. */
export const tellPageNote = (text: string, action?: NoteAction): void => tell(text, action);
const tell = (text: string, action?: NoteAction) => {
  last = waiting = { text, action };
  window.dispatchEvent(new CustomEvent(DAY_LINK_EVENT, { detail: text }));
};
/** Takes the note with this button away, if it is still the last one told (GT-141: what it undoes is undone already). */
export const closePageNote = (action: NoteAction): void => {
  if (last?.action !== action) return;
  last = waiting = null;
  window.dispatchEvent(new CustomEvent(DAY_LINK_EVENT));
};

/**
 * Read once, when the whiteboard has loaded and after the page kept for a
 * reload (rememberPage): the address's day wins. Found: that page is shown,
 * nothing else. Not found: a short note, and the page stays (GT-49: unless
 * that day's page has left for Saved boards, `left`: then that day opens
 * there). Either way
 * "date" leaves the address without a reload, so a later reload is as ever.
 * GT-73: "from=game" beside it is the way back from a game's board: the page the tab was on stays when it is of that
 * day, and with no page of that day the whiteboard just opens as it was (no note, no Saved boards).
 * GT-163: "sport=nba" beside it asks for that sport's board of the day; a day alone is the day's own board, never its
 * Extras or a sport's, while it has one.
 */
export function openDayLink(editor: Editor, dayOf: (id: TLPageId) => string | null = () => null, left: (iso: string) => Promise<boolean> = async () => false): void {
  let url: URL;
  try {
    url = new URL(location.href);
  } catch {
    return;
  }
  const text = url.searchParams.get("date");
  if (text === null) return;
  const back = url.searchParams.get("from") === "game";
  url.searchParams.delete("date");
  url.searchParams.delete("from");
  const sport = url.searchParams.get(SPORT_PARAM);
  url.searchParams.delete(SPORT_PARAM);
  try {
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
  } catch {
    // The address stays; the jump still happens.
  }
  const day = parseDay(text);
  if (back && day && dayOf(editor.getCurrentPageId()) === isoDay(day)) return;
  const pages = editor.getPages().map((p) => ({ id: p.id, name: p.name, day: dayOf(p.id), sport: p.meta?.sport, own: madeFrom(p.meta) === null }));
  const page = day && ((sport && pages.find((p) => p.day === isoDay(day) && !p.own && p.sport === sport)) || findPageForDay([...pages.filter((p) => p.own), ...pages.filter((p) => !p.own)], day));
  if (page) {
    if (page.id !== editor.getCurrentPageId()) editor.setCurrentPage(page.id as TLPageId);
    return;
  }
  if (back) return;
  const miss = () => tell(`No board for ${day ? showDay(day) : text.trim().slice(0, 40)}`);
  if (!day) return miss();
  // GT-49: that day's page has left the whiteboard: Saved boards opens that day.
  const iso = `${day.year}-${String(day.month).padStart(2, "0")}-${String(day.day).padStart(2, "0")}`;
  void left(iso).then(
    (gone) => (gone ? location.assign(`/library/?date=${iso}`) : miss()),
    miss,
  );
}
