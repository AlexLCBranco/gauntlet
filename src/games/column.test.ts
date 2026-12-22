import { expect, it } from "vitest";

import { COLUMN_GAP, standingUnder } from "./column";

const at = (id: string, place: number, y: number, h: number, x = 24) => ({ id, place, x, y, h });
const G = COLUMN_GAP;

it("GT-91: what still stands right under a grown widget follows it; a thing moved away, and all under it, stays", () => {
  const top = { place: 0, x: 24 };
  const [bets, box, nba] = [at("bets", 1, 100 + G, 200), at("box", 2, 300 + 2 * G, 30), at("nba", 3, 330 + 3 * G, 30)];
  expect(standingUnder(top, 100, [nba, bets, box])).toEqual(["bets", "box", "nba"]);
  expect(standingUnder({ place: 1, x: 24 }, 300 + G, [at("lines", 0, 0, 100), nba, box])).toEqual(["box", "nba"]);
  expect(standingUnder(top, 100, [{ ...bets, x: 700 }, box, nba])).toEqual([]);
  expect(standingUnder(top, 100, [bets, { ...box, y: 600 }, nba])).toEqual(["bets"]);
  expect(standingUnder(top, 100, [box, nba])).toEqual([]);
});
