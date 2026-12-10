import { describe, expect, it } from "vitest";

import { asLastRow, colsFor, lastRowCount, lastRowShift } from "./columns";

describe("GT-34: a Slate's columns", () => {
  it("draws the columns asked for, never more than there are cards", () => {
    expect(colsFor(3, 13)).toBe(3);
    expect(colsFor(1, 13)).toBe(1);
    expect(colsFor(3, 2)).toBe(2);
    expect(colsFor(2, 1)).toBe(1);
    expect(colsFor(3, 0)).toBe(1);
    // an old or broken value: 2, the start value
    expect(colsFor(7, 13)).toBe(2);
    expect(colsFor(Number.NaN, 13)).toBe(2);
  });
  it("knows when the last row is not full", () => {
    expect(lastRowCount(8, 3)).toBe(2);
    expect(lastRowCount(13, 2)).toBe(1);
    expect(lastRowCount(9, 3)).toBe(0);
    expect(lastRowCount(13, 1)).toBe(0);
    expect(lastRowCount(2, 3)).toBe(0); // 2 cards in 3 columns: 2 columns, full
    expect(lastRowCount(0, 3)).toBe(0);
  });
  it("puts the last row left, in the middle or right", () => {
    // 8 games in 3 columns of 500 px: 2 cards in the last row, one column empty
    expect(lastRowShift(8, 3, "left", 500)).toBe(0);
    expect(lastRowShift(8, 3, "middle", 500)).toBe(250);
    expect(lastRowShift(8, 3, "right", 500)).toBe(500);
    // 7 in 3: 1 card, two columns empty
    expect(lastRowShift(7, 3, "middle", 500)).toBe(500);
    expect(lastRowShift(7, 3, "right", 500)).toBe(1000);
    // a full last row never moves
    expect(lastRowShift(9, 3, "right", 500)).toBe(0);
  });
  it("reads a saved last-row place, left when unknown", () => {
    expect(asLastRow("middle")).toBe("middle");
    expect(asLastRow("up")).toBe("left");
    expect(asLastRow(undefined)).toBe("left");
  });
});
