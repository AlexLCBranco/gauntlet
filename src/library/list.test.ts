import { describe, expect, it } from "vitest";

import { listedDay, longDay, matches, newestFirst } from "./list";

const b = (page: string, day: string | null, savedAt: string) => ({ file: `${page}.json`, page, day, savedAt, things: 1 });

describe("GT-32 saved boards list", () => {
  it("lists a board under the day its name says, else the day it was saved (São Paulo time)", () => {
    expect(listedDay(b("Board 8/12", "2026-12-08", "2026-12-10T12:00:00Z"))).toBe("2026-12-08");
    // 01:00 UTC on the 10th is still the 9th in São Paulo.
    expect(listedDay(b("Ideas", null, "2026-12-10T01:00:00Z"))).toBe("2026-12-09");
  });

  it("puts the newest day first, and on one day the last saved first", () => {
    const list = newestFirst([b("A", "2026-12-01", "2026-12-01T10:00:00Z"), b("B", "2026-12-08", "2026-12-08T10:00:00Z"), b("C", "2026-12-08", "2026-12-08T20:00:00Z"), b("D", null, "2026-12-05T15:00:00Z")]);
    expect(list.map((x) => x.page)).toEqual(["C", "B", "D", "A"]);
  });

  it("writes a day in full", () => {
    expect(longDay("2026-12-08")).toBe("Tuesday 8 December 2026");
  });

  it("finds a board by its name or its day, written any way", () => {
    const x = b("Board 8/12 NBA", "2026-12-08", "2026-12-08T22:00:00Z");
    expect(matches(x, "")).toBe(true);
    expect(matches(x, "nba")).toBe(true);
    expect(matches(x, "2026-12-08")).toBe(true);
    expect(matches(x, "tuesday")).toBe(true);
    expect(matches(x, "december nba")).toBe(true);
    expect(matches(x, "football")).toBe(false);
    expect(matches(b("Ideas", null, "2026-11-04T15:00:00Z"), "4/11")).toBe(true);
  });
});
