import { expect, it } from "vitest";

import type { Kept, Line } from "../rosters/rosters";
import { factSheet, restMarks } from "./factSheet";

const l = (id: number, full: string, status: Line["status"], mine = false, why = ""): Line => ({ id, name: full, full, gp: 10, min: 30, status, why, mine });
const kept = (at: number, late: boolean, away: Line[], home: Line[] = []): Kept => ({ at, late, away, home, hidden: [] });
const nyk = { tri: "NYK", name: "Knicks", score: 100, rest: ["B2B night 2"], odds: 2.15 };
const cle = { tri: "CLE", name: "Cavaliers", score: 107, rest: [], odds: null };

it("GT-87: the fact sheet of a finished game: teams, score, rest, odds, who was out and whose mark it was", () => {
  const r = kept(50, false, [l(1, "Jalen Brunson", "out", false, "wrist"), l(2, "Josh Hart", "questionable", true), l(3, "OG Anunoby", "", true), l(4, "Mikal Bridges", "")]);
  const f = factSheet("0022600411", "2026-12-21", 99, nyk, cle, [kept(80, true, []), r, kept(20, false, [])]);
  expect(f).toEqual({
    v: 1,
    game: "0022600411",
    day: "2026-12-21",
    at: 99,
    away: {
      ...nyk,
      players: [
        { id: 1, full: "Jalen Brunson", status: "out", why: "wrist", mine: false },
        { id: 2, full: "Josh Hart", status: "questionable", why: "", mine: true },
        { id: 3, full: "OG Anunoby", status: "playing", why: "", mine: true },
      ],
    },
    home: { ...cle, players: [] },
    roster: { at: 50, late: false },
  });
  // it goes into the board's own record as it is
  expect(JSON.parse(JSON.stringify(f))).toEqual(f);
});

it("GT-87: no roster on the board: no players; one first seen after the start says so", () => {
  expect(factSheet("g", "d", 1, nyk, cle, [])).toMatchObject({ away: { players: null }, home: { players: null }, roster: null });
  expect(factSheet("g", "d", 1, nyk, cle, [kept(80, true, [])]).roster).toEqual({ at: 80, late: true });
});

it("GT-87: the bar's rest marks in words", () => {
  expect(restMarks({ night: "2", stretch: "4in6/2", days: "3", side: "after" })).toEqual(["B2B night 2", "4in6 game 2", "3d off before"]);
  expect(restMarks({ days: "4", side: "before" })).toEqual(["4d off after"]);
  expect(restMarks({})).toEqual([]);
});
