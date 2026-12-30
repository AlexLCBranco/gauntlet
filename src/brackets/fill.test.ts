import { createMapId } from "linkkit/src/domain/ids";
import { matchGrid, pickWinner } from "linkkit/src/domain/bracket";
import { fillBracket } from "linkkit/src/domain/filledBracket";
import type { LinkMap, NodeId } from "linkkit/src/domain/types";
import type { LiveBracket } from "calendarkit/src/data/cupLive";
import type { CalendarData } from "calendarkit/src/data/model";
import { TEAMS } from "calendarkit/src/data/teams";
import { describe, expect, it } from "vitest";

import { tableBefore } from "../standings/standings";
import { bracketMark, cupList, homeRow, playoffsList, seededWords, type BracketMark } from "./fill";

const id = (tri: string) => TEAMS.find((t) => t.tricode === tri)!.id;
const team = (tri: string, score: number) => ({ teamId: id(tri), tricode: tri, teamTricode: tri, score });
const WEST = ["OKC", "HOU", "LAL", "DEN", "LAC", "MIN", "GSW", "MEM", "SAC", "DAL", "PHX", "POR", "UTA", "SAS", "NOP"];
const EAST = ["BOS", "NYK", "CLE", "MIL", "IND", "ORL", "MIA", "ATL", "CHI", "TOR", "PHI", "DET", "BKN", "CHA", "WAS"];
/** Everyone meets everyone of the conference once on 20 December, and the one named first wins: so the table is that order. */
const games = [WEST, EAST].flatMap((c, k) =>
  c.flatMap((w, i) =>
    c.slice(i + 1).map((l, j) => ({ gameId: `00226${k}${String(i * 20 + j).padStart(4, "0")}`, gameType: "regular", status: "final", statusText: "Final", dateEt: "2026-12-20", startTimeUtc: "2026-12-20T23:00:00Z", awayTeam: team(l, 90), homeTeam: team(w, 110) })),
  ),
);
/** On the day itself the last beat the first: it must not count. */
const onTheDay = { gameId: "0022699999", gameType: "regular", status: "final", statusText: "Final", dateEt: "2026-12-22", startTimeUtc: "2026-12-22T23:00:00Z", awayTeam: team("NOP", 120), homeTeam: team("OKC", 80) };
const data = { games: [...games, onTheDay] } as unknown as CalendarData;
const { filled, places } = playoffsList(tableBefore(data, "2026-12-22").standings);

const made = (list: typeof filled): LinkMap => {
  const r = fillBracket(createMapId(), { width: 800, height: 600 }, list);
  if ("refused" in r) throw new Error(r.refused);
  return r.map;
};
const rows = (map: LinkMap, node: NodeId) => map.nodes[node]!.match!.slots.map((p) => (p ? map.players![p]!.name : null));
const drawn = (map: LinkMap) => matchGrid(map).map((round) => round.map((n) => rows(map, n)));
const pick = (map: LinkMap, a: string, b: string, winner: string) => {
  const node = matchGrid(map).flat().find((n) => rows(map, n).join() === [a, b].join())!;
  return pickWinner(map, node, a === winner ? 0 : 1)!;
};

describe("GT-154: the NBA playoffs as a bracket", () => {
  it("the seeds of the day: 7 to 10 in the play-in, 1 to 6 waiting in the first round", () => {
    const [playIn, last, first, second, conf, final] = drawn(made(filled));
    expect(playIn).toEqual([["Kings", "Mavericks"], ["Warriors", "Grizzlies"], ["Bulls", "Raptors"], ["Heat", "Hawks"]]);
    expect(last).toEqual([[null, null], [null, null]]);
    expect(first).toEqual([
      ["Thunder", null], ["Nuggets", "Clippers"], ["Lakers", "Wolves"], ["Rockets", null],
      ["Celtics", null], ["Bucks", "Pacers"], ["Cavaliers", "Magic"], ["Knicks", null],
    ]);
    expect([second!.length, conf!.length, final!.length]).toEqual([4, 2, 1]);
    expect(filled.rounds.map((r) => r.name)).toEqual(["Play-in", "Last spot", "First round", "Second round", "West and East finals", "NBA Finals"]);
  });
  it("the play-in's winner is seed 7; its loser meets the winner of 9 v 10 for seed 8", () => {
    let map = made(filled);
    map = pick(map, "Warriors", "Grizzlies", "Grizzlies").map;
    map = pick(map, "Kings", "Mavericks", "Kings").map;
    expect(drawn(map)[1]![0]).toEqual(["Warriors", "Kings"]);
    expect(drawn(map)[2]![3]).toEqual(["Rockets", "Grizzlies"]);
    map = pick(map, "Warriors", "Kings", "Kings").map;
    expect(drawn(map)[2]![0]).toEqual(["Thunder", "Kings"]);
  });
  it("the winner clicked again is taken back, and what hung on it with it", () => {
    let map = made(filled);
    map = pick(map, "Nuggets", "Clippers", "Clippers").map;
    map = pick(map, "Warriors", "Grizzlies", "Warriors").map;
    map = pick(map, "Lakers", "Wolves", "Lakers").map;
    map = pick(map, "Rockets", "Warriors", "Warriors").map;
    map = pick(map, "Lakers", "Warriors", "Warriors").map;
    expect(drawn(map)[4]![0]).toEqual([null, "Warriors"]);
    const back = pick(map, "Warriors", "Grizzlies", "Warriors");
    expect(back.cleared).toBe(2);
    expect(drawn(back.map)[4]![0]).toEqual([null, null]);
    expect(drawn(back.map)[3]![1]).toEqual(["Lakers", null]);
    expect(drawn(back.map)[3]![0]).toEqual([null, "Clippers"]);
  });
  it("home court in the last two rounds", () => {
    expect(places.Thunder).toEqual({ place: 1, pct: 1 });
    expect(homeRow(places, "conference finals", "Nuggets", "Lakers")).toBe(1);
    expect(homeRow(places, "conference finals", "Thunder", "Warriors")).toBe(0);
    // two play-in teams: the one that won the 7th seed (the bottom row), whatever its place was
    expect(homeRow(places, "conference finals", "Warriors", "Grizzlies")).toBe(1);
    // the Finals: more games won; level: nobody
    expect(homeRow(places, "finals", "Rockets", "Celtics")).toBe(1);
    expect(homeRow(places, "finals", "Thunder", "Knicks")).toBe(0);
    expect(homeRow(places, "finals", "Thunder", "Celtics")).toBeNull();
    expect(homeRow(places, "finals", "Renamed", "Celtics")).toBeNull();
  });
});

