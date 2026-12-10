import { describe, expect, it } from "vitest";

import { averageRow, olderSeason, pickGames, readGameLog, readSearch, readStatsPaste, statmuseQuestion, statmuseUrl, teamAbbr, type StatGame } from "./espn";
import { getGames } from "./getGames";
import LAST from "../../e2e/fixtures/espn/gamelog-2026.json";
import NOW from "../../e2e/fixtures/espn/gamelog-2027.json";
import SEARCH from "../../e2e/fixtures/espn/search-wemb.json";

// Saved ESPN answers (trimmed), Victor Wembanyama (5104157), asked 2026-12-10: this season (2026-27) and 2025-26.

describe("readGameLog", () => {
  it("reads every game but preseason, newest first, with its numbers by label", () => {
    const log = readGameLog(NOW)!;
    expect(log.season).toBe("2027");
    expect(log.seasons).toEqual(["2027", "2026", "2025", "2024"]);
    expect(log.games.length).toBe(23); // 27 games, 4 of them preseason
    const g = log.games[0]!;
    expect(g).toMatchObject({ id: "401937080", home: false, opp: "MEM", oppName: "Memphis Grizzlies", result: "W", score: "109-91" });
    expect(g.s).toMatchObject({ MIN: "35", FG: "11-24", "FG%": "45.8", REB: "14", AST: "1", PTS: "35" });
    for (let i = 1; i < log.games.length; i++) expect(Date.parse(log.games[i - 1]!.date)).toBeGreaterThanOrEqual(Date.parse(log.games[i]!.date));
  });
  it("keeps the playoffs", () => {
    const log = readGameLog(LAST)!;
    expect(log.season).toBe("2026");
    expect(log.games.length).toBe(22 + 67); // 22 playoff games, 67 regular season
  });
  it("is null for an answer that is not a game log", () => {
    expect(readGameLog(null)).toBeNull();
    expect(readGameLog({ error: "x" })).toBeNull();
    expect(readGameLog("<html>")).toBeNull();
  });
});

describe("picking the games", () => {
  const all = [...readGameLog(NOW)!.games, ...readGameLog(LAST)!.games];
  it("the last N against one team, newest first, reaching back a season", () => {
    const vsBos = pickGames(all, "BOS", 2);
    expect(vsBos.map((g) => [g.id, g.home, g.result, g.score, g.s.PTS])).toEqual([
      ["401910052", true, "W", "126-105", "40"], // this season
      ["401810797", true, "W", "125-116", "39"], // last season
    ]);
  });
  it("the last N against any team", () => {
    expect(pickGames(all, "", 3).map((g) => g.id)).toEqual(readGameLog(NOW)!.games.slice(0, 3).map((g) => g.id));
  });
  it("fewer when there are not that many", () => {
    expect(pickGames(all, "BOS", 10).length).toBe(3);
    expect(pickGames(all, "XYZ", 2)).toEqual([]);
  });
  it("the next season back is the next older one ESPN lists", () => {
    const log = readGameLog(NOW)!;
    expect(olderSeason(log, null)).toBe("2026");
    expect(olderSeason(log, "2026")).toBe("2025");
    expect(olderSeason(log, "2024")).toBeNull();
  });
});

describe("averageRow", () => {
  const g = (s: Record<string, string>, id = Math.random().toString()): StatGame => ({ id, date: "2026-01-01T00:00:00Z", home: true, opp: "BOS", oppName: "", result: "W", score: "", s });
  it("averages each number to one decimal, made-tried both sides, % from all made over all tried", () => {
    const games = [g({ PTS: "39", REB: "11", FG: "11-20", "FG%": "55.0", MIN: "37" }), g({ PTS: "21", REB: "6", FG: "8-17", "FG%": "47.1", MIN: "26" })];
    expect(averageRow(games, ["MIN", "PTS", "REB", "FG", "FG%", "BLK"])).toEqual({ MIN: "31.5", PTS: "30.0", REB: "8.5", FG: "9.5-18.5", "FG%": "51.4", BLK: "" });
  });
  it("Wembanyama's last 2 games against the Celtics", () => {
    const all = [...readGameLog(NOW)!.games, ...readGameLog(LAST)!.games];
    expect(averageRow(pickGames(all, "BOS", 2), ["MIN", "PTS", "REB", "AST", "3PT", "3P%"])).toEqual({ MIN: "34.0", PTS: "39.5", REB: "10.5", AST: "3.0", "3PT": "4.5-10.0", "3P%": "45.0" });
  });
  it("tried nothing: 0.0 %", () => {
    expect(averageRow([g({ "3PT": "0-0", "3P%": "0.0" })], ["3P%"])).toEqual({ "3P%": "0.0" });
  });
});

