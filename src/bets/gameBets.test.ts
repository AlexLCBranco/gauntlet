import { describe, expect, it } from "vitest";

import { betsByGame, betsOn, betUrl } from "./gameBets";

// GT-71: which of a day's bets are on a game. The cards are as bettracker's /bets/api/cards gives them.

const card = (key: string, game: string, more: object = {}) => ({ key, kind: "bet", title: key, game, odds: "1.90", stake: "R$ 100,00", money: "real", pill: { label: "Pending", tone: "pending" }, settled: false, label: "", lines: [], ...more });
const keys = (cards: unknown[], away: string, home: string) => betsOn(betsByGame(cards), away, home).map((b) => b.key);

describe("betsByGame", () => {
  it("one game: under that game only, whatever money it was made with", () => {
    const cards = [card("bet:1", "Celtics @ Warriors"), card("bet:2", "Celtics @ Warriors", { money: "hypothetical", stake: "H$ 50,00" }), card("bet:3", "Nuggets @ Bulls", { money: "bonus" })];
    expect(keys(cards, "BOS", "GSW")).toEqual(["bet:1", "bet:2"]);
    expect(keys(cards, "DEN", "CHI")).toEqual(["bet:3"]);
    expect(keys(cards, "LAL", "LAC")).toEqual([]);
  });
  it("two games: under each of them, once", () => {
    for (const game of ["Celtics @ Warriors · Nuggets @ Bulls", "Celtics @ Warriors / Nuggets @ Bulls", "Celtics @ Warriors · GSW vs BOS · Nuggets @ Bulls"]) {
      expect(keys([card("bet:1", game)], "BOS", "GSW"), game).toEqual(["bet:1"]);
      expect(keys([card("bet:1", game)], "DEN", "CHI"), game).toEqual(["bet:1"]);
    }
  });
  it("the teams however they were typed, in either order", () => {
    for (const game of ["Cavs @ Sixers", "CLE vs PHI", "philadelphia 76ers v Cleveland Cavaliers", "Cleveland @ Philly", "cavs@76ers", "Cavs x Sixers"]) expect(keys([card("b", game)], "CLE", "PHI"), game).toEqual(["b"]);
    expect(keys([card("b", "Clippers @ Trail Blazers")], "LAC", "POR")).toEqual(["b"]);
  });
  it("no game, a city two teams share, another sport, a broken card: under nothing", () => {
    for (const game of ["", "Celtics", "LA @ Celtics", "Los Angeles @ Celtics", "Flamengo x Palmeiras", "Celtics @ Celtics"]) expect(betsByGame([card("b", game)]).size, game).toBe(0);
    expect(betsByGame([null, 3, {}, { key: "b" }, { game: "Celtics @ Warriors" }]).size).toBe(0);
  });
  it("a dutch and a rollover are one line each, with their name", () => {
    const cards = [
      card("dutch:d", "Celtics @ Warriors", { kind: "dutch", title: "Curry points", odds: "1.75", lines: [{}, {}] }),
      card("rollover:r", "Celtics @ Warriors · Nuggets @ Bulls", { kind: "rollover", title: "Tatum 25+ pts + Jokic 10+ ast", lines: [{}, {}] }),
    ];
    expect(betsOn(betsByGame(cards), "BOS", "GSW").map((b) => [b.text, b.odds])).toEqual([["Curry points", "1.75"], ["Tatum 25+ pts + Jokic 10+ ast", "1.90"]]);
    expect(keys(cards, "DEN", "CHI")).toEqual(["rollover:r"]);
  });
  it("the result shows only once settled; a cash-out says what it paid", () => {
    const g = "Celtics @ Warriors";
    const of = (more: object) => betsOn(betsByGame([card("b", g, more)]), "BOS", "GSW")[0]!;
    expect(of({}).result).toBe("");
    expect(of({ pill: { label: "Open", tone: "pending" }, settled: false }).result).toBe("");
    expect(of({ pill: { label: "Won", tone: "win" }, settled: true })).toMatchObject({ result: "Won", tone: "win" });
    expect(of({ pill: { label: "Lost", tone: "loss" }, settled: true })).toMatchObject({ result: "Lost", tone: "loss" });
    expect(of({ pill: { label: "Cash-out", tone: "loss" }, settled: true, cashout: { text: "Cashed out R$ 85,00" } }).result).toBe("Cashed out R$ 85,00");
    // an answer from before bettracker said `settled`
    expect(of({ settled: undefined }).result).toBe("");
  });
  it("says the label when a bet has no text", () => {
    expect(betsOn(betsByGame([card("b", "Celtics @ Warriors", { title: "", label: "buzzer beater" })]), "BOS", "GSW")[0]!.text).toBe("buzzer beater");
  });
});

it("betUrl: bettracker's Bets page on the day, with the bet picked", () => {
  expect(betUrl("2026-12-18", "dutch:a b")).toBe("/bets?day=2026-12-18&sel=dutch%3Aa%20b");
});
