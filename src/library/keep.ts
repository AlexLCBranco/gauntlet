// Pure but for localStorage; tested in keep.test.ts.
//
// GT-32 step 5 (owner, 2026-12-08: "i have 26 pages currently so put 30
// right now so it doesnt glitch"): the whiteboard keeps its newest pages.
// GT-51 (owner, 2026-12-11): 7, not 30: today and the last few days; the
// number this browser saved is set to 7 once, then it is his to change.
// Only when there are more do the oldest leave it, on their own, each one
// only once its copy in the library is checked and up to date (step 1). The
// number is a setting (the "Saved boards" page), and a page kept with "Keep
// this page in the whiteboard" (its meta `keep`) never leaves. "Oldest" is
// the order the pages came in: the page list's, or once a page was moved in
// it (GT-107) their meta `came`; a page put back (step 4) becomes the last.

/** localStorage: how many pages the whiteboard keeps (this browser). */
export const KEEP_KEY = "gauntlet:library:keep";
export const DEFAULT_KEEP = 7;
/** localStorage: set once the saved number was moved to 7 (GT-51). */
export const KEEP_SEVEN = "gauntlet:library:keep-7";
/** GT-51: "Move to Saved boards" in the whiteboard's menu asks the library for it (detail: the page id). */
export const MOVE_PAGE_EVENT = "gauntlet:move-page";

type Store = Pick<Storage, "getItem" | "setItem">;

/** GT-51: once per browser, the number saved (30 until then) becomes 7. After that, the owner's own choice stays. */
export function keepOnceTo7(storage: Store): void {
  if (storage.getItem(KEEP_SEVEN)) return;
  storage.setItem(KEEP_KEY, String(DEFAULT_KEEP));
  storage.setItem(KEEP_SEVEN, "1");
}
/** Sent on this page when the number changes (other tabs get a storage event). */
export const KEEP_CHANGED = "gauntlet:library-keep-changed";

export function readKeep(storage: Store = localStorage): number {
  try {
    keepOnceTo7(storage);
    const n = Number(storage.getItem(KEEP_KEY));
    return Number.isInteger(n) && n >= 1 ? n : DEFAULT_KEEP;
  } catch {
    return DEFAULT_KEEP;
  }
}

export function writeKeep(n: number): void {
  if (!Number.isInteger(n) || n < 1) return;
  try {
    localStorage.setItem(KEEP_KEY, String(n));
  } catch {
    // Storage full: the number stays as it was.
  }
  window.dispatchEvent(new Event(KEEP_CHANGED));
}

export interface PageForKeep {
  readonly id: string;
  /** Kept with "Keep this page in the whiteboard". */
  readonly pinned: boolean;
  /** GT-153, GT-163: a day's Extras or sport board: the page it was made from (src/pages/extras.ts `madeFrom`). They leave together. */
  readonly with?: unknown;
}

/** GT-153, GT-163: page `id` and what moves with it: a day's board, its sport boards and its Extras, in the order of `pages`. */
export function together<T extends { readonly id: string; readonly with?: unknown }>(pages: readonly T[], id: string): T[] {
  const of = (p: T) => (pages.some((x) => x.id === p.with) ? p.with : p.id);
  const me = pages.find((p) => p.id === id);
  return me ? pages.filter((p) => of(p) === of(me)) : [];
}

/**
 * Which pages leave the whiteboard now, and which should but wait for a
 * checked copy. With more pages than `keep`, the oldest pages past the
 * number (`pages`: the oldest first; a kept page and the page shown now don't count as
 * leaving: they are skipped) leave, each only when `copyReady` says its copy
 * is checked and up to date. A page that waits is never replaced by a newer
 * one. A day's board, its sport boards (GT-163) and its Extras (GT-153) count as they are, a page each, but
 * leave, wait or stay as one, as old as the oldest of them.
 */
export function pagesToLeave(pages: readonly PageForKeep[], keep: number, shownNow: string, copyReady: (id: string) => boolean): { leave: string[]; waiting: string[] } {
  let over = pages.length - keep;
  const leave: string[] = [];
  const waiting: string[] = [];
  const seen = new Set<string>();
  for (const p of pages) {
    if (over <= 0) break;
    if (seen.has(p.id)) continue;
    const all = together(pages, p.id);
    for (const x of all) seen.add(x.id);
    if (all.some((x) => x.pinned || x.id === shownNow)) continue;
    over -= all.length;
    (all.every((x) => copyReady(x.id)) ? leave : waiting).push(...all.map((x) => x.id));
  }
  return { leave, waiting };
}
