import { describe, expect, it } from "vitest";

import { betsByGame, betsOn } from "./gameBets";
import type { StatGame } from "../stats/espn";
import { getGames } from "../stats/getGames";
import { squaresOf } from "./lastFive";
import { pickGroups } from "./pickLinks";
import { meets, playerNamed, readPick, readPlayersFile, type NbaPlayer } from "./picks";

const p = (name: string, team: string, espn: string): NbaPlayer => ({ name, team, espn });
const PLAYERS = [p("Davion Mitchell", "MIA", "1"), p("Donovan Mitchell", "CLE", "2"), p("Darius Acuff Jr.", "SAC", "3"), p("Tyler Herro", "MIA", "4"), p("Keyonte George", "UTA", "5"), p("Shai Gilgeous-Alexander", "OKC", "6"), p("Jalen Williams", "OKC", "7"), p("Jaylin Williams", "OKC", "8"), p("Cooper Flagg", "DAL", "9")];
const lines = (text: string) => {
  const r = readPick(text);
  return r?.kind === "player" ? r.lines.map((l) => [r.name, l.stats.join("+"), l.side === "over" ? `>=${l.needed}` : `<=${l.needed}`, l.part ?? ""].join(" ").trim()) : r;
};

describe("readPick", () => {
  it("GT-159: a player's number, as bettracker's cards write it", () => {
    expect(lines("Davion Mitchell 8 ass")).toEqual(["Davion Mitchell ast >=8"]);
    expect(lines("Tatum 25+ pts")).toEqual(["Tatum pts >=25"]);
    expect(lines("Shai over 24.5 points")).toEqual(["Shai pts >=25"]);
    expect(lines("Shai o24 pts")).toEqual(["Shai pts >=25"]);
    expect(lines("Karl-Anthony Towns under 9.5 reb")).toEqual(["Karl-Anthony Towns reb <=9"]);
    expect(lines("Herro under 3 threes")).toEqual(["Herro 3pm <=2"]);
    expect(lines("Curry 5 3pm")).toEqual(["Curry 3pm >=5"]);
    expect(lines("Jokic 45 pts+reb+ass")).toEqual(["Jokic pts+reb+ast >=45"]);
    expect(lines("Jokic 50 pra")).toEqual(["Jokic pts+reb+ast >=50"]);
    expect(lines("Mitchell 8 or more ass")).toEqual(["Mitchell ast >=8"]);
  });
  it("GT-159: two numbers of one player; part of a game", () => {
    expect(lines("Acuff 30 pts or 10 ass")).toEqual(["Acuff pts >=30", "Acuff ast >=10"]);
    expect(lines("Jokic 10 reb + 3 blk")).toEqual(["Jokic reb >=10", "Jokic blk >=3"]);
    expect(lines("Coward 4 4q pts")).toEqual(["Coward pts >=4 4q"]);
    expect(lines("Curry 5 more pts (5 min left in 3Q)")).toEqual(["Curry pts >=5 more"]);
  });
  it("GT-159: a team: that it wins, its spread, its own total", () => {
    for (const t of ["Heat ML", "Miami Heat to win", "Heat", "Heat +5.5", "MIA -3,5", "Heat over 110.5", "Heat team total under 112.5 pts", "Heat 1h ML"]) expect(readPick(t), t).toEqual({ kind: "team", team: "MIA" });
  });
  it("GT-159: anything not sure is nothing", () => {
    for (const t of ["", "Heat @ Mavericks over 220.5", "over 220.5", "Tatum 25+ pts & Celtics ML", "Tatum 20 pts or Brown 20 pts", "Jokic triple double", "Mitchell 8", "Mitchell pts", "Mitchell over ass", "Night dutch", "Bet 1", "Mitchell 8 ass wow", "Mitchell 8 10 ass", "Heat win the title"]) expect(readPick(t), t).toBeNull();
  });
});

it("GT-159: the player a typed name is, among the game's two teams; two of the name: nobody", () => {
  const who = (typed: string, ...teams: string[]) => playerNamed(typed, PLAYERS, teams)?.espn ?? null;
  expect([who("Mitchell", "MIA", "DAL"), who("Mitchell", "MIA", "CLE"), who("Davion Mitchell", "MIA", "CLE"), who("D Mitchell", "CLE", "DAL")]).toEqual(["1", null, "1", "2"]);
  expect([who("Acuff", "SAC", "UTA"), who("darius acuff", "SAC", "UTA"), who("SGA", "OKC", "UTA"), who("Shai", "OKC", "UTA"), who("jdub", "OKC", "UTA"), who("Williams", "OKC", "UTA")]).toEqual(["3", "3", "6", "6", "7", null]);
  expect(who("Mitchell", "SAC", "UTA")).toBeNull();
});

