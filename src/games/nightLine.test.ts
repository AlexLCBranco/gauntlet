import { describe, expect, it } from "vitest";

import { scoreOf, startWords } from "./nightLine";

const game = (status: string, away = 0, home = 0) => ({ status, startTimeUtc: "2026-12-22T00:30:00Z", awayTeam: { teamTricode: "NYK", score: away }, homeTeam: { teamTricode: "CLE", score: home } });

describe("GT-108: a game's line in the night's list", () => {
  it("the start is São Paulo's time", () => {
    expect(startWords(game("scheduled"))).toBe("21:30");
    expect(startWords({ startTimeUtc: null })).toBe("No time yet");
  });
  it("a finished game has its score; hidden: none", () => {
    expect(scoreOf(game("final", 101, 99), undefined, false)).toEqual({ away: 101, home: 99, over: true });
    expect(scoreOf(game("final", 101, 99), undefined, true)).toBeNull();
  });
  it("a game being played has the score so far; one not started has none", () => {
    const day = { inPlay: { "NYK@CLE": { away: 0, home: 2 } } };
    expect(scoreOf(game("live"), day, false)).toEqual({ away: 0, home: 2, over: false });
    expect(scoreOf(game("live"), day, true)).toBeNull();
    expect(scoreOf(game("scheduled"), undefined, false)).toBeNull();
  });
});
