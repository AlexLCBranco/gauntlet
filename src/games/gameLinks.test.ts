import { expect, it } from "vitest";

import { boxScoreUrl, nbaDayUrl, nbaGameUrl, selfChatUrl } from "./gameLinks";

const G = { id: "0022600411", day: "2026-12-21", away: "NYK", home: "CLE" };

it("GT-91: the box score on Hoops Junkie and the game on NBA.com, as rotationkit and bettracker write them", () => {
  expect(boxScoreUrl(G)).toBe("https://hoopsjunkie.io/games/2026-12-21/nyk-vs-cle");
  expect(nbaGameUrl(G)).toBe("https://www.nba.com/game/nyk-vs-cle-0022600411/box-score");
  expect(nbaDayUrl("2026-04-03"), "GT-164: an older season's game").toBe("https://www.nba.com/games?date=2026-04-03");
});

it("GT-93: the SelfChat address equals what bettracker's own builder gave for the same games (rambleDay + rambleGameUrl, run 2026-12-22)", () => {
  const at = "https://selfchat.alexlcb.workers.dev/?ramble=game%3A2026-12-21%3A";
  const url = (away: string, home: string, cards: unknown[] = []) => selfChatUrl({ day: "2026-12-21", away, home }, cards);
  expect(url("NYK", "CLE")).toBe(`${at}cavaliers+vs+knicks`);
  expect(url("MIN", "PHI")).toBe(`${at}76ers+vs+timberwolves`);
  expect(url("POR", "LAL")).toBe(`${at}lakers+vs+trail+blazers`);
  // a bet on it: SelfChat lists the game by the words of the bet
  const other = { game: "Nuggets @ Bulls" };
  expect(url("NYK", "CLE", [other, { game: "NYK @ Cavs" }])).toBe(`${at}cavs+vs+nyk`);
  expect(url("NYK", "CLE", [{ game: "Nuggets @ Bulls · NYK @ Cavs" }, { game: "Knicks @ Cavaliers" }])).toBe(`${at}cavaliers+vs+knicks`);
  expect(url("NYK", "CLE", [other])).toBe(`${at}cavaliers+vs+knicks`);
  expect(url("NYK", "")).toBe("");
});
