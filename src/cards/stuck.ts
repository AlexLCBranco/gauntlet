/* The maths of a thing stuck to a card (GT-19; stick.ts): pure, so it is
   unit-tested without the whiteboard. */

/** Where a thing sits on its card, kept in the thing's `meta`. */
export interface StuckOn {
  /** The card's id (Boardkit's): the same in a list, on another board and
      on the page, so the thing finds its card wherever it goes. */
  readonly card: string;
  /** From the card's top-left corner to the thing's, in page units... */
  readonly dx: number;
  readonly dy: number;
  /** ...at this size of the card (its board's scale, or its own). */
  readonly s: number;
}

/** A card as a thing sees it: its top-left corner on the page and its size. */
export interface CardFrame {
  readonly x: number;
  readonly y: number;
  readonly s: number;
}

export const KEY = "gcOn";
/** The card's size changed by more than this (0.5%): the thing is scaled. */
const SCALE_SLACK = 0.005;
/** A thing this close (page units) to where it should be is left. */
export const NEAR = 0.01;

/** What `shape` is stuck on, if anything. */
export function stuckOn(shape: { readonly meta?: unknown } | undefined | null): StuckOn | null {
  const on = (shape?.meta as Record<string, unknown> | undefined)?.[KEY] as Partial<StuckOn> | undefined;
  if (!on || typeof on.card !== "string" || !on.card) return null;
  if (![on.dx, on.dy, on.s].every((n) => typeof n === "number" && Number.isFinite(n)) || !(on.s! > 0)) return null;
  return on as StuckOn;
}

/** Where a thing stuck with `on` belongs now that its card is at `card`,
    and by how much it is scaled (1: not at all). Pure; tested in
    cards.test.ts. */
export function followTo(on: StuckOn, card: CardFrame): { readonly x: number; readonly y: number; readonly k: number } {
  const ratio = card.s / on.s;
  const k = Math.abs(ratio - 1) > SCALE_SLACK ? ratio : 1;
  return { x: card.x + on.dx * k, y: card.y + on.dy * k, k };
}

/** How a thing at (`x`, `y`) sits on the card `cardId` at `card`. Pure. */
export function stuckAt(x: number, y: number, cardId: string, card: CardFrame): StuckOn {
  return { card: cardId, dx: x - card.x, dy: y - card.y, s: card.s };
}
