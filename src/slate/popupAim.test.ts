import { describe, expect, it } from "vitest";

import { distToBox, headsFor } from "./popupAim";

const pop = { left: 100, top: 100, right: 300, bottom: 200 };

describe("GT-67: aiming at an open pop-up", () => {
  it("measures how far a point is from the pop-up (0 inside)", () => {
    expect(distToBox({ x: 150, y: 150 }, pop)).toBe(0);
    expect(distToBox({ x: 150, y: 90 }, pop)).toBe(10);
    expect(distToBox({ x: 97, y: 96 }, pop)).toBe(5);
  });
  it("a move that gets closer heads for it; one that goes away, stands still or is already inside does not", () => {
    // the streak chip above the pop-up's left part, the pointer going down-right to a link on its right
    expect(headsFor({ x: 120, y: 80 }, { x: 140, y: 85 }, pop)).toBe(true);
    // sideways along its edge: a pixel of wobble is still heading for it
    expect(headsFor({ x: 120, y: 90 }, { x: 160, y: 91 }, pop)).toBe(true);
    expect(headsFor({ x: 120, y: 90 }, { x: 120, y: 70 }, pop)).toBe(false);
    expect(headsFor({ x: 120, y: 90 }, { x: 120, y: 90 }, pop)).toBe(false);
    expect(headsFor({ x: 120, y: 90 }, { x: 150, y: 150 }, pop)).toBe(false);
  });
});

describe("GT-67: where a trip starts", () => {
  it("on the chip or a hair outside it", async () => {
    const { within } = await import("./popupAim");
    const chip = { left: 10, top: 10, right: 30, bottom: 20 };
    expect(within({ x: 20, y: 15 }, chip)).toBe(true);
    expect(within({ x: 31, y: 21 }, chip)).toBe(true);
    expect(within({ x: 40, y: 15 }, chip)).toBe(false);
  });
});
