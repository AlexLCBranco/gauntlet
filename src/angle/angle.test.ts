import { describe, expect, it } from "vitest";

import { cameOf, CELLS, linesOf, litOf, mlOdds, newPicks, oneLine, paysText, readAnswer, readOdds, settled, stops, teamsOf, untold, whenNow, whenText, withAnswer, wonOf, type Card, type AnglePick, type Saw } from "./angle";

const teams = teamsOf("Knicks @ Cavaliers");
const card = (more: Partial<Card> = {}): Card => ({ game: "Knicks @ Cavaliers", day: "2026-12-21", team: teams.home, odds: 1.72, reason: "Brunson out", sure: 4, board: "https://x.test/?game=1", ...more });
let n = 0;
const ids = () => `id${++n}`;
const pick = (more: Partial<AnglePick> = {}): AnglePick => ({ id: "a", bet: "ML", choice: "ML", text: "Cavaliers ML", odds: 1.72, state: "waiting", bets: [], ...more });
const bet = (result: string) => ({ id: "b", text: "Cavs ML", odds: 1.8, result, url: "/bets?sel=bet%3Ab" });

describe("GT-112: a card tied to a player's status", () => {
  it("lit or dimmed: Out and Playing decide, everything between does not, no condition is never dimmed", () => {
    const both = (saw: Saw) => [litOf({ is: "out", saw }), litOf({ is: "plays", saw })];
    expect(both("out")).toEqual(["on", "off"]);
    expect(both("plays")).toEqual(["off", "on"]);
    for (const saw of ["questionable", "doubtful", "probable", "maybe", ""] as const) expect(both(saw)).toEqual(["open", "open"]);
    expect(litOf(undefined)).toBe("on");
  });
  it("its words", () => {
    expect([whenText({ name: "Green", is: "out" }), whenText({ name: "Green", is: "plays" })]).toEqual(["if Green is OUT", "if Green plays"]);
    expect(whenNow({ is: "out", saw: "out" })).toBe("He is Out, so this card counts.");
    expect(whenNow({ is: "out", saw: "plays" })).toBe("He plays, so this card does not count.");
    expect(whenNow({ is: "plays", saw: "questionable" })).toBe("He is Questionable: not decided yet.");
    expect(whenNow({ is: "plays", saw: "" })).toBe("We don't know yet if he plays.");
  });
});

describe("GT-145: a football match", () => {
  it("home team first; a draw is a result too: neither team won", () => {
    expect(teamsOf("Arsenal x Chelsea")).toEqual({ home: "Arsenal", away: "Chelsea" });
    expect(teamsOf("Knicks @ Cavaliers")).toEqual({ away: "Knicks", home: "Cavaliers" });
    expect([wonOf("home", { away: 1, home: 1 }, true), wonOf("home", { away: 0, home: 2 }, true), wonOf("home", { away: 1, home: 1 })]).toEqual([false, true, null]);
  });
});

describe("GT-113: after the game", () => {
  it("who won, for the team he likes; nothing without a team or a score", () => {
    expect([wonOf("home", { away: 99, home: 101 }), wonOf("away", { away: 99, home: 101 })]).toEqual([true, false]);
    expect([wonOf("", { away: 99, home: 101 }), wonOf("home", undefined), wonOf("home", { away: 0, home: 0 })]).toEqual([null, null, null]);
  });
  it("the one lit cell for each of the four outcomes; before the answer the other column is out, before the score nothing is", () => {
    const came = (won: boolean | null, held: boolean | null) => CELLS.map((c) => cameOf(c, won, held));
    expect(came(true, true)).toEqual(["yes", "no", "no", "no"]);
    expect(came(false, true)).toEqual(["no", "yes", "no", "no"]);
    expect(came(true, false)).toEqual(["no", "no", "yes", "no"]);
    expect(came(false, false)).toEqual(["no", "no", "no", "yes"]);
    expect(came(true, null)).toEqual(["open", "no", "open", "no"]);
    expect(came(null, true)).toEqual(["open", "open", "open", "open"]);
  });
  it("which bets have not been told the answer: only placed ones, each once", () => {
    const at = (id: string, b: string) => pick({ id, state: "placed", bets: [{ ...bet("won"), id: b }] });
    const all = [at("a", "b1"), at("c", "b2"), pick({ id: "d" })];
    expect(untold(all, undefined)).toEqual({ picks: [], bets: [] });
    expect(untold(all, { is: true, told: [] })).toEqual({ picks: ["a", "c"], bets: ["b1", "b2"] });
    expect(untold(all, { is: null, told: ["b1"] })).toEqual({ picks: ["c"], bets: ["b2"] });
  });
});

