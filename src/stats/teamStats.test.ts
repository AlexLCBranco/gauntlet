import { describe, expect, it } from "vitest";

import { questionWords, statmuseUrl, type StatsQuestion } from "./espn";
import { getStats, getTeamOf } from "./getGames";
import { statsMigrations } from "./StatsShape";
import { athleteUrl, labelsFor, nameOf, readBox, readSchedule, rosterUrl, scheduleUrl, seasonName, summaryUrl, switchStats, teamAverage, withScore } from "./teamStats";
import SAVED from "./fixtures/wizards.json";

// Saved ESPN answers (trimmed), the Wizards on 2026-12-22. Anthony Davis (6583) had missed 4 of their 29 games; the
// numbers below are the ones StatMuse gave the owner for the same questions (his screenshots of that day).

const answers = SAVED as Record<string, unknown>;
const DAVIS = { espn: "6583", name: "Anthony Davis" };
type Q = Omit<StatsQuestion, "stats" | "statmuse">;
const q = (p: Partial<Q>): Q => ({ kind: "games", team: "WSH", espn: "", player: "", opp: "", last: 0, out: [DAVIS], ...p });

/** ESPN with the saved answers; anything else is a 404. */
function espn(edit: (url: string, json: any) => void = () => {}) {
  const asked: string[] = [];
  const fetchFn = (async (u: string) => {
    asked.push(u);
    if (!answers[u]) return new Response("", { status: 404 });
    const json = structuredClone(answers[u]);
    edit(u, json);
    return Response.json(json);
  }) as unknown as typeof fetch;
  return { asked, fetchFn };
}

describe("getStats", () => {
  it("a team's games without a player: only the 4 he missed, with the team's numbers", async () => {
    const e = espn();
    const got = await getStats(q({}), e.fetchFn);
    expect(got.season).toBe("2027");
    expect(got.games.map((g) => [g.opp, g.home, g.result, g.score, g.s.PTS, g.s.REB, g.s.AST, g.s.STL, g.s.BLK, g.s.FG])).toEqual([
      ["NY", true, "W", "108-105", "108", "40", "26", "8", "8", "33-81"],
      ["ORL", true, "L", "91-116", "91", "37", "22", "4", "5", "28-79"],
      ["OKC", false, "L", "75-114", "75", "47", "20", "6", "6", "29-98"],
      ["ATL", false, "L", "132-139", "132", "41", "28", "10", "4", "46-91"],
    ]);
    expect(got.lines).toEqual([]);
    // 2 schedules, his game log, 4 box scores: never the box scores of the games he played
    expect(e.asked).toHaveLength(7);
  });

  it("a team's players without him: each one's averages, most points first", async () => {
    const { lines, games } = await getStats(q({ kind: "players" }), espn().fetchFn);
    expect(games).toHaveLength(4);
    expect(lines.slice(0, 5).map((p) => [p.name, p.games, p.s.PTS, p.s.REB, p.s.AST])).toEqual([
      ["Kyshawn George", 4, "19.5", "5.5", "6.0"],
      ["AJ Dybantsa", 4, "16.0", "6.8", "2.8"],
      ["Trae Young", 4, "14.8", "3.0", "7.5"],
      ["Alex Sarr", 4, "13.8", "7.8", "1.8"],
      ["Tre Johnson", 4, "10.8", "1.5", "2.3"],
    ]);
    expect(lines[0]!.s["FG%"]).toBe("39.3");
    expect(lines.find((p) => p.name === "Khris Middleton")!.games).toBe(2);
    expect(lines.some((p) => p.id === DAVIS.espn)).toBe(false);
  });

  it("one player's games without a team-mate", async () => {
    const { games, season } = await getStats(q({ kind: "player", team: "", espn: "5174563", player: "Kyshawn George" }), espn().fetchFn);
    expect(season).toBe("2027");
    // his team's score first, also in a game they lost (ESPN's log writes the winner's first)
    expect(games.map((g) => [g.opp, g.result, g.score])).toEqual([
      ["NY", "W", "108-105"],
      ["ORL", "L", "91-116"],
      ["OKC", "L", "75-114"],
      ["ATL", "L", "132-139"],
    ]);
  });

  it("against one team, and only the last N", async () => {
    expect((await getStats(q({ opp: "OKC" }), espn().fetchFn)).games.map((g) => g.opp)).toEqual(["OKC"]);
    expect((await getStats(q({ last: 2 }), espn().fetchFn)).games.map((g) => g.opp)).toEqual(["NY", "ORL"]);
  });

  it("a game missing from his log but with him in the box score does not count", async () => {
    const { fetchFn } = espn((url, json) => {
      if (url.endsWith("event=401910135")) json.boxscore.players.find((t: any) => t.team.abbreviation === "WSH").statistics[0].athletes[0].athlete.id = DAVIS.espn;
    });
    expect((await getStats(q({}), fetchFn)).games.map((g) => g.opp)).toEqual(["ORL", "OKC", "ATL"]);
  });

  it("a box score ESPN does not give fails the whole answer (no table with a game silently missing)", async () => {
    const { fetchFn } = espn((url, json) => {
      if (url.endsWith("event=401910135")) delete json.boxscore;
    });
    await expect(getStats(q({}), fetchFn)).rejects.toThrow("box score");
  });
});

