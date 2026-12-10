import { describe, expect, it } from "vitest";

import { daysWithGames, withSlateFallback } from "./open";

const schedule = (...days: string[]) => ({ leagueSchedule: { gameDates: days.map((d) => ({ games: [{ gameId: d, gameDateEst: `${d}T00:00:00Z` }] })) } });
const slate = (date: string, meta: Record<string, unknown> = {}) => ({ type: "calendarkit-slate", props: { date }, meta });
const copy = { schedule: schedule("2026-12-08", "2026-12-09"), odds: {}, notes: {} };

describe("GT-32 a saved board's Slates", () => {
  it("reads the days a schedule has games on", () => {
    expect([...daysWithGames(schedule("2026-12-08"))]).toEqual(["2026-12-08"]);
    expect(daysWithGames(null).size).toBe(0);
  });

  it("shows the live day when the live schedule still has it", () => {
    const [s] = withSlateFallback([slate("2026-12-08")], "calendarkit-slate", copy, schedule("2026-12-08"), "k", "2026-12-08T22:00:00Z");
    expect(s.meta).toEqual({});
  });

  it("draws from the copy when the live schedule no longer has the day, or can't be read", () => {
    for (const live of [schedule("2027-12-08"), null]) {
      const [s] = withSlateFallback([slate("2026-12-08")], "calendarkit-slate", copy, live, "k", "2026-12-08T22:00:00Z");
      expect(s.meta).toEqual({ frozen: { kind: "slate", savedAt: "2026-12-08T22:00:00Z", bundle: "k" } });
    }
  });

  it("leaves alone other shapes, a day the copy lacks too, and a copy with no Slate data", () => {
    const shapes = [{ type: "text", props: {}, meta: {} }, slate("2026-12-01")];
    expect(withSlateFallback(shapes, "calendarkit-slate", copy, null, "k", "x")).toEqual(shapes);
    expect(withSlateFallback([slate("2026-12-08")], "calendarkit-slate", null, null, "k", "x")).toEqual([slate("2026-12-08")]);
  });
});
