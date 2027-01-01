import { describe, expect, it } from "vitest";

import { betsByGame, betsOn, betsOnMatch, betUrl, cardLines, pairsAsOne, plannedOn, startWords, wordsOf } from "./gameBets";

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
  it("GT-144: a bet logged twice is two lines, each marked, with its own stake and result", () => {
    const [g, title] = ["Jazz @ Kings", "Acuff 30 pts or 10 ass"];
    const cards = [card("bet:1", g, { title, twice: true, stake: "H$ 1.000,00" }), card("bet:2", g, { title, twice: true, stake: "H$ 500,00", settled: true, pill: { label: "Won", tone: "win" } }), card("bet:3", g)];
    expect(betsOn(betsByGame(cards), "UTA", "SAC").map((b) => [b.key, b.text, b.twice, b.stake, b.result])).toEqual([["bet:1", title, true, "H$ 1.000,00", ""], ["bet:2", title, true, "H$ 500,00", "Won"], ["bet:3", "bet:3", undefined, "R$ 100,00", ""]]);
  });
  it("GT-161: a bet logged twice is one line while both say the same, the first one's; two once they differ", () => {
    const [g, title] = ["Jazz @ Kings", "Acuff 30 pts or 10 ass"];
    const won = { settled: true, pill: { label: "Won", tone: "win" } };
    const of = (...more: object[]) => pairsAsOne(betsOn(betsByGame(more.map((m, i) => card(`bet:${i + 1}`, g, { title, twice: true, ...m }))), "UTA", "SAC")).map((b) => [b.key, !!b.both]);
    expect(of({}, {})).toEqual([["bet:1", true]]);
    expect(of(won, won)).toEqual([["bet:1", true]]);
    expect(of({}, won)).toEqual([["bet:1", false], ["bet:2", false]]);
    expect(of({}, { stake: "H$ 500,00" })).toEqual([["bet:1", false], ["bet:2", false]]);
    expect(of({ twice: undefined }, { twice: undefined }), "two bets that only look the same").toEqual([["bet:1", false], ["bet:2", false]]);
    expect(of({}, {}, {}, {}), "two pairs").toEqual([["bet:1", true], ["bet:3", true]]);
    expect(of({}, { title: "Other" }, {})).toEqual([["bet:1", true], ["bet:2", false]]);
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
  // GT-136: bettracker's BT-239 answer (v0.292.0): the ladder's own status, and how its bet on each game stands
  it("a ladder is alive while it waits on this game, lives once that bet won, and is dead or cashed when over", () => {
    const of = (home: string, more: object) => betsOn(betsByGame([card("rollover:l", "Celtics @ Warriors · Nuggets @ Bulls", { kind: "ladder", title: "Ladder ×2", banked: false, ...more })]), home === "GSW" ? "BOS" : "DEN", home)[0]!;
    const games = [{ game: "Celtics @ Warriors", result: "won", label: "Lives" }, { game: "Nuggets @ Bulls", result: "pending", label: "Alive" }];
    const alive = { pill: { label: "Alive H$ 15.337,14", tone: "alive" }, ladder: { state: "alive", label: "Alive H$ 15.337,14", amount: 15337.14, money: "hypothetical", games } };
    expect(of("GSW", alive)).toMatchObject({ result: "Lives", tone: "win", open: true });
    expect(of("CHI", alive)).toMatchObject({ result: "Alive", tone: "alive", open: true });
    const over = (label: string, tone: string, state: string) => ({ settled: true, pill: { label, tone }, ladder: { state, label, games: [{ ...games[0]!, label: "Won" }, { game: "Nuggets @ Bulls", result: "lost", label: "Lost" }] } });
    expect(of("CHI", over("Dead", "loss", "dead"))).toMatchObject({ result: "Dead", tone: "loss", open: false });
    expect(of("GSW", over("Cashed H$ 850,00", "win", "cashed"))).toMatchObject({ result: "Cashed H$ 850,00", tone: "win" });
  });
  it("a kept answer from before BT-239: a ladder still going is alive; a rollover or a bet still open says nothing", () => {
    const of = (more: object) => betsOn(betsByGame([card("rollover:l", "Celtics @ Warriors", { kind: "ladder", title: "Ladder ×2", banked: false, ...more })]), "BOS", "GSW")[0]!;
    expect(of({ pill: { label: "Lives", tone: "alive" } })).toMatchObject({ text: "Ladder ×2", result: "Alive", tone: "alive", rollover: false });
    expect(of({ pill: { label: "Dead", tone: "loss" }, settled: true })).toMatchObject({ result: "Dead", tone: "loss" });
    expect(of({ pill: { label: "Cashed H$ 850,00", tone: "win" }, settled: true })).toMatchObject({ result: "Cashed H$ 850,00", tone: "win" });
    expect(of({ kind: "rollover", pill: { label: "Open", tone: "pending" } })).toMatchObject({ result: "", tone: "pending" });
    expect(of({ kind: "bet" })).toMatchObject({ result: "", tone: "pending" });
  });
  it("says the label when a bet has no text", () => {
    expect(betsOn(betsByGame([card("b", "Celtics @ Warriors", { title: "", label: "buzzer beater" })]), "BOS", "GSW")[0]!.text).toBe("buzzer beater");
  });
});