describe("pickGroups", () => {
  const SM = "https://statmuse-builder.vercel.app/?";
  const links = (picks: string[], ...teams: [string, string]) => pickGroups(picks, teams, PLAYERS).map((g) => g.links.map((l) => [l.label, l.url]));
  it("GT-159: an assists pick: his last 10, his rotations, the matchup", () => {
    expect(links(["Davion Mitchell 8 ass"], "DAL", "MIA")).toEqual([
      [
        ["Mitchell assists, last 10", `${SM}player=Davion%20Mitchell&stat=assists&period=last%2010%20games`],
        ["Mitchell rotations", "https://rotationkit.vercel.app/player?name=Davion%20Mitchell"],
        ["Mitchell vs Mavericks", `${SM}player=Davion%20Mitchell&view=gamelog&opponent=Mavericks`],
      ],
    ]);
  });
  it("GT-159: a moneyline: the team's last 10, the two teams this season", () => {
    expect(links(["Heat ML"], "DAL", "MIA")).toEqual([
      [
        ["Heat last 10", `${SM}player=Heat&period=last%2010%20games`],
        ["Heat vs Mavericks this season", `${SM}player=Heat&view=gamelog&opponent=Mavericks&period=this%20season`],
      ],
    ]);
  });
  it("GT-159: a dutch with two players: each once, one with two numbers has both; the same last name twice: whole names", () => {
    const labels = (picks: string[], ...teams: [string, string]) => links(picks, ...teams).map((g) => g.map(([l]) => l));
    expect(labels(["Acuff 30 pts", "George 25 pts", "Acuff 10 ass", "Acuff 32 pts"], "UTA", "SAC")).toEqual([
      ["Acuff points, last 10", "Acuff assists, last 10", "Acuff rotations", "Acuff vs Jazz"],
      ["George points, last 10", "George rotations", "George vs Kings"],
    ]);
    expect(labels(["Davion Mitchell 8 ass"], "CLE", "MIA")[0]![1]).toBe("Davion Mitchell rotations");
    expect(labels(["Acuff 4 4q pts", "Acuff 40 pts+ass", "Acuff 3 threes"], "UTA", "SAC")[0]!.slice(0, 3)).toEqual(["Acuff 4th quarter points, last 10", "Acuff stats, last 10", "Acuff threes, last 10"]);
    expect(links(["Acuff 4 4q pts"], "UTA", "SAC")[0]![0]![1]).toBe(`${SM}player=Darius%20Acuff%20Jr.&stat=points&quarter=in%20the%204th%20quarter&period=last%2010%20games`);
  });
  it("GT-159: no links for a pick not read, a player of another game, a team of another game", () => {
    expect(links(["Mitchell triple double", "Acuff 30 pts", "Celtics ML"], "DAL", "MIA")).toEqual([]);
  });
});

it("GT-159: a bet's picks on a game: its legs there, a dutch's too, each once; without legs its lines or its title", () => {
  const card = (more: object) => ({ key: "k", kind: "bet", title: "Herro 20 pts", game: "Mavericks @ Heat", pill: {}, lines: [], ...more });
  const leg = (text: string, game = "Mavericks @ Heat") => ({ text, game, gameIds: [], day: "2027-01-05", result: "pending" });
  const of = (more: object) => betsOn(betsByGame([card(more)]), "DAL", "MIA")[0]!;
  expect(of({}).picks).toEqual(["Herro 20 pts"]);
  const dutch = of({ kind: "dutch", title: "Heat guards", legs: [leg("Herro 20 pts"), leg("Mitchell 8 ass"), leg("Herro 20 pts"), leg("Acuff 30 pts", "Jazz @ Kings")] });
  expect(dutch.picks).toEqual(["Herro 20 pts", "Mitchell 8 ass"]);
  expect(dutch.legs, "a dutch is still written by its name").toBeUndefined();
  expect(of({ kind: "dutch", title: "Heat guards", lines: [leg("Herro 20 pts"), leg("Acuff 30 pts", "Jazz @ Kings")] }).picks).toEqual(["Herro 20 pts"]);
  expect(of({ kind: "rollover", game: "Mavericks @ Heat · Jazz @ Kings", legs: [leg("Herro 20 pts"), leg("Acuff 30 pts", "Jazz @ Kings")] }).picks).toEqual(["Herro 20 pts"]);
});

