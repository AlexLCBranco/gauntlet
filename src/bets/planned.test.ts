import { describe, expect, it } from "vitest";

import { KEEP_PLANNED_DAYS, keepLines, usablePlanned } from "./planned";

const DAY = "2026-12-23";
const pick = (id: string) => ({ id, text: `Pick ${id}`, state: "waiting", pill: { label: "Planned", tone: "pending" }, odds: "1.80", why: "", place: `/bets?place=${id}` });
const answer = (over: Record<string, unknown> = {}) => ({ api: 1, date: DAY, picks: [pick("a")], stamp: "s1", ...over });

describe("usablePlanned", () => {
  it("takes an answer for the day asked, with or without picks", () => {
    expect(usablePlanned(answer(), DAY, 1)).toEqual(answer());
    expect(usablePlanned(answer({ picks: [] }), DAY, 1)?.picks).toEqual([]);
  });
  it("refuses another day, another api and anything it cannot draw", () => {
    expect(usablePlanned(answer({ date: "2026-12-22" }), DAY, 1)).toBeNull();
    expect(usablePlanned(answer(), DAY, 2)).toBeNull();
    expect(usablePlanned(answer({ stamp: 3 }), DAY, 1)).toBeNull();
    expect(usablePlanned(answer({ picks: [{ id: "a", text: "no pill" }] }), DAY, 1)).toBeNull();
    for (const v of [undefined, null, "x", [], { error: "Not logged in" }]) expect(usablePlanned(v, DAY, 1)).toBeNull();
  });
});

describe("keepLines", () => {
  const week = Object.fromEntries(Array.from({ length: KEEP_PLANNED_DAYS }, (_, i) => [`2026-12-1${i + 1}`, i]));
  it("puts the day in, over what it had", () => {
    expect(keepLines({ [DAY]: "old", "2026-12-22": "x" }, DAY, "new")).toEqual({ [DAY]: "new", "2026-12-22": "x" });
  });
  it("drops the oldest day past the limit", () => {
    const kept = keepLines(week, DAY, 99);
    expect(Object.keys(kept)).toHaveLength(KEEP_PLANNED_DAYS);
    expect(kept[DAY]).toBe(99);
    expect(kept["2026-12-11"]).toBeUndefined();
  });
  it("keeps the day shown, also when it is older than all the others", () => {
    const kept = keepLines(week, "2026-12-01", 99);
    expect(kept["2026-12-01"]).toBe(99);
    expect(Object.keys(kept)).toHaveLength(KEEP_PLANNED_DAYS);
  });
});
