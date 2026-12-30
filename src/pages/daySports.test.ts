import { describe, expect, it } from "vitest";

import type { SnapMatch } from "../games/matchBoards";
import { footballDays, hasTennis, nbaDays, sportsOn } from "./daySports";

const match = (id: string, t: string, h: string, a: string, tbd?: 1): SnapMatch => ({ id, t, h, a, c: "eng.1", st: "pre", ...(tbd && { tbd }) });

describe("GT-162: the sports of a day", () => {
  it("NBA: the schedule's own dates, no preseason and no All-Star game", () => {
    const game = (gameId: string, day: string) => ({ gameId, gameDateEst: `${day}T00:00:00Z` });
    const schedule = { leagueSchedule: { gameDates: [{ games: [game("0012600001", "2026-10-05")] }, { games: [game("0022600300", "2026-12-15"), game("0022600301", "2026-12-15")] }, { games: [game("0032600001", "2027-02-14")] }, {}] } };
    expect(nbaDays(schedule)).toEqual(["2026-12-15"]);
    expect(nbaDays(null)).toEqual([]);
  });
  it("football: only matches of a followed club, by the Slate's day (before 5:00 in São Paulo is the day before)", () => {
    const matches = [match("1", "2026-12-15T20:00Z", "a", "x"), match("2", "2026-12-16T20:00Z", "x", "y"), match("3", "2026-12-18T07:30Z", "y", "b"), match("4", "2026-12-20T05:00Z", "a", "b", 1)];
    expect(footballDays({ clubs: [{ id: "a" }, { id: "b" }], matches })).toEqual(["2026-12-15", "2026-12-17", "2026-12-20"]);
    expect(footballDays({ matches })).toEqual([]);
  });
  it("tennis: TennisKit's answer has a match", () => {
    expect(hasTennis({ matches: [{ id: "m" }] })).toBe(true);
    expect(hasTennis({ matches: [] })).toBe(false);
    expect(hasTennis(null)).toBe(false);
  });
  it("the buttons a day gets, always in the same order; a sport with nothing on, or not known, has none", () => {
    const known = { football: ["2026-12-15", "2026-12-17"], nba: ["2026-12-15"], tennis: { "2026-12-15": true, "2026-12-17": false } };
    expect(sportsOn(known, "2026-12-15")).toEqual(["nba", "football", "tennis"]);
    expect(sportsOn(known, "2026-12-17")).toEqual(["football"]);
    expect(sportsOn(known, "2026-12-24")).toEqual([]);
    expect(sportsOn({}, "2026-12-15")).toEqual([]);
  });
});