const side = (tri: string, seed: number) => ({ teamId: id(tri), seed: { teamId: id(tri), seed } });
const cup = (over: Record<string, object> = {}) =>
  ({
    matches: {
      "QF-West-1": { key: "QF-West-1", round: "QF", a: side("OKC", 1), b: side("LAL", 4), host: id("OKC") },
      "QF-West-2": { key: "QF-West-2", round: "QF", a: side("DEN", 2), b: side("HOU", 3), host: id("DEN") },
      "QF-East-1": { key: "QF-East-1", round: "QF", a: side("BOS", 1), b: side("MIA", 4), host: id("MIA") },
      "QF-East-2": { key: "QF-East-2", round: "QF", a: side("NYK", 2), b: undefined },
      "SF-West": { key: "SF-West", round: "SF" },
      "SF-East": { key: "SF-East", round: "SF" },
      F: { key: "F", round: "F" },
      ...over,
    },
  }) as unknown as LiveBracket;

describe("GT-154: the NBA Cup as a bracket", () => {
  it("the last eight; the games played have their winner", () => {
    const list = cupList(
      cup({
        "QF-West-1": { key: "QF-West-1", round: "QF", a: side("OKC", 1), b: side("LAL", 4), host: id("OKC"), winner: id("LAL"), score: [99, 104] },
        "QF-West-2": { key: "QF-West-2", round: "QF", a: side("DEN", 2), b: side("HOU", 3), host: id("DEN"), winner: id("DEN"), score: [120, 110] },
        "SF-West": { key: "SF-West", round: "SF", a: side("LAL", 4), b: side("DEN", 2), host: id("DEN"), winner: id("DEN"), score: [100, 101] },
      }),
    );
    const [eight, semis, final] = drawn(made(list));
    expect(eight).toEqual([["Thunder", "Lakers"], ["Nuggets", "Rockets"], ["Celtics", "Heat"], ["Knicks", ""]]);
    expect(semis).toEqual([["Lakers", "Nuggets"], [null, null]]);
    expect(final).toEqual([["Nuggets", null]]);
    expect(list.rounds[0]!.matches[0]!.hover).toBe("Lakers beat Thunder 104-99");
  });
  it("home is marked by the seeds, not where the schedule says otherwise, nor in the final", () => {
    const home = Object.fromEntries(cupList(cup()).rounds.flatMap((r) => r.matches.map((m) => [m.key, m.home])));
    expect(home).toEqual({ "QF-West-1": "better-seed", "QF-West-2": "better-seed", "QF-East-1": undefined, "QF-East-2": "better-seed", "SF-West": "better-seed", "SF-East": "better-seed", F: undefined });
  });
});

describe("GT-154: what a bracket widget keeps", () => {
  const mark: BracketMark = { kind: "nba-playoffs", day: "2026-12-22", before: true, filled, places };
  it("is plain JSON, and an ordinary map has none", () => {
    expect(JSON.parse(JSON.stringify(mark))).toEqual(mark);
    expect(bracketMark({ bracket: mark })).toBe(mark);
    expect([bracketMark({}), bracketMark(undefined), bracketMark({ newMap: "x" }), bracketMark({ bracket: { kind: "other" } })]).toEqual([null, null, null, null]);
  });
  it("says which day it was filled in from", () => {
    expect(seededWords(mark)).toBe("Standings before the games of Tue 22 Dec");
    expect(seededWords({ ...mark, before: false })).toBe("Standings of Tue 22 Dec");
    expect(seededWords({ ...mark, kind: "nba-cup" })).toBe("The Cup as it was on Tue 22 Dec");
  });
});
