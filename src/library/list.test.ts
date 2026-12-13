import { describe, expect, it } from "vitest";

import { listedDay, longDay } from "./list";

const b = (page: string, day: string | null, savedAt: string) => ({ file: `${page}.json`, page, day, savedAt, things: 1 });

describe("GT-32 saved boards list", () => {
  it("lists a board under the day its name says, else the day it was saved (São Paulo time)", () => {
    expect(listedDay(b("Board 8/12", "2026-12-08", "2026-12-10T12:00:00Z"))).toBe("2026-12-08");
    // 01:00 UTC on the 10th is still the 9th in São Paulo.
    expect(listedDay(b("Ideas", null, "2026-12-10T01:00:00Z"))).toBe("2026-12-09");
  });

  it("writes a day in full", () => {
    expect(longDay("2026-12-08")).toBe("Tuesday 8 December 2026");
  });
});