describe("which numbers (GT-148)", () => {
  it("a team's games offer the result, the points and the team's totals; the others a player's numbers", () => {
    expect(labelsFor("games")).toEqual(["Result", "PTS", "OPP", "DIFF", "REB", "AST", "STL", "BLK", "TO", "FG", "FG%", "3PT", "3P%", "FT", "FT%", "PF"]);
    for (const kind of ["player", "players"] as const) expect(labelsFor(kind)).toEqual(["MIN", "PTS", "REB", "AST", "STL", "BLK", "TO", "FG", "FG%", "3PT", "3P%", "FT", "FT%", "PF"]);
    for (const kind of ["games", "player", "players"] as const) for (const l of labelsFor(kind)) expect(nameOf(kind, l)).not.toBe("");
    expect([nameOf("games", "PTS"), nameOf("player", "PTS")]).toEqual(["points for", "points"]);
  });
  it("ESPN gives every number offered for a team, in every game", async () => {
    const { games } = await getStats(q({}), espn().fetchFn);
    for (const g of games) for (const l of labelsFor("games")) if (l !== "Result") expect(withScore(g).s[l], `${l} in ${g.id}`).toMatch(/\d/);
  });
  it("points for, against and the margin come from the score; the average margin has its sign", async () => {
    const games = (await getStats(q({}), espn().fetchFn)).games.map(withScore);
    expect(games.map((g) => [g.s.PTS, g.s.OPP, g.s.DIFF])).toEqual([
      ["108", "105", "+3"],
      ["91", "116", "-25"],
      ["75", "114", "-39"],
      ["132", "139", "-7"],
    ]);
    expect(teamAverage(games, ["PTS", "OPP", "DIFF"])).toEqual({ PTS: "101.5", OPP: "118.5", DIFF: "-17.0" });
    expect(teamAverage(games.slice(0, 1), ["DIFF"])).toEqual({ DIFF: "+3.0" });
    expect(teamAverage([], ["DIFF"])).toEqual({ DIFF: "" });
  });
  it("a switch keeps the ticks both sides have and drops the others; a team's games start with the result", () => {
    expect(switchStats(["MIN", "PTS", "REB"], "games")).toEqual(["Result", "PTS", "REB"]);
    expect(switchStats(["Result", "PTS", "OPP", "DIFF", "FG%"], "player")).toEqual(["PTS", "FG%"]);
    expect(switchStats(["Result", "OPP"], "players")).toEqual([]);
    expect(switchStats(["MIN", "PTS"], "players")).toEqual(["MIN", "PTS"]);
  });
  it("a card of a team's games made before this keeps its result column; other cards are left alone", () => {
    const step = (statsMigrations.sequence as unknown as { up: (p: Record<string, unknown>) => void; down: (p: Record<string, unknown>) => void }[])[1]!;
    const p: Record<string, unknown> = { kind: "games", stats: ["AST", "PTS"] };
    step.up(p);
    expect(p.stats).toEqual(["Result", "AST", "PTS"]);
    step.down(p);
    expect(p.stats).toEqual(["AST", "PTS"]);
    const his: Record<string, unknown> = { kind: "player", stats: ["PTS"] };
    step.up(his);
    expect(his.stats).toEqual(["PTS"]);
  });
});

describe("reading and words", () => {
  it("every address is the ESPN one that answers a web page (site.api.espn.com turns browsers away)", () => {
    for (const u of [scheduleUrl("WSH", 2), summaryUrl("1"), rosterUrl("WSH"), athleteUrl("1")]) expect(new URL(u).hostname).toBe("site.web.api.espn.com");
  });
  it("answers that are something else are null", () => {
    expect(readSchedule({}, "WSH")).toBeNull();
    expect(readBox(null, "WSH")).toBeNull();
    expect(seasonName("2027")).toBe("2026-27");
  });
  it("the team a player is on", async () => {
    expect(await getTeamOf("5174563", espn().fetchFn)).toBe("WSH");
  });
  it("StatMuse's question", () => {
    expect(questionWords(q({}))).toBe("Wizards game log without Anthony Davis this season");
    expect(questionWords(q({ kind: "players" }))).toBe("most points per game for the Wizards without Anthony Davis this season");
    expect(questionWords(q({ kind: "player", player: "Kyshawn George", opp: "NY", last: 3 }))).toBe("Kyshawn George game log vs Knicks without Anthony Davis last 3 games this season");
    expect(questionWords(q({ kind: "player", player: "Kyshawn George", out: [], last: 3 }))).toBe("Kyshawn George stats last 3 games");
    expect(statmuseUrl(questionWords(q({})))).toBe("https://www.statmuse.com/nba/ask/wizards-game-log-without-anthony-davis-this-season");
  });
  it("Stats widgets made before this stay about one player", () => {
    const [step] = statsMigrations.sequence as unknown as { up: (p: Record<string, unknown>) => void; down: (p: Record<string, unknown>) => void }[];
    const p: Record<string, unknown> = { espn: "1", last: 5 };
    step!.up(p);
    expect(p).toEqual({ espn: "1", last: 5, kind: "player", team: "", out: [], lines: [], season: "" });
    step!.down(p);
    expect(p).toEqual({ espn: "1", last: 5 });
  });
});
