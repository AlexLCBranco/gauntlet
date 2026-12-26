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
  // GT-78: bettracker's BT-145 answer: each piece with its game, and which wins are banked
  const piece = (text: string, game: string) => ({ text, game, situation: "pregame", odds: "1.50", stake: "R$ 10,00", pill: { label: "Won", tone: "win" }, actual: "" });
  const textOn = (c: unknown, away: string, home: string) => betsOn(betsByGame([c]), away, home)[0]!.text;
  it("a rollover over two games starts with the piece on this game", () => {
    const c = card("rollover:r", "Blazers @ Kings · Suns @ Grizzlies", { kind: "rollover", title: "Blazers ML + Coward 4 4q pts", lines: [piece("Blazers ML", "Blazers @ Kings"), piece("Coward 4 4q pts", "Suns @ Grizzlies")] });
    expect(textOn(c, "PHX", "MEM")).toBe("Coward 4 4q pts + Blazers ML");
    expect(textOn(c, "POR", "SAC")).toBe("Blazers ML + Coward 4 4q pts");
    expect(betsOn(betsByGame([c]), "PHX", "MEM")[0]!.rollover).toBe(true);
  });
  it("more than one piece on this game: those first, in their own order", () => {
    const c = card("rollover:r", "Blazers @ Kings · Suns @ Grizzlies", { kind: "rollover", title: "x", lines: [piece("Blazers ML", "Blazers @ Kings"), piece("Coward 4", "Suns @ Grizzlies"), piece("Fox 20", "Blazers @ Kings"), piece("Booker 25", "Suns @ Grizzlies")] });
    expect(textOn(c, "PHX", "MEM")).toBe("Coward 4 + Booker 25 + Blazers ML + Fox 20");
  });
  it("a dutch over two games too (its pieces are one or the other); on one game it keeps its name", () => {
    const over = (g2: string) => card("dutch:d", `Celtics @ Warriors · ${g2}`, { kind: "dutch", title: "Curry 30 / Jokic 10", lines: [piece("Curry 30", "Celtics @ Warriors"), piece("Jokic 10", g2)] });
    expect(textOn(over("Nuggets @ Bulls"), "DEN", "CHI")).toBe("Jokic 10 / Curry 30");
    expect(textOn(over("Celtics @ Warriors"), "BOS", "GSW")).toBe("Curry 30 / Jokic 10");
    expect(betsOn(betsByGame([over("Nuggets @ Bulls")]), "DEN", "CHI")[0]!.rollover).toBe(false);
  });
  it("a banked win says so, also a rollover bettracker counts as still open; a plain win, a loss and an open bet do not", () => {
    const of = (more: object) => betsOn(betsByGame([card("b", "Celtics @ Warriors", more)]), "BOS", "GSW")[0]!;
    expect(of({ pill: { label: "Won", tone: "win" }, settled: true, banked: true })).toMatchObject({ result: "Banked win", tone: "win" });
    expect(of({ kind: "rollover", pill: { label: "Open", tone: "pending" }, settled: false, banked: true })).toMatchObject({ result: "Banked win", tone: "win" });
    expect(of({ pill: { label: "Won", tone: "win" }, settled: true, banked: false }).result).toBe("Won");
    expect(of({ pill: { label: "Lost", tone: "loss" }, settled: true, banked: false }).result).toBe("Lost");
    expect(of({ banked: false }).result).toBe("");
  });
  // GT-126: bettracker's BT-228 answer (v0.281.0): a ladder's pill is "Lives", "Dead" or "Cashed <amount>"
  it("a ladder lives, is dead or cashed; a rollover or a bet still open says nothing", () => {
    const of = (more: object) => betsOn(betsByGame([card("rollover:l", "Celtics @ Warriors", { kind: "ladder", title: "Ladder ×2", banked: false, ...more })]), "BOS", "GSW")[0]!;
    expect(of({ pill: { label: "Lives", tone: "alive" } })).toMatchObject({ text: "Ladder ×2", result: "Lives", tone: "alive", rollover: false });
    expect(of({ pill: { label: "Dead", tone: "loss" }, settled: true })).toMatchObject({ result: "Dead", tone: "loss" });
    expect(of({ pill: { label: "Cashed H$ 850,00", tone: "win" }, settled: true })).toMatchObject({ result: "Cashed H$ 850,00", tone: "win" });
    expect(of({ kind: "rollover", pill: { label: "Open", tone: "pending" } })).toMatchObject({ result: "", tone: "pending" });
    expect(of({ kind: "bet" })).toMatchObject({ result: "", tone: "pending" });
  });
  it("says the label when a bet has no text", () => {
    expect(betsOn(betsByGame([card("b", "Celtics @ Warriors", { title: "", label: "buzzer beater" })]), "BOS", "GSW")[0]!.text).toBe("buzzer beater");
  });
});

it("betUrl: bettracker's Bets page on the day, with the bet picked", () => {
  expect(betUrl("2026-12-18", { key: "dutch:a b" })).toBe("/bets?day=2026-12-18&sel=dutch%3Aa%20b");
  // GT-106: listed under a later day now, so not on that day's page
  expect(betUrl("2026-12-18", { key: "rollover:r", moved: true })).toBe("/bets?sel=rollover%3Ar");
});

it("GT-106: a ladder that went on to a later day is on its earlier game too, after the day's own bets", () => {
  const bets = betsByGame([card("bet:1", "Celtics @ Warriors")], [card("rollover:r", "Celtics @ Warriors", { kind: "rollover" }), card("rollover:q", "Nuggets @ Bulls")]);
  expect(betsOn(bets, "BOS", "GSW").map((b) => [b.key, !!b.moved])).toEqual([["bet:1", false], ["rollover:r", true]]);
  expect(betsOn(bets, "DEN", "CHI").map((b) => b.key)).toEqual(["rollover:q"]);
});