describe("getGames", () => {
  it("asks this season, then the one before when there are not enough games", async () => {
    const asked: string[] = [];
    const fake = (async (url: string) => {
      asked.push(url);
      return new Response(JSON.stringify(url.includes("season=2026") ? LAST : NOW));
    }) as unknown as typeof fetch;
    const got = await getGames("5104157", "BOS", 2, fake);
    expect(got.map((x) => x.id)).toEqual(["401910052", "401810797"]);
    expect(asked).toEqual([
      "https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes/5104157/gamelog",
      "https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes/5104157/gamelog?season=2026",
    ]);
  });
  it("asks once when this season has enough", async () => {
    let n = 0;
    const fake = (async () => (n++, new Response(JSON.stringify(NOW)))) as unknown as typeof fetch;
    expect((await getGames("5104157", "", 2, fake)).length).toBe(2);
    expect(n).toBe(1);
  });
  it("throws when ESPN does not answer", async () => {
    const fake = (async () => new Response("", { status: 503 })) as unknown as typeof fetch;
    await expect(getGames("5104157", "BOS", 2, fake)).rejects.toThrow(/503/);
  });
});

describe("StatMuse and teams", () => {
  it("the question and its StatMuse page", () => {
    expect(statmuseQuestion("Victor Wembanyama", "BOS", 2)).toBe("Victor Wembanyama stats last 2 games vs Celtics");
    expect(statmuseQuestion("Luka Dončić", "", 1)).toBe("Luka Dončić stats last 1 game");
    expect(statmuseUrl("Victor Wembanyama stats last 2 games vs Celtics")).toBe("https://www.statmuse.com/nba/ask/victor-wembanyama-stats-last-2-games-vs-celtics");
    expect(statmuseUrl("Luka Dončić stats last 1 game")).toBe("https://www.statmuse.com/nba/ask/luka-doncic-stats-last-1-game");
  });
  it("a team written any usual way", () => {
    for (const t of ["BOS", "bos", "Celtics", "Boston Celtics"]) expect(teamAbbr(t)).toBe("BOS");
    expect(teamAbbr("GSW")).toBe("GS");
    expect(teamAbbr("UTA")).toBe("UTAH");
    expect(teamAbbr("Nope")).toBeNull();
  });
  it("the player search keeps NBA players", () => {
    expect(readSearch(SEARCH)).toEqual([{ espn: "5104157", name: "Victor Wembanyama" }]);
    expect(readSearch({ items: [{ id: "1", displayName: "X", type: "team" }] })).toEqual([]);
    expect(readSearch(null)).toEqual([]);
  });
});

describe("readStatsPaste (statmuse-builder's Put on whiteboard)", () => {
  const ok = { gauntlet: "stats", v: 1, espn: "5104157", player: "Victor Wembanyama", opp: "Celtics", last: 2, stats: ["PTS", "REB", "nope", "PTS"], statmuse: "https://www.statmuse.com/nba/ask/x" };
  it("reads the question", () => {
    expect(readStatsPaste(JSON.stringify(ok))).toEqual({ espn: "5104157", player: "Victor Wembanyama", opp: "BOS", last: 2, stats: ["PTS", "REB"], statmuse: "https://www.statmuse.com/nba/ask/x" });
  });
  it("optional parts: any team, the usual numbers, no StatMuse page", () => {
    expect(readStatsPaste(JSON.stringify({ gauntlet: "stats", v: 1, espn: 5104157, player: "W", last: 5 }))).toEqual({ espn: "5104157", player: "W", opp: "", last: 5, stats: ["MIN", "PTS", "REB", "AST"] });
    expect(readStatsPaste(JSON.stringify({ ...ok, statmuse: "https://evil.example/x" }))!.statmuse).toBeUndefined();
  });
  it("anything else is not a Stats paste", () => {
    for (const bad of ["hello", "https://www.statmuse.com/nba/ask/x", "{", JSON.stringify({ ...ok, gauntlet: "x" }), JSON.stringify({ ...ok, v: 2 }), JSON.stringify({ ...ok, espn: "abc" }), JSON.stringify({ ...ok, player: "" }), JSON.stringify({ ...ok, opp: "Nope" }), JSON.stringify({ ...ok, last: 0 }), JSON.stringify({ ...ok, last: 83 }), JSON.stringify({ ...ok, last: 1.5 })])
      expect(readStatsPaste(bad), bad).toBeNull();
  });
});
