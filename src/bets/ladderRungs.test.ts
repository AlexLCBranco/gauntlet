import { describe, expect, it } from "vitest";

import type { LadderAnswer } from "./ladder";
import { plannedOfLadder, planPages, rungsOf, rungsOnly, skippedOf, withRungNote, type RungPage } from "./ladderRungs";

const notes = (kind: string, id: string, pre = "") => ({ of: { kind, id }, pre: { text: pre, stamp: `s${pre}` }, post: { text: "", stamp: "s" } });
const bet = (id: string, text = id) => ({ id, text, day: "2026-12-20", odds: "1.90", stake: "R$ 10,00", result: "won", pill: { label: "Won", tone: "win" }, notes: notes("bet", id) });
const leg = (gameIds: string[], game = "Knicks @ Cavaliers") => ({ bet: "a", text: "x", game, gameIds, day: "2026-12-20", result: "won", odds: "" });
const rung = (number: number, bets: object[], more: object = {}) => ({ number, text: `Pick ${number}`, result: "won", pill: { label: "Lives", tone: "win" }, day: "2026-12-20", odds: "1.90", stake: "R$ 10,00", money: "real", bets, legs: [leg(["g1"])], ...more });
const answer = (more: object) => ({ api: 1, labelTones: {}, stamp: "s", ladder: { id: "l", title: "To 20k", rows: [], bars: [], ...more } }) as unknown as LadderAnswer;

describe("GT-138: what a ladder's board reads", () => {
  it("rungs with bets, notes and each game once; a dutch is one rung with its splits and notes of its own", () => {
    const [one, two] = rungsOf(answer({ rungs: [rung(1, [bet("a"), bet("b")], { notes: notes("dutch", "d", "both hot"), legs: [leg(["g1"]), leg(["g1"]), leg([], "Arsenal x Chelsea"), leg(["g2"], "Heat @ Bulls")] }), rung(2, [bet("c")], { result: "pending" })] }));
    expect(one).toMatchObject({ number: 1, pending: false, notes: { of: { kind: "dutch", id: "d" }, pre: { text: "both hot" } }, games: [{ id: "g1", name: "Knicks @ Cavaliers" }, { id: "g2", name: "Heat @ Bulls" }] });
    expect(one!.bets.map((b) => b.id)).toEqual(["a", "b"]);
    expect(two).toMatchObject({ pending: true, notes: null, bets: [{ notes: { of: { kind: "bet", id: "c" } } }] });
    for (const old of [{}, { rungs: "x" }, { rungs: [null, { number: 1, bets: [] }] }]) expect(rungsOf(answer(old))).toEqual([]);
  });
  it("the picks planned and the bets skipped with why; the ladder drawn without them", () => {
    const a = answer({ planned: [{ id: "p", text: "Heat ML", odds: "1.80", game: "Heat @ Bulls", day: "2026-12-22" }, { id: "" }], skipped: [{ id: "s", text: "Clippers ML", why: "Odds melted", label: "Woulda won" }], rows: [{ kind: "rung" }, { kind: "leg" }, { kind: "skipped" }, { kind: "planned" }] });
    expect(plannedOfLadder(a)).toEqual([{ id: "p", text: "Heat ML", odds: "1.80", game: "Heat @ Bulls", day: "2026-12-22" }]);
    expect(skippedOf(a)).toMatchObject([{ text: "Clippers ML", why: "Odds melted", label: "Woulda won" }]);
    expect(rungsOnly(a).ladder.rows).toEqual([{ kind: "rung" }, { kind: "leg" }]);
  });
  it("a note just saved is in the answer, on its own bet or dutch only", () => {
    const a = answer({ rungs: [rung(1, [bet("a"), bet("b")], { notes: notes("dutch", "a") })] });
    const note = { text: "why", stamp: "new" };
    const [r] = rungsOf(withRungNote(a, { kind: "bet", id: "a" }, "pre", note));
    expect([r!.bets[0]!.notes!.pre, r!.bets[1]!.notes!.pre.text, r!.notes!.pre.text]).toEqual([note, "", ""]);
    expect(rungsOf(withRungNote(a, { kind: "dutch", id: "a" }, "post", note))[0]!.notes!.post).toEqual(note);
  });
});

describe("GT-138: a page per rung", () => {
  const rungs = (...of: [number, string[], string?][]) => rungsOf(answer({ rungs: of.map(([n, ids, text]) => rung(n, ids.map((i) => bet(i)), text ? { text } : {})) }));
  const page = (id: string, bets: string[], name: string, given = name): RungPage => ({ id, bets, name, given });
  it("every rung gets one, in order; a dutch rung one with both splits; a fourth rung only its own", () => {
    const first = planPages(rungs([1, ["a"]], [2, ["b", "c"]], [3, ["d"]]), [], []);
    expect(first.make).toEqual([{ name: "Rung 1 · Pick 1", bets: ["a"] }, { name: "Rung 2 · Pick 2", bets: ["b", "c"] }, { name: "Rung 3 · Pick 3", bets: ["d"] }]);
    const pages = first.make.map((m, i) => page(`p${i}`, [...m.bets], m.name));
    const next = planPages(rungs([1, ["a"]], [2, ["b", "c"]], [3, ["d"]], [4, ["e"]]), pages, first.had);
    expect([next.make.map((m) => m.name), next.change]).toEqual([["Rung 4 · Pick 4"], []]);
  });
  it("a page that was deleted is not made again", () => {
    expect(planPages(rungs([1, ["a"]], [2, ["b"]]), [page("p", ["b"], "Rung 2 · Pick 2")], ["a", "b"])).toMatchObject({ make: [], change: [] });
    // also when a split was added to its rung since
    expect(planPages(rungs([1, ["a", "z"]]), [], ["a"])).toEqual({ make: [], change: [], had: ["a", "z"] });
  });
  it("the name follows the rung, a name typed by hand stays; a removed rung's page is left alone", () => {
    const pages = [page("p1", ["a"], "Rung 1 · Pick 1"), page("p2", ["b"], "Rung 2 · Pick 2"), page("p3", ["c"], "My notes", "Rung 3 · Pick 3")];
    expect(planPages(rungs([1, ["b"], "Heat ML"], [2, ["c", "d"]]), pages, ["a", "b", "c"])).toEqual({
      make: [],
      change: [page("p2", ["b"], "Rung 1 · Heat ML"), page("p3", ["c", "d"], "My notes", "Rung 2 · Pick 2")],
      had: ["a", "b", "c", "d"],
    });
  });
});
