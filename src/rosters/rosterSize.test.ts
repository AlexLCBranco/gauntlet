import { describe, expect, it } from "vitest";

import { freeSpot } from "../pages/freeSpot";
import { autoSize, guessSize, keepWidth, nameThatFits, NEW_W, scaleIn } from "./rosterSize";

const page = { x: 0, y: 0, w: 1920, h: 950 };
const most = { w: NEW_W, h: 880 };

describe("GT-143: the size of a Rosters widget", () => {
  const two = guessSize(17, 13);
  it("is as tall as the longer list, whoever is out", () => {
    expect(two).toEqual({ w: 448, h: 463 });
    expect(guessSize(13, 17)).toEqual(two);
  });
  it("is 555 wide, and as tall as that makes it", () => {
    const s = autoSize(two, most);
    expect([s.w, Math.round(s.h)]).toEqual([555, 574]);
    expect(autoSize({ w: 448, h: 389 }, most).h).toBeLessThan(s.h);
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

describe("GT-149: the width never changes by itself", () => {
  it("a line more: as wide, only taller, also when that is longer than the page", () => {
    expect(keepWidth({ w: 400, h: 500 }, 600)).toEqual({ scale: 1.5, w: 600, h: 750 });
    expect(keepWidth({ w: 448, h: 2000 }, 448)).toEqual({ scale: 1, w: 448, h: 2000 });
  });
  it("a name too long for its place is written shorter before it is cut", () => {
    const letters = (t: string) => t.length;
    const shai = { name: "Gilgeous-Alexander", full: "Shai Gilgeous-Alexander" };
    expect([23, 22, 18, 17, 5].map((room) => nameThatFits(shai, true, room, letters))).toEqual(["Shai Gilgeous-Alexander", "S. Gilgeous-Alexander", "Gilgeous-Alexander", "Gilgeous-A.", "Gilgeous-A."]);
    expect([18, 17].map((room) => nameThatFits(shai, false, room, letters))).toEqual(["Gilgeous-Alexander", "Gilgeous-A."]);
    expect(nameThatFits({ name: "Antetokounmpo", full: "Giannis Antetokounmpo" }, false, 5, letters)).toBe("Antetokounmpo");
    expect(nameThatFits({ name: "Nene", full: "Nene" }, true, 5, letters)).toBe("Nene");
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