describe("GT-111: the Angle card", () => {
  it("the four cells, and the picks behind them, for both teams", () => {
    expect(CELLS.map((c) => [c.holds, c.wins, paysText(c)])).toEqual([
      [true, true, "ML and Edge pay"],
      [true, false, "Only Edge pays"],
      [false, true, "Only ML pays"],
      [false, false, "Nothing pays"],
    ]);
    for (const team of [teams.away, teams.home]) expect(newPicks("ML", card({ team }), 0, ids)[0]!.plan.selection).toBe(`${team} ML`);
  });

  it('"Both" asks for exactly two picks apart, each with the game, the reason, the choice, how sure and the board', () => {
    const two = newPicks("Both", card(), Date.parse("2026-12-21T18:00:00Z"), ids);
    expect(two.map((p) => [p.bet, p.plan.selection, p.plan.odds, p.plan.createdAt])).toEqual([
      ["ML", "Cavaliers ML", 1.72, "2026-12-21T18:00:00.000Z"],
      ["Edge", "Brunson out", null, "2026-12-21T18:00:00.001Z"],
    ]);
    expect(new Set(two.map((p) => p.plan.id)).size).toBe(2);
    for (const { plan } of two) expect(plan).toMatchObject({ game: "Knicks @ Cavaliers", date: "2026-12-21", reason: "Brunson out", choice: "Both", confidence: 4, board: "https://x.test/?game=1" });
    expect(newPicks("Edge", card({ sure: 0 }), 0, ids).map((p) => [p.plan.choice, p.plan.confidence])).toEqual([["Edge", null]]);
  });

  it("odds typed over win over the bar's; an empty box is the bar's again; what is no odds is refused", () => {
    const bar = { away: 2.15, home: 1.72 };
    expect(mlOdds("home", { away: 0, home: 1.9 }, bar)).toBe(1.9);
    expect(mlOdds("away", { away: 0, home: 1.9 }, bar)).toBe(2.15);
    expect(mlOdds("away", { away: 0, home: 0 }, { away: 0, home: 0 })).toBe(null);
    expect(["1,85", " 2.1 ", "", "1", "abc", "1.8.5", "-2"].map(readOdds)).toEqual([1.85, 2.1, 0, null, null, null, null]);
  });

  it("what is missing is said; the same bet can't be planned twice while it waits", () => {
    expect(stops("ML", card({ team: "" }), [])).toBe("Pick a team first.");
    expect(stops("ML", card({ reason: "" }), [])).toBe("");
    expect(stops("Edge", card({ reason: " \n" }), [])).toBe("Write your reason first.");
    expect(stops("Both", card({ reason: "x".repeat(301) }), [])).toContain("too long");
    expect(stops("Both", card(), [pick()])).toBe("ML is on your plan already.");
    expect(stops("Edge", card(), [pick()])).toBe("");
    expect(stops("ML", card({ team: "Knicks" }), [pick()])).toBe("");
    expect(stops("ML", card(), [pick({ state: "gone" })])).toBe("");
    expect(newPicks("Edge", card({ reason: "y".repeat(300) }), 0, ids)[0]!.plan.selection).toHaveLength(200);
    expect(oneLine("one\n two ")).toBe("one two");
  });

  it("bettracker's answer: read only when it is whole and for this pick", () => {
    const a = { api: 1, id: "a", state: "placed", bets: [{ ...bet("won"), stake: 10, money: "real", profit: 8 }] };
    expect(readAnswer(a, "a")).toMatchObject({ state: "placed", bets: [bet("won")] });
    for (const bad of [null, { ...a, id: "z" }, { ...a, state: "?" }, { ...a, bets: [{}] }, { ...a, bets: [{ ...bet("won"), url: "https://evil.test" }] }, { ...a, bets: [{ ...bet("won"), url: "//evil.test" }] }]) expect(readAnswer(bad, "a")).toBe(null);
    expect(withAnswer([pick()], "a", { state: "waiting", bets: [] })).toBe(null);
    expect(withAnswer([pick(), pick({ id: "c" })], "a", { state: "placed", bets: [bet("pending")] })!.map((p) => p.state)).toEqual(["placed", "waiting"]);
  });

  it("the list: planned, open, LIVE, won, lost; a dutch is a line per bet", () => {
    const label = (p: AnglePick, live = false) => linesOf([p], live).map((l) => l.label);
    const placed = (...r: string[]) => pick({ state: "placed", bets: r.map(bet) });
    expect(label(pick(), true)).toEqual(["Planned"]);
    expect(label(placed("pending"))).toEqual(["Open"]);
    expect(label(placed("pending", "lost"), true)).toEqual(["LIVE", "Lost"]);
    expect(label(placed("won"), true)).toEqual(["Won"]);
    expect(label(pick({ state: "gone" }))).toEqual(["Taken off"]);
    expect([pick(), placed("pending"), placed("won"), pick({ state: "gone" })].map(settled)).toEqual([false, false, true, true]);
  });
});
