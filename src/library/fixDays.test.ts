import { describe, expect, it } from "vitest";

import { guessDays, typedDay, type FixBoard } from "./fixDays";

describe("typedDay (GT-45)", () => {
  const ref = "2026-12-11";
  it("reads 14/11, 14/11/2026, 14/11/26", () => {
    expect(typedDay("14/11", ref)).toBe("2026-11-14");
    expect(typedDay("NBA 14/11/2025 night", ref)).toBe("2025-11-14");
    expect(typedDay("14/11/26", ref)).toBe("2026-11-14");
  });
  it("reads 14 Nov, 14 November 2025, 3rd Sept", () => {
    expect(typedDay("Sat 14 Nov", ref)).toBe("2026-11-14");
    expect(typedDay("14 November 2025", ref)).toBe("2025-11-14");
    expect(typedDay("3rd Sept", ref)).toBe("2026-09-03");
  });
  it("no year: the closest one not after the day it was saved", () => {
    expect(typedDay("20/12", ref)).toBe("2025-12-20");
    expect(typedDay("11/12", ref)).toBe("2026-12-11");
    expect(typedDay("2 Jan", "2027-01-05")).toBe("2027-01-02");
    expect(typedDay("30/12", "2027-01-05")).toBe("2026-12-30");
  });
  it("passes over wrong days and words that are not months", () => {
    expect(typedDay("31/02", ref)).toBeNull();
    expect(typedDay("31/02 then 14/11", ref)).toBe("2026-11-14");
    expect(typedDay("12 points", ref)).toBeNull();
    expect(typedDay("score 3/4 x 13/20", ref)).toBe("2026-04-03");
    expect(typedDay("", ref)).toBeNull();
  });
  it("the first day in the text wins", () => {
    expect(typedDay("14 Nov and 15/11", ref)).toBe("2026-11-14");
  });
});

const board = (file: string, order: string, more: Partial<FixBoard> = {}): FixBoard => ({ file, order, savedAt: "2026-12-11T15:00:00Z", savedDay: "2026-12-11", known: null, widgets: [], texts: [], ...more });

describe("guessDays (GT-45)", () => {
  it("Slate or Bets day first (sure), then a typed day, then between its neighbours (not sure)", () => {
    const g = guessDays([
      board("c.json", "a3", { texts: ["14/11"] }),
      board("a.json", "a1", { widgets: ["2026-11-10"] }),
      board("b.json", "a2"),
    ]);
    expect(g).toEqual([
      { file: "a.json", day: "2026-11-10", how: "widget", sure: true },
      { file: "b.json", day: "2026-11-12", how: "between", sure: false },
      { file: "c.json", day: "2026-11-14", how: "typed", sure: false },
    ]);
  });
  it("boards whose day is known are not asked about, but count as neighbours", () => {
    const g = guessDays([board("a.json", "a1", { known: "2026-11-01" }), board("b.json", "a2"), board("c.json", "a3"), board("d.json", "a4", { known: "2026-11-07" })]);
    expect(g.map((x) => [x.file, x.day])).toEqual([
      ["b.json", "2026-11-03"],
      ["c.json", "2026-11-05"],
    ]);
  });
  it("one neighbour only: its day; none: the day it was saved", () => {
    expect(guessDays([board("a.json", "a1", { known: "2026-11-01" }), board("b.json", "a2")])[0]).toMatchObject({ day: "2026-11-01", how: "between" });
    expect(guessDays([board("a.json", "a1")])[0]).toEqual({ file: "a.json", day: "2026-12-11", how: "saved", sure: false });
  });
  it("neighbours out of order: the one before", () => {
    expect(guessDays([board("a.json", "a1", { known: "2026-11-09" }), board("b.json", "a2"), board("c.json", "a3", { known: "2026-11-01" })])[0].day).toBe("2026-11-09");
  });
});
