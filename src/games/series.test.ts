import { calendarDataFromRaw } from "calendarkit/src/data/load";
import { describe, expect, it } from "vitest";

import { usableRoster, type Roster } from "../rosters/rosters";
import saved from "./fixtures/series.json";
import { closeSeriesBox, readGameBoards, setSeriesBox } from "./gameBoards";
import { barSeries, playedWords, rotationsGame } from "./series";

// The saved schedule of 2026-12-25 (only Knicks–Cavaliers and Nuggets–Warriors).
const data = calendarDataFromRaw(saved);
const game = (id: string) => data.games.find((g) => g.gameId === id)!;
const say = (id: string, hide = false) => barSeries(data, game(id), hide)!;
const squares = (id: string, hide = false) => say(id, hide).squares.map((q) => `${q.winner || "-"}${q.here ? "*" : ""}`);

describe("GT-95: the series in the bar", () => {
  it("2–0 with two to come: which game, who leads, the winners' letters, tonight's marked", () => {
    expect(say("0022600014").words).toBe("Game 3 of 4 · GSW leads 2–0");
    expect(squares("0022600014")).toEqual(["GSW", "GSW", "-*", "-"]);
    expect(say("0022600014").before).toEqual(["0022600127", "0022601223"]);
  });
  it("the first game says so", () => {
    expect(say("0022600127").words).toBe("First game between them this season.");
    expect(squares("0022600127")).toEqual(["GSW*", "GSW", "-", "-"]);
    expect(say("0022600127").before).toEqual([]);
  });
  it("a game the bar knows is over counts before the schedule says so", () => {
    const g = game("0022600014");
    const over = { ...g, status: "final" as const, awayTeam: { ...g.awayTeam, score: 120 }, homeTeam: { ...g.homeTeam, score: 100 } };
    expect(barSeries(data, over, false)).toMatchObject({ words: "Game 3 of 4 · GSW leads 2–1", squares: [{}, {}, { winner: "DEN" }, {}] });
  });
  it("a game that is over opens on Hoop Rotations; one to come has no page there", () => {
    expect([rotationsGame(game("0022600127")), rotationsGame(game("0022600014"))]).toEqual(["https://rotationkit.vercel.app/?game=0022600127", undefined]);
  });
  it("a hidden score is in neither the words nor the squares", () => {
    expect([say("0022600411").words, squares("0022600411")]).toEqual(["Game 4 of 4 · Series split 2–2", ["NYK", "CLE", "NYK", "CLE*"]]);
    expect([say("0022600411", true).words, squares("0022600411", true)]).toEqual(["Game 4 of 4 · NYK leads 2–1", ["NYK", "CLE", "NYK", "-*"]]);
  });
});

describe("GT-95: how many of the earlier games he played", () => {
  const before = say("0022600411").before;
  const brunson = { id: 1628973, name: "Brunson", full: "Jalen Brunson", gp: 28, min: 35.3 };
  /** The site's answer for the Knicks (the real file made short: scripts/roster.test.mjs), their other games between. */
  const with_ = (on: string | undefined): Roster => usableRoster({ api: 1, season: "2026-27", team: "NYK", stamp: "s", games: [["0022600002", "2026-10-20", "PHI", "NYK"], ...before.map((id) => [id, "2026-11-07", "NYK", "CLE"])], players: [{ ...brunson, on: on && `0${on}` }] }, "2026-27/NYK")!;
  const nyk = with_("111");
  it("all three", () => {
    expect(playedWords(brunson, before, nyk)).toBe("Brunson played all 3");
  });
  it("some, none, two games and one", () => {
    expect(playedWords(brunson, before, with_("010"))).toBe("Brunson played 1 of 3");
    expect(playedWords(brunson, before, with_("000"))).toBe("Brunson played none of the 3");
    expect(playedWords(brunson, before.slice(1), with_("011"))).toBe("Brunson played both");
    expect(playedWords(brunson, before.slice(0, 1), with_("100"))).toBe("Brunson played in the earlier game");
    expect(playedWords(brunson, before.slice(0, 1), with_("000"))).toBe("Brunson missed the earlier game");
  });
  it("never a guess: no roster, an old answer, a game the file does not have, no earlier game: nothing is said", () => {
    expect([playedWords(brunson, before, null), playedWords(brunson, before, with_(undefined)), playedWords(brunson, [...before, "0022609999"], nyk), playedWords(brunson, [], nyk)]).toEqual(["", "", "", ""]);
  });
});

it("GT-95: the box is kept with the game's line, and its ✕ takes it off; a broken one is no box", () => {
  let text = JSON.stringify({ "0022600014": { away: "Nuggets", home: "Warriors", day: "2026-12-25", made: 1 } });
  const store = { getItem: () => text, setItem: (_: string, v: string) => void (text = v) };
  setSeriesBox("0022600014", { x: 10, y: 90, out: [{ id: 1, name: "B", full: "A B", team: "DEN" }] }, store);
  expect(readGameBoards(store)["0022600014"]!.series).toEqual({ x: 10, y: 90, out: [{ id: 1, name: "B", full: "A B", team: "DEN" }] });
  closeSeriesBox("0022600014", store);
  expect(readGameBoards(store)["0022600014"]).toEqual({ away: "Nuggets", home: "Warriors", day: "2026-12-25", made: 1 });
  setSeriesBox("another", { x: 1, y: 1 }, store);
  expect(Object.keys(readGameBoards(store))).toEqual(["0022600014"]);
  text = JSON.stringify({ "0022600014": { series: { x: "a" } } });
  expect(readGameBoards(store)["0022600014"]!.series).toBeUndefined();
});
