import { expect, it } from "vitest";

import { boxScoreUrl, nbaGameUrl } from "./gameLinks";

const G = { id: "0022600411", day: "2026-12-21", away: "NYK", home: "CLE" };

it("GT-91: the box score on Hoops Junkie and the game on NBA.com, as rotationkit and bettracker write them", () => {
  expect(boxScoreUrl(G)).toBe("https://hoopsjunkie.io/games/2026-12-21/nyk-vs-cle");
  expect(nbaGameUrl(G)).toBe("https://www.nba.com/game/nyk-vs-cle-0022600411/box-score");
});
