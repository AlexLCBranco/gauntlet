// Pure, no DOM, no tldraw; tested in dayOrder.test.ts.
//
// GT-139: the whiteboard's page list goes by day: one group a day, the oldest day on top, and "Page 2" is only a page's
// place inside its day. That number is worked out each time the list is drawn, never kept: the name a page has in the
// whiteboard's data ("Page 12") stays what it was, so nothing has to be renamed when a page moves (GT-140).

import { shortDay } from "./pageDay";

/** A name the whiteboard gave ("Page 12", its copy "Page 12 Copy"), not one the owner typed. */
export const isOwnName = (name: string): boolean => /^\s*page\s+\d+(\s+copy)*\s*$/i.test(name);

/** Which pages have to move so that every day's pages sit together, the oldest day first; inside a day nothing changes. */
export function orderByDay<T extends { readonly id: string; readonly day: string }>(pages: readonly T[]): { readonly order: T[]; readonly moved: ReadonlySet<string> } {
  const order = [...pages].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  // As few as possible move: the longest run of pages already in order stays where it is.
  const best = pages.map(() => 1);
  const from = pages.map(() => -1);
  let end = pages.length ? 0 : -1;
  for (let i = 0; i < pages.length; i++) {
    for (let j = 0; j < i; j++) if (pages[j]!.day <= pages[i]!.day && best[j]! + 1 > best[i]!) [best[i], from[i]] = [best[j]! + 1, j];
    if (best[i]! > best[end]!) end = i;
  }
  const moved = new Set(pages.map((p) => p.id));
  for (let i = end; i >= 0; i = from[i]!) moved.delete(pages[i]!.id);
  return { order, moved };
}

/** How the list shows a page. */
export interface ListRow {
  readonly id: string;
  /** The day written over it: the first page of a day has it. */
  readonly head: string | null;
  /** What it is called there; null: the name the owner typed. */
  readonly label: string | null;
  /** The same outside the list, where no day stands over it; null: the name the owner typed. */
  readonly full: string | null;
  /** Its place inside its day, and how many pages the day has. */
  readonly n: number;
  readonly of: number;
}

/** The list's rows, for pages already in order by day. */
export function listRows(pages: readonly { readonly id: string; readonly name: string; readonly day: string }[]): ListRow[] {
  const count = new Map<string, number>();
  for (const p of pages) count.set(p.day, (count.get(p.day) ?? 0) + 1);
  const at = new Map<string, number>();
  return pages.map(({ id, name, day }) => {
    const [n, of] = [(at.get(day) ?? 0) + 1, count.get(day)!];
    at.set(day, n);
    const words = shortDay(day);
    const own = isOwnName(name);
    // A day with one page is one line: the day itself.
    if (own && of === 1) return { id, head: null, label: words, full: words, n, of };
    return { id, head: n === 1 ? words : null, label: own ? `Page ${n}` : null, full: own ? `${words} · page ${n}` : null, n, of };
  });
}
