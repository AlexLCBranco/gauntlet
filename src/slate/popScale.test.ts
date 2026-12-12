import { describe, expect, it } from "vitest";

import { POP_SCALE_FLOOR, popScaleFor } from "./popScale";

describe("GT-39 popScaleFor", () => {
  it("is the widget's scale times the whiteboard's zoom", () => {
    expect(popScaleFor(1, 1)).toBe(1);
    expect(popScaleFor(0.6, 1)).toBe(0.6);
    expect(popScaleFor(1.5, 1)).toBe(1.5);
    expect(popScaleFor(0.8, 1.5)).toBe(1.2);
  });
  it("stops shrinking at half size (owner, 2026-12-12)", () => {
    expect(POP_SCALE_FLOOR).toBe(0.5);
    expect(popScaleFor(0.2, 1)).toBe(0.5);
    expect(popScaleFor(0.5, 0.5)).toBe(0.5);
  });
  it("a widget not sized yet (scale 0) counts as 1", () => {
    expect(popScaleFor(0, 1)).toBe(1);
  });
});