// GT-134: bettracker's BT-244 answer: every leg apart, with its own game, day and result
describe("the legs of a bet on more than one game", () => {
  const leg = (text: string, game: string, gameId: string, result = "pending", day = "2026-12-26") => ({ bet: text, text, game, gameIds: gameId ? [gameId] : [], day, result, odds: "" });
  const shai = (result = "won") => leg("Shai 30 pts", "Thunder @ Nuggets", "okc", result, "2026-12-25");
  const grizzlies = leg("Grizzlies ML", "Grizzlies @ Clippers", "mem");
  const roll = (more: object = {}) => card("rollover:r", "Thunder @ Nuggets · Grizzlies @ Clippers", { kind: "rollover", title: "Shai 30 pts + Grizzlies ML", legs: [shai(), grizzlies], ...more });
  const start = (id: string) => (id === "mem" ? "00:30" : "");
  const words = (c: unknown, away: string, home: string, id = "") => wordsOf(betsOn(betsByGame([c]), away, home, id)[0]!, start).map((w) => (w.dim ? `(${w.text})` : w.text));

  it("this game's leg first and bright, a leg that ended dim with its result", () => {
    expect(words(roll(), "MEM", "LAC", "mem")).toEqual(["Grizzlies ML", "(+ Shai 30 pts · won)"]);
    expect(words(roll({ legs: [shai("lost"), grizzlies] }), "MEM", "LAC", "mem")).toEqual(["Grizzlies ML", "(+ Shai 30 pts · lost)"]);
    expect(words(roll({ legs: [shai("void"), grizzlies] }), "MEM", "LAC", "mem")).toEqual(["Grizzlies ML", "(+ Shai 30 pts · money back)"]);
  });
  it("a leg still to end says when its game starts; a bet that is over waits for nothing", () => {
    expect(words(roll(), "OKC", "DEN", "okc")).toEqual(["Shai 30 pts", "(+ Grizzlies ML · 00:30)"]);
    expect(words(roll({ settled: true, pill: { label: "Lost", tone: "loss" } }), "OKC", "DEN", "okc")).toEqual(["Shai 30 pts", "(+ Grizzlies ML)"]);
  });
  it("two games of the same teams are told apart by the NBA's id", () => {
    const c = roll({ kind: "bet", title: "x", legs: [leg("Morant 20", "Grizzlies @ Clippers", "first", "won"), grizzlies] });
    expect(words(c, "MEM", "LAC", "mem")).toEqual(["Grizzlies ML", "(+ Morant 20 · won)"]);
    expect(words(c, "MEM", "LAC", "first")).toEqual(["Morant 20", "(+ Grizzlies ML · 00:30)"]);
  });
  it("a ladder: its name apart, and only the legs of the rung on this game", () => {
    const c = roll({ kind: "ladder", title: "Ladder ×2", pill: { label: "Lives", tone: "alive" }, legs: [shai(), grizzlies, leg("Heat ML", "Heat @ Bulls", "mia")] });
    expect(betsOn(betsByGame([c]), "MEM", "LAC", "mem")[0]).toMatchObject({ ladder: "Ladder ×2", result: "Alive" });
    expect(words(c, "MEM", "LAC", "mem")).toEqual(["Grizzlies ML", "(+ Heat ML)"]);
    expect(words(c, "OKC", "DEN", "okc")).toEqual(["Shai 30 pts"]);
  });
  it("all legs on this game, a dutch, an answer with no legs: the line as before", () => {
    for (const c of [roll({ legs: [grizzlies, leg("Morant 20", "Grizzlies @ Clippers", "mem")] }), roll({ kind: "dutch" }), roll({ legs: undefined })]) expect(words(c, "MEM", "LAC", "mem")).toEqual(["Shai 30 pts + Grizzlies ML"]);
  });
  it("startWords: the time in São Paulo, with the day when it is another one (a night runs until 5:00)", () => {
    expect(startWords("2026-12-27T03:30:00Z", "2026-12-26")).toBe("00:30");
    expect(startWords("2026-12-27T01:00:00Z", "2026-12-25")).toBe("Sat 26 Dec, 22:00");
    expect(startWords(null, "2026-12-25")).toBe("");
  });
});

