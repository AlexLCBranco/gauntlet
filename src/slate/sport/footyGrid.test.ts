import { describe, expect, it } from "vitest";

import { footyGrid } from "./footyGrid";

const CARD = 561;
const NBA = (cols: number, w = 509) => cols * (w - 1) + 1;

describe("GT-165: the football cards of a Combined Slate", () => {
  it("stand three across under two and three columns of NBA cards, and with the NBA's notes on show", () => {
    for (const width of [NBA(2), NBA(3), NBA(2, 825), NBA(3, 825)]) {
      const g = footyGrid(width, 8, CARD, true);
      expect(g.across).toBe(3);
      // three cells sharing their borders are exactly as wide as the Slate
      expect(3 * (g.cell - 1) + 1).toBeCloseTo(width, 5);
      expect(g.card * g.zoom).toBeCloseTo(g.cell, 5);
    }
  });
  it("keep a third of the width when there are only one or two", () => {
    expect(footyGrid(NBA(3), 1, CARD, true)).toEqual(footyGrid(NBA(3), 9, CARD, true));
  });
  it("are never drawn too small to read: one under the other in one NBA column", () => {
    expect(footyGrid(NBA(1), 5, CARD, true)).toMatchObject({ across: 1, cell: 509 });
  });
  it("fill a wider cell at their own size, and shrink in a narrower one", () => {
    expect(footyGrid(NBA(3, 825), 3, CARD, true)).toMatchObject({ zoom: 1, card: 825 });
    const small = footyGrid(NBA(3), 3, CARD, true);
    expect(small.card).toBe(CARD);
    expect(small.zoom).toBeCloseTo(509 / CARD, 5);
  });
  it("fill the width on a day with no NBA game and fewer than three matches", () => {
    expect(footyGrid(NBA(2), 2, CARD, false)).toMatchObject({ across: 2, cell: 509 });
    expect(footyGrid(NBA(1), 1, CARD, false)).toMatchObject({ across: 1, cell: 509 });
  });
});
