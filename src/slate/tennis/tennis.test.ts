import { describe, expect, it } from "vitest";

import { isTicked, matchLinks, tick } from "./tennis";

describe("GT-156: the Tennis Slate's ticks", () => {
  const day = ["a", "b", "c"];
  it("all at first; one off keeps the others; the last one back on is all again", () => {
    expect(day.every((d) => isTicked([], d))).toBe(true);
    expect(tick([], day, "b")).toEqual(["a", "c"]);
    expect(tick(["a", "c"], day, "b")).toEqual([]);
  });
  it("the last one of the day stays", () => {
    expect(tick(["a"], day, "a")).toBeNull();
    expect(tick([], ["a"], "a")).toBeNull();
    expect(tick(["a", "x"], day, "a"), "x is of another day").toBeNull();
  });
  it("a tick from another day is kept", () => {
    expect(tick(["x"], day, "a")).toEqual(["x", "a"]);
  });
});

describe("GT-156: where a match leads in TennisKit", () => {
  const m = (id: string, draw: string, names: string[][]) => ({ id, tournamentId: "188-2025", draw, sides: names.map((n) => ({ players: n.map((name) => ({ name })) })) });
  it("its line on the Slate, and its draw only when TennisKit has it", () => {
    const links = matchLinks({ matches: [m("1", "mens-singles", [["Jannik Sinner"], ["Carlos Alcaraz"]]), m("2", "mixed-doubles", [["A", "B"], []])], draws: ["188-2025 mens-singles"] }, "2025-07-13");
    expect(links.get("1")).toEqual({
      names: "Jannik Sinner v Carlos Alcaraz",
      open: "http://localhost:4270/?page=slate&day=2025-07-13&at=match%3A1",
      draw: "http://localhost:4270/?page=draws&tournament=188-2025&draw=mens-singles",
    });
    expect(links.get("2")).toMatchObject({ names: "A and B v Player not known", draw: null });
  });
  it("an answer it can't read gives no links", () => {
    for (const raw of [null, undefined, 5, {}, { matches: "x" }, { matches: [null, { id: 3 }] }]) expect(matchLinks(raw, "2025-07-13").size).toBe(0);
  });
});
