import { describe, expect, it } from "vitest";

import { BAR_GAP, placeBar } from "./barPlace";

const view = { w: 1600, h: 1000 };
const bar = { w: 300, h: 40 };

describe("GT-102: where the text bar goes", () => {
  it("above the whole box, in its middle", () => {
    expect(placeBar({ x: 600, y: 400, w: 400, h: 120 }, bar, view, [], 460)).toEqual({ x: 650, y: 400 - BAR_GAP - 40 });
  });
  it("below when there is no room above, or the tools are there", () => {
    expect(placeBar({ x: 600, y: 30, w: 400, h: 120 }, bar, view, [], 60)).toEqual({ x: 650, y: 150 + BAR_GAP });
    expect(placeBar({ x: 600, y: 80, w: 400, h: 120 }, bar, view, [{ x: 500, y: 10, w: 600, h: 48 }], 100)).toEqual({ x: 650, y: 200 + BAR_GAP });
  });
  it("beside a box as tall as the view", () => {
    expect(placeBar({ x: 600, y: -10, w: 400, h: 1100 }, bar, view, [], 500)?.x).toBe(1000 + BAR_GAP);
    expect(placeBar({ x: 1000, y: -10, w: 590, h: 1100 }, bar, view, [], 500)?.x).toBe(1000 - BAR_GAP - 300);
  });
  it("at the edge farther from the words when the box fills the view", () => {
    const all = { x: -10, y: -10, w: 1700, h: 1100 };
    expect(placeBar(all, bar, view, [], 900)?.y).toBe(8);
    expect(placeBar(all, bar, view, [], 100)?.y).toBe(952);
  });
  it("stays inside the view, and is not shown for a box out of view", () => {
    expect(placeBar({ x: 0, y: 400, w: 60, h: 30 }, bar, view, [], 410)?.x).toBe(8);
    expect(placeBar({ x: 600, y: 1200, w: 60, h: 30 }, bar, view, [], 1210)).toBeNull();
  });
});
