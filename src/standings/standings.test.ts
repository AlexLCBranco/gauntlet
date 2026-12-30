import { describe, expect, it } from "vitest";
import type { CalendarData } from "calendarkit/src/data/model";
import { TEAMS } from "calendarkit/src/data/teams";

import { StandingsShapeUtil } from "./StandingsShape";
import { dayBefore, headWords, NATURAL, tableBefore } from "./standings";

const team = (tri: string, score = 0) => {
  const t = TEAMS.find((x) => x.tricode === tri)!;
  return { teamId: t.id, tricode: tri, teamTricode: tri, score };
};
/** A finished game of the season: the away team first. */
const game = (n: number, dateEt: string, away: [string, number], home: [string, number]) => ({ gameId: `00226000${n}`, gameType: "regular", status: "final", statusText: "Final", dateEt, startTimeUtc: `${dateEt}T23:00:00Z`, awayTeam: team(...away), homeTeam: team(...home) });
const data = {
  games: [
    game(10, "2026-12-26", ["LAL", 100], ["DEN", 110]),
    game(11, "2026-12-27", ["LAL", 120], ["DEN", 101]),
    // the day asked about: DEN wins again, LAL loses
    game(12, "2026-12-29", ["DEN", 130], ["LAL", 90]),
    game(13, "2026-12-30", ["DEN", 99], ["LAL", 98]),
  ],
} as unknown as CalendarData;
const line = (day: string, tri: string) => {
  const t = tableBefore(data, day).standings.West.find((x) => x.tricode === tri)!;
  return `${t.w}-${t.l} ${t.streak}`;
};

describe("GT-152: the standings before a day's games", () => {
  it("counts every game before the day, and none of the day itself", () => {
    expect(line("2026-12-29", "DEN")).toBe("1-1 L1");
    expect(line("2026-12-29", "LAL")).toBe("1-1 W1");
    expect(line("2026-12-30", "DEN")).toBe("2-1 W1");
    expect(line("2026-12-31", "DEN")).toBe("3-1 W2");
    expect(line("2026-12-27", "DEN")).toBe("1-0 W1");
  });
  it("before the first game nobody has played", () => {
    const { standings } = tableBefore(data, "2026-12-26");
    expect(standings.games).toBe(0);
    expect(headWords("2026-12-26", "2026-12-29", standings.through).counts).toBe("No games played yet");
  });
  it("the day before, over a month and a year", () => {
    expect(dayBefore("2026-12-01")).toBe("2026-11-30");
    expect(dayBefore("2027-01-01")).toBe("2026-12-31");
  });
  it("says which day it is about", () => {
    const { through } = tableBefore(data, "2026-12-29").standings;
    expect(headWords("2026-12-29", "2026-12-30", through)).toEqual({ title: "Before the games of Tue 29 Dec", counts: "Counts every game up to Sun 27 Dec" });
    expect(headWords(null, "2026-12-29", through).title).toBe("Today's standings (Tue 29 Dec)");
  });
  it("a new one has the shape of what is drawn", () => {
    expect(new StandingsShapeUtil({} as never).getDefaultProps()).toMatchObject(NATURAL);
  });
});
