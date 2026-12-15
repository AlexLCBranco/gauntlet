import { describe, expect, it } from "vitest";

import { hideStripResults } from "./hideScores";

const game = (gameId: string, status: string) => ({ gameId, status, statusText: status === "final" ? "Final" : "", homeTeam: { teamId: 1, score: 110 }, awayTeam: { teamId: 2, score: 98 } });
const look = (ids: readonly string[]) => new Map(ids.map((id, i) => [`2026-12-0${i + 1}`, { at: "vs" as const, opponent: "LAL", game: game(id, id === "c" ? "scheduled" : "final") }]));

describe("GT-59: hideStripResults", () => {
  it("scores on show: the lookup as it is", () => {
    expect(hideStripResults(look, false, [])).toBe(look);
    expect(hideStripResults(undefined, true, [])).toBeUndefined();
  });
  it("scores hidden: every finished game is handed over as not played, no score", () => {
    const m = hideStripResults(look, true, [])!(["a", "b", "c"])!;
    expect([...m.values()].map((s) => s.game.status)).toEqual(["scheduled", "scheduled", "scheduled"]);
    expect(m.get("2026-12-01")!.game).toMatchObject({ gameId: "a", statusText: "", homeTeam: { teamId: 1, score: 0 }, awayTeam: { teamId: 2, score: 0 } });
    expect(m.get("2026-12-01")!.opponent).toBe("LAL");
  });
  it("a game shown again keeps its result", () => {
    const m = hideStripResults(look, true, ["nba:b", "football:a"])!(["a", "b"])!;
    expect(m.get("2026-12-01")!.game.status).toBe("scheduled");
    expect(m.get("2026-12-02")!.game).toEqual(game("b", "final"));
  });
  it("no lookup answer: none", () => {
    expect(hideStripResults(() => undefined, true, [])!(["a"])).toBeUndefined();
  });
});
