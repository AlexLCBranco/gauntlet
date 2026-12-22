import { describe, expect, it } from "vitest";

import type { PlayedGame } from "../rosters/rosters";
import type { ListedGame } from "./gameBoards";
import { PAST_LINES, pastBoards, type ThisGame } from "./pastGames";

const game: ThisGame = { id: "0022600411", day: "2026-12-21", away: "Knicks", home: "Cavaliers", awayTri: "NYK", homeTri: "CLE" };
const b = (id: string, day: string, away: string, home: string): ListedGame => ({ id, day, away, home, made: 1 });
const played: PlayedGame[] = [
  ["0022600100", "2026-10-30", "NYK", "BOS"],
  ["0022600191", "2026-11-07", "CLE", "NYK"],
  ["0022600218", "2026-11-11", "NYK", "CLE"],
  ["0022600411", "2026-12-21", "NYK", "CLE"],
  ["0022600900", "2027-02-01", "CLE", "NYK"],
];

describe("GT-87: the three groups of Past boards", () => {
  const boards = [
    b("0022600411", "2026-12-21", "Knicks", "Cavaliers"),
    b("0022600191", "2026-11-07", "Cavaliers", "Knicks"),
    b("0022600100", "2026-10-30", "Knicks", "Celtics"),
    b("0022600300", "2026-12-01", "Heat", "Knicks"),
    b("0022600301", "2026-12-02", "Cavaliers", "Heat"),
    b("0022600302", "2026-12-03", "Bulls", "Heat"),
    b("0022600500", "2026-12-28", "Knicks", "Bulls"),
  ];
  it("their earlier games, with and without a board; then the away team's and the home team's other boards; newest first, never this game or a later one", () => {
    const p = pastBoards(game, boards, played);
    expect(p.between.map((g) => [g.day, !!g.board])).toEqual([["2026-11-11", false], ["2026-11-07", true]]);
    expect(p.away.map((x) => x.id)).toEqual(["0022600300", "0022600100"]);
    expect(p.home.map((x) => x.id)).toEqual(["0022600301"]);
  });
  it("without Hoop Rotations' answer their boards are still there; last season's is not one of this season's games", () => {
    const old = b("0022500050", "2025-11-01", "Knicks", "Cavaliers");
    const p = pastBoards(game, [...boards, old], []);
    expect(p.between.map((g) => g.id)).toEqual(["0022600191"]);
    expect(p.away.map((x) => x.id)).toContain(old.id);
  });
  it("at most ten lines a group; nothing at all with no boards and no games", () => {
    const many = Array.from({ length: 14 }, (_, i) => b(`00226007${String(i).padStart(2, "0")}`, `2026-11-${String(i + 10)}`, "Knicks", "Heat"));
    const p = pastBoards(game, many, []);
    expect([p.away.length, p.away[0]!.day]).toEqual([PAST_LINES, "2026-11-23"]);
    expect(pastBoards(game, [], [])).toEqual({ between: [], away: [], home: [] });
  });
});
