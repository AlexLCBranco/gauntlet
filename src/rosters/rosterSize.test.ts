import { describe, expect, it } from "vitest";

import { freeSpot } from "../pages/freeSpot";
import { autoSize, guessSize, NEW_W, scaleIn } from "./rosterSize";

const page = { x: 0, y: 0, w: 1920, h: 950 };
const most = { w: NEW_W, h: 880 };

describe("GT-143: the size of a Rosters widget", () => {
  const two = guessSize({ lines: 17, out: 1 }, { lines: 13, out: 4 });
  it("is as tall as the longer list, whoever is out on the other", () => {
    expect(two).toEqual({ w: 345, h: 429 });
    expect(guessSize({ lines: 13, out: 4 }, { lines: 17, out: 1 })).toEqual(two);
    expect(guessSize({ lines: 17, out: 1 }, { lines: 13, out: 0 })).toEqual(two);
    // nobody out on the longer list: no line and no "Stats without…" under it
    expect(guessSize({ lines: 17, out: 0 }, { lines: 13, out: 4 }).h).toBe(399);
  });
  it("is 555 wide, and as tall as that makes it", () => {
    const s = autoSize(two, most);
    expect([s.w, Math.round(s.h)]).toEqual([555, 690]);
    expect(autoSize({ w: 345, h: 389 }, most).h).toBeLessThan(s.h);
  });
  it("too long for the page: smaller as a whole, never taller than the page", () => {
    const s = autoSize({ w: 345, h: 900 }, most);
    expect(s.h).toBe(880);
    expect(s.w / s.h).toBeCloseTo(345 / 900);
  });
  it("sized by hand: the content fits in the box, by its width or by its height", () => {
    expect(scaleIn({ w: 300, h: 400 }, { w: 600, h: 900 })).toBe(2);
    expect(scaleIn({ w: 300, h: 500 }, { w: 600, h: 800 })).toBe(1.6);
  });
});

describe("GT-143: where a new Rosters widget stands", () => {
  const start = { x: 8, y: 56 };
  const size = { w: 555, h: 690 };
  it("at the top left; beside what is there; under a Slate as wide as the page", () => {
    expect(freeSpot(size, start, [], page)).toEqual(start);
    expect(freeSpot(size, start, [{ x: 8, y: 56, w: 555, h: 690 }], page)).toEqual({ x: 579, y: 56 });
    expect(freeSpot(size, start, [{ x: 8, y: 56, w: 555, h: 690 }, { x: 600, y: 300, w: 200, h: 100 }], page)).toEqual({ x: 816, y: 56 });
    expect(freeSpot(size, start, [{ x: 0, y: 56, w: 1920, h: 800 }], page)).toEqual({ x: 8, y: 872 });
  });
});
