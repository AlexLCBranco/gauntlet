import { describe, expect, it } from "vitest";

import { forgetLadder, keepLadder, KEPT_LADDERS, keptLadder, ladderList, laddersUrl, usableLadder, type LadderAnswer } from "./ladder";

const answer = (id = "l1", over: Record<string, unknown> = {}) => ({ api: 1, ladder: { id, title: "To 20k", rows: [], bars: [], ...over }, labelTones: {}, stamp: "s1" }) as LadderAnswer;

/** localStorage, in memory. */
function storage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  } as Storage;
}

describe("a ladder's answer (GT-79)", () => {
  it("takes bettracker's answer for the ladder asked, of the kit's api", () => {
    expect(usableLadder(answer(), "l1", 1)).toEqual(answer());
    expect(usableLadder({ ...answer(), labelTones: null }, "l1", 1)?.labelTones).toEqual({});
  });
  it("refuses another ladder, another api, or something that is not an answer", () => {
    expect(usableLadder(answer(), "l2", 1)).toBeNull();
    expect(usableLadder(answer(), "l1", 2)).toBeNull();
    for (const bad of [null, "x", [], {}, answer("l1", { rows: "none" }), answer("l1", { bars: undefined }), { ...answer(), stamp: 3 }, { error: "Not logged in" }]) expect(usableLadder(bad, "l1", 1)).toBeNull();
  });
  it("reads the list of open ladders in bettracker's order, leaving out what has no id", () => {
    const item = { id: "a", title: "To 20k", picks: "Jokic 10+ ast → Celtics ML", line: "next: R$ 40,00 @ 1.90", state: "open" };
    expect(ladderList({ api: 1, ladders: [item, { title: "no id" }, null, { id: "b" }] })?.open).toEqual([
      { id: "a", title: "To 20k", picks: "Jokic 10+ ast → Celtics ML", line: "next: R$ 40,00 @ 1.90" },
      { id: "b", title: "Ladder", picks: "", line: "" },
    ]);
    expect(ladderList({ api: 1, ladders: [] })).toEqual({ open: [], finished: [], more: 0 });
    for (const bad of [null, [], { api: 2, ladders: [] }, { api: 1 }]) expect(ladderList(bad)).toBeNull();
  });
  it("reads the finished ones apart, with how they ended and their last day (GT-123); an older bettracker gives none", () => {
    const over = { id: "z", title: "Christmas run", picks: "Nets ML", line: "1 rung climbed", state: "lost", over: true, pill: { label: "Lost", tone: "loss" }, day: "2026-12-20" };
    expect(ladderList({ api: 1, ladders: [], finished: [over, { title: "no id" }, { id: "y" }], finishedMore: 7 })).toEqual({
      open: [],
      finished: [
        { id: "z", title: "Christmas run", picks: "Nets ML", line: "1 rung climbed", result: "Lost", tone: "loss", day: "2026-12-20" },
        { id: "y", title: "Ladder", picks: "", line: "", result: "", tone: "", day: "" },
      ],
      more: 7,
    });
    expect(ladderList({ api: 1, ladders: [], finished: "x", finishedMore: "7" })).toEqual({ open: [], finished: [], more: 0 });
  });
  it("asks for the list, or for the ladders with some words", () => {
    expect(laddersUrl()).toBe("/bets/api/ladders");
    expect(laddersUrl("  ")).toBe("/bets/api/ladders");
    expect(laddersUrl(" ad & co ")).toBe("/bets/api/ladders?q=ad%20%26%20co");
  });
  it(`keeps the last answer of ${KEPT_LADDERS} ladders; a deleted one is let go`, () => {
    const s = storage();
    for (let i = 0; i < KEPT_LADDERS + 2; i++) keepLadder(answer(`l${i}`), 1000 + i, s);
    expect(s.length).toBe(KEPT_LADDERS);
    expect(keptLadder("l1", s)).toBeNull();
    expect(keptLadder("l2", s)).toEqual(answer("l2"));
    forgetLadder("l2", s);
    expect(keptLadder("l2", s)).toBeNull();
  });
});
