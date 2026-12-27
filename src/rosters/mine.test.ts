import { describe, expect, it } from "vitest";

import { applyChanges, changesOf, marksOf, sayMine, withoutMarks } from "./mine";
import { withMark, withNote, type DayMarks } from "./rosters";

const hart = withMark({}, "NYK", "Josh Hart", "out");
const all: DayMarks = withMark(withMark(withNote(hart, "Josh Hart", "knee"), "CLE", "Evan Mobley", "playing"), "BOS", "Jaylen Brown", "out");

describe("GT-141: undo of the owner's marks", () => {
  it("one change goes back and comes again, with its reason; the others stay", () => {
    const now = withMark(all, "NYK", "Josh Hart", null);
    const changes = changesOf(all, now);
    expect(changes.map((c) => c.key)).toEqual(["josh hart"]);
    expect(applyChanges(now, changes, "before")).toEqual(all);
    expect(applyChanges(all, changes, "after")).toEqual(now);
    expect(changesOf(all, { ...all })).toEqual([]);
  });
  it("a player changed since stays as he is; nothing left to put back is null", () => {
    const changes = changesOf({}, hart);
    expect(applyChanges(withMark({}, "NYK", "Josh Hart", "questionable"), changes, "before")).toBeNull();
    expect(applyChanges({}, changes, "before")).toBeNull();
  });
  it("both teams' marks go, another team's stay; undo puts them back", () => {
    const mine = marksOf(all, ["NYK", "CLE"], []);
    expect(Object.keys(mine).sort()).toEqual(["evan mobley", "josh hart"]);
    const left = withoutMarks(all, mine);
    expect(Object.keys(left)).toEqual(["jaylen brown"]);
    expect(applyChanges(left, changesOf(all, left), "before")).toEqual(all);
  });
  it("a marked player who changed teams counts where he is on the list now", () => {
    expect(Object.keys(marksOf(all, ["LAL"], [{ full: "Jaylen Brown" }]))).toEqual(["jaylen brown"]);
  });
  it("says how many things, and which", () => {
    expect(sayMine({}, 0)).toEqual({ total: 0, text: "" });
    expect(sayMine(hart, 0)).toEqual({ total: 1, text: "1 status" });
    expect(sayMine(marksOf(all, ["NYK", "CLE"], []), 2)).toEqual({ total: 5, text: "2 statuses · 1 reason why · 2 hidden players (they come back on every board of these teams)" });
    expect(sayMine({}, 1).text).toBe("1 hidden player (he comes back on every board of his team)");
  });
});
