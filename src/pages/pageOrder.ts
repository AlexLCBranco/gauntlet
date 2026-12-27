// Pure, no DOM, no tldraw; tested in pageOrder.test.ts. GT-107: a page dragged to another place in the Pages list.
// The names: only on a game's or a ladder's board since GT-139 (the whiteboard's own list: dayOrder.ts).

/** A page as the list has it: `came` = meta `came`, its number in the order the pages came to the whiteboard (none until a page is moved). */
export interface ListedPage {
  readonly id: string;
  readonly name: string;
  readonly came?: unknown;
}

const OWN_NAME = /^Page \d+$/;
const isCame = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/**
 * The names that change when the pages go from `before` to `after` (the same pages): a page still called "Page 2" by
 * the whiteboard is called by its place, so those names stay where they were in the list and the pages move under
 * them. A name the owner typed goes with its page.
 */
export function namesAfterMove(before: readonly ListedPage[], after: readonly ListedPage[]): Map<string, string> {
  const names = before.filter((p) => OWN_NAME.test(p.name)).map((p) => p.name);
  const out = new Map<string, string>();
  let i = 0;
  for (const p of after) {
    if (!OWN_NAME.test(p.name)) continue;
    const name = names[i++]!;
    if (name !== p.name) out.set(p.id, name);
  }
  return out;
}

/** The pages, the one that came to the whiteboard first in front: by `came`; those without one first, as listed. */
export function byArrival<T extends { readonly came?: unknown }>(pages: readonly T[]): T[] {
  const at = (p: T) => (isCame(p.came) ? p.came : -Infinity);
  return [...pages].sort((a, b) => (at(a) === at(b) ? 0 : at(a) - at(b)));
}

/** The `came` a page added now gets: after all the others; undefined while no page was ever moved (the list says it). */
export function nextCame(pages: readonly { readonly came?: unknown }[]): number | undefined {
  const all = pages.map((p) => p.came).filter(isCame);
  return all.length ? Math.max(...all) + 1 : undefined;
}
