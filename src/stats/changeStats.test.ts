import { describe, expect, it } from "vitest";

import { besideSpot, EMPTY_FIELDS, fieldsOf, gamesKey, orderStats } from "./changeStats";
import type { StatsQuestion } from "./espn";
import { labelsFor } from "./teamStats";

const MURRAY: StatsQuestion = { kind: "player", team: "", out: [{ espn: "3112335", name: "Nikola Jokic" }], espn: "3936299", player: "Jamal Murray", opp: "GS", last: 5, stats: ["PTS", "REB", "AST"] };
const WIZARDS: StatsQuestion = { kind: "players", team: "WSH", out: [], espn: "", player: "", opp: "", last: 0, stats: ["MIN", "PTS"] };

describe("the Stats window filled in from a card", () => {
  it("has every answer of a player's card", () => {
    expect(fieldsOf(MURRAY)).toEqual({ kind: "player", player: { espn: "3936299", name: "Jamal Murray" }, team: "", out: MURRAY.out, opp: "GS", last: "5", all: false, stats: ["PTS", "REB", "AST"] });
  });
  it("has every answer of a team's card, a whole season ticked", () => {
    expect(fieldsOf(WIZARDS)).toEqual({ kind: "players", player: null, team: "WSH", out: [], opp: "", last: "5", all: true, stats: ["MIN", "PTS"] });
  });
  it("leaves empty what an old card cannot tell", () => {
    expect(fieldsOf({ espn: "", player: "", opp: "SEA", last: 3, stats: ["PTS"] })).toEqual({ ...EMPTY_FIELDS, last: "3", all: false, stats: ["PTS"] });
  });
});

describe("the numbers' order", () => {
  it("is the picker's; a new number goes to its usual place", () => {
    expect(orderStats(["AST", "PTS", "STL", "MIN"])).toEqual(["MIN", "PTS", "AST", "STL"]);
    expect(orderStats(["PTS", "AST", "MIN"], ["PTS", "AST"])).toEqual(["MIN", "PTS", "AST"]);
  });
  it("is a team's own for its games, also when the card was a player's", () => {
    expect(orderStats(["REB", "OPP", "Result", "PTS"], ["MIN", "PTS", "REB"], labelsFor("games"))).toEqual(["Result", "PTS", "OPP", "REB"]);
    expect(orderStats(["Result", "AST", "PTS", "DIFF"], ["Result", "AST", "PTS"], labelsFor("games"))).toEqual(["Result", "AST", "PTS", "DIFF"]);
  });
  it("stays the card's own when it had one", () => {
    expect(orderStats(["AST", "PTS"], ["AST", "PTS"])).toEqual(["AST", "PTS"]);
    expect(orderStats(["PTS", "AST", "MIN"], ["AST", "REB", "PTS"])).toEqual(["AST", "PTS", "MIN"]);
  });
});

it("the same games: other numbers do not matter, anything else does", () => {
  expect(gamesKey({ ...MURRAY })).toBe(gamesKey(MURRAY));
  for (const other of [{ opp: "" }, { last: 6 }, { out: [] }, { espn: "1" }, { kind: "games" as const, team: "DEN" }]) expect(gamesKey({ ...MURRAY, ...other })).not.toBe(gamesKey(MURRAY));
});

describe("beside a card", () => {
  const page = { x: 0, y: 0, w: 1000, h: 800 };
  const size = { w: 300, h: 200 };
  it("right, else left, else under, else over", () => {
    expect(besideSpot({ x: 100, y: 100, w: 300, h: 200 }, size, [page])).toEqual({ x: 416, y: 100 });
    expect(besideSpot({ x: 600, y: 100, w: 300, h: 200 }, size, [page])).toEqual({ x: 284, y: 100 });
    expect(besideSpot({ x: 50, y: 100, w: 900, h: 200 }, size, [page])).toEqual({ x: 50, y: 316 });
    expect(besideSpot({ x: 50, y: 500, w: 900, h: 200 }, size, [page])).toEqual({ x: 50, y: 284 });
  });
  it("in what is seen first, then anywhere on the page", () => {
    const seen = { x: 0, y: 0, w: 500, h: 800 };
    expect(besideSpot({ x: 100, y: 100, w: 300, h: 200 }, size, [seen, page])).toEqual({ x: 100, y: 316 });
    expect(besideSpot({ x: 100, y: 100, w: 300, h: 600 }, size, [seen, page])).toEqual({ x: 416, y: 100 });
  });
});
