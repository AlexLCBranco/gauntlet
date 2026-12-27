import { describe, expect, it } from "vitest";

import { freeSpot } from "./freeSpot";

const page = { x: 0, y: 0, w: 1600, h: 900 };
const start = { x: 228, y: 60 };
const size = { w: 340, h: 440 };

describe("a free place on the page", () => {
  it("the start itself when nothing is there", () => {
    expect(freeSpot(size, start, [], page)).toEqual(start);
    expect(freeSpot(size, start, [{ x: 900, y: 60, w: 100, h: 100 }], page)).toEqual(start);
  });
  it("beside what is there, or under it when the page is not wide enough", () => {
    expect(freeSpot(size, start, [{ x: 228, y: 60, w: 300, h: 100 }], page)).toEqual({ x: 544, y: 60 });
    expect(freeSpot(size, start, [{ x: 228, y: 60, w: 1300, h: 100 }], page)).toEqual({ x: 228, y: 176 });
  });
  it("a full page: under everything", () => {
    expect(freeSpot(size, start, [{ x: 0, y: 0, w: 1600, h: 900 }], page)).toEqual({ x: 228, y: 916 });
  });
});