it("GT-159: StatMuse builder's file: name, ESPN's number and team; anything else is no list", () => {
  expect(readPlayersFile({ players: [{ name: "A B", espn: "12", team: "MIA", face: "x" }, { name: "No team", espn: "3" }] })).toEqual([{ name: "A B", espn: "12", team: "MIA" }]);
  for (const bad of [null, {}, { players: [] }, "x"]) expect(readPlayersFile(bad)).toBeNull();
});

it("GT-160: a number against the line", () => {
  expect([meets({ stats: ["ast"], side: "over", needed: 8 }, 8), meets({ stats: ["ast"], side: "over", needed: 8 }, 7), meets({ stats: ["ast"], side: "under", needed: 8 }, 8), meets({ stats: ["ast"], side: "under", needed: 8 }, 9)]).toEqual([true, false, true, false]);
});

describe("squaresOf", () => {
  const game = (id: string, date: string, s: Record<string, string>, home = true): StatGame => ({ id, date, home, opp: "DAL", oppName: "Dallas Mavericks", result: "W", score: "110-100", s });
  const games = [game("b", "2026-12-28T01:30Z", { AST: "9", PTS: "20", "3PT": "3-7" }, false), game("a", "2026-12-20T23:00Z", { AST: "7", PTS: "11", "3PT": "0-2" })];
  const of = (more: object) => squaresOf(games, { stats: ["ast"], side: "over", needed: 8, ...more });
  it("GT-160: oldest first, each with its number, green when it meets the line; a game after midnight is the night before's", () => {
    expect(of({})).toEqual([
      { id: "a", got: 7, won: false, day: "2026-12-20", opp: "DAL", home: true, tip: "Dec 20 · vs DAL" },
      { id: "b", got: 9, won: true, day: "2026-12-27", opp: "DAL", home: false, tip: "Dec 27 · @ DAL" },
    ]);
  });
  it("GT-164: the other team by the NBA's short name, not ESPN's", () => {
    const opp = (opp: string, oppName: string) => squaresOf([{ ...games[0]!, opp, oppName }], { stats: ["ast"], side: "over", needed: 8 })[0]!.opp;
    expect([opp("NY", "New York Knicks"), opp("UTAH", "Utah Jazz"), opp("LAC", "LA Clippers"), opp("POR", "Portland Trail Blazers"), opp("PHI", "Philadelphia 76ers")]).toEqual(["NYK", "UTA", "LAC", "POR", "PHI"]);
  });
  it("GT-160: an under is the other way round; threes made; a sum; a part of the game has no colour", () => {
    const won = (more: object) => of(more).map((s) => [s.got, s.won]);
    expect(won({ side: "under", needed: 8 })).toEqual([[7, true], [9, false]]);
    expect(won({ stats: ["3pm"], needed: 3 })).toEqual([[0, false], [3, true]]);
    expect(won({ stats: ["pts", "ast"], needed: 20 })).toEqual([[18, false], [29, true]]);
    expect(won({ part: "4q" })).toEqual([[7, undefined], [9, undefined]]);
    expect(won({ stats: ["stl"] }), "a number ESPN does not have").toEqual([]);
  });
});

it("GT-160: his last five are the ones before the menu's game, over two seasons when needed", async () => {
  const log = (season: string, dates: string[]) => ({
    filters: [{ name: "season", value: season, options: [{ value: "2027" }, { value: "2026" }] }],
    labels: ["AST"],
    events: Object.fromEntries(dates.map((d) => [d, { id: d, gameDate: d, atVs: "vs", gameResult: "W", score: "1-0", opponent: { abbreviation: "DAL" } }])),
    seasonTypes: [{ displayName: "Regular Season", categories: [{ type: "event", events: dates.map((d) => ({ eventId: d, stats: ["5"] })) }] }],
  });
  const asked: string[] = [];
  const from = (async (url: string) => {
    asked.push(url);
    return new Response(JSON.stringify(url.includes("season=2026") ? log("2026", ["2026-04-01T23:00Z", "2026-04-03T23:00Z"]) : log("2027", ["2026-12-01T23:00Z", "2026-12-20T23:00Z", "2026-12-28T23:00Z"])));
  }) as typeof fetch;
  expect((await getGames("1", "", 3, from, "2026-12-28T23:00:00Z")).map((g) => g.id)).toEqual(["2026-12-20T23:00Z", "2026-12-01T23:00Z", "2026-04-03T23:00Z"]);
  expect(asked.length).toBe(2);
});