// GT-135: bettracker's BT-244 answer: the picks planned for the day
it("plannedOn: a game with placed bets only, planned picks only, and both", () => {
  const pick = (id: string, game: string, more: object = {}) => ({ id, planned: true, text: `${id} pick`, game, gameIds: [], odds: "", state: "waiting", ...more });
  const bets = betsByGame([card("bet:1", "Celtics @ Warriors"), card("bet:2", "Nuggets @ Bulls")]);
  const planned = [pick("a", "Celtics @ Warriors", { odds: "1.80" }), pick("b", "Cavs @ Sixers"), pick("c", "GSW vs BOS", { state: "not-placed" }), pick("none", ""), null, { game: "Cavs @ Sixers" }];
  const count = (away: string, home: string) => [betsOn(bets, away, home).length, plannedOn(planned, `${away} @ ${home}`).length];
  expect(count("DEN", "CHI")).toEqual([1, 0]);
  expect(count("CLE", "PHI")).toEqual([0, 1]);
  expect(count("BOS", "GSW")).toEqual([1, 2]);
  expect(plannedOn(planned, "BOS @ GSW")).toEqual([{ id: "a", text: "a pick", odds: "1.80", over: false }, { id: "c", text: "c pick", odds: "", over: true }]);
  // an answer from before
  expect(plannedOn(undefined, "BOS @ GSW")).toEqual([]);
  expect(plannedOn(planned, "undefined @ undefined")).toEqual([]);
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

describe("GT-145: the bets on a football match", () => {
  const names = ["Coventry City", "Coventry", "COV", "Chelsea", "CHE"];
  const on = (cards: unknown[], moved: unknown[] = []) => betsOnMatch(cards, moved, names).map((b) => b.key);

  it("however the bet writes the two teams, in either order", () => {
    const cards = [card("bet:1", "Coventry x Chelsea"), card("bet:2", "Chelsea vs Coventry City"), card("bet:3", "Arsenal x Everton"), card("bet:4", "COV x che")];
    expect(on(cards)).toEqual(["bet:1", "bet:2", "bet:4"]);
  });

  it("one of the two teams is enough: a team plays once a day", () => {
    expect(on([card("bet:1", "Coventry x Chelsea FC")])).toEqual(["bet:1"]);
  });

  it("an NBA game is never one, nor a text that is no game", () => {
    expect(on([card("bet:1", "Knicks @ Cavaliers"), card("bet:2", "Chelsea"), card("bet:3", "")])).toEqual([]);
  });

  it("a rollover with a leg on it says that leg first; one listed under a later day comes after", () => {
    const roll = card("rollover:1", "Knicks @ Cavaliers · Coventry x Chelsea", { kind: "rollover", title: "Two in a row", lines: [{ text: "Knicks ML", game: "Knicks @ Cavaliers" }, { text: "Chelsea ML", game: "Coventry x Chelsea" }] });
    const got = betsOnMatch([roll], [card("bet:9", "Coventry x Chelsea")], names);
    expect(got.map((b) => [b.key, b.text, !!b.moved])).toEqual([["rollover:1", "Chelsea ML + Knicks ML", false], ["bet:9", "bet:9", true]]);
  });

  it("GT-165: in short for its card: what was bet, ×2 for one logged twice, how it came out; not that when the score is hidden", () => {
    const g = "Coventry x Chelsea";
    const won = { settled: true, pill: { label: "Won", tone: "win" } };
    const cards = [card("bet:1", g, { title: "Chelsea G", twice: true, ...won }), card("bet:2", g, { title: "Chelsea G", twice: true, ...won }), card("bet:3", g, { title: "Chelsea 2h G", settled: true, pill: { label: "Lost", tone: "loss" } }), card("bet:4", g, { title: "Over 2.5" }), card("bet:5", g, { title: "Draw", settled: true, pill: { label: "Lost", tone: "loss" }, cashout: { text: "Cashed out R$ 85,00" } })];
    const lines = betsOnMatch(cards, [], names);
    expect(cardLines(lines, () => "")).toEqual(["Chelsea G ×2 · won", "Chelsea 2h G · lost", "Over 2.5", "Draw · cashed out R$ 85,00"]);
    expect(cardLines(lines, () => "", true)).toEqual(["Chelsea G ×2", "Chelsea 2h G", "Over 2.5", "Draw"]);
  });

  it("the picks planned on it", () => {
    const planned = [{ id: "1", text: "Chelsea ML", game: "Coventry x Chelsea", state: "waiting" }, { id: "2", text: "Knicks ML", game: "Knicks @ Cavaliers", state: "waiting" }];
    expect(plannedOn(planned, "", names).map((p) => p.id)).toEqual(["1"]);
  });
});
