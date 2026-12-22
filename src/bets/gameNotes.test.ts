import { TEAM_BY_ID } from "calendarkit/src/data/teams";
import { describe, expect, it } from "vitest";

import { cardsOnGame, gameKey } from "./gameNotes";

const note = (text: string) => ({ text, stamp: `s:${text}` });
const notes = (id: string, pre = "", post = "", kind = "bet") => ({ of: { kind, id }, pre: note(pre), post: note(post) });
const card = (key: string, game: string, more: object = {}) => ({ key, kind: "bet", title: key, game, lines: [], ...more });
const GAME = "Knicks @ Cavaliers";

describe("GT-89: one game's bets with their notes", () => {
  it("every team's name as a game board has it is known", () => {
    const names = [...TEAM_BY_ID.values()].map((t) => t.name);
    expect(names).toHaveLength(30);
    for (const n of names) expect(gameKey(`${n} @ ${n === "Heat" ? "Knicks" : "Heat"}`), n).not.toBe("");
    for (const g of ["", "TBD @ TBD", "Knicks @ TBD"]) expect(gameKey(g)).toBe("");
  });
  it("only the bets on the game, however it was typed, in their order, with their notes and confidence", () => {
    const cards = [card("bet:1", "Cavs vs NYK", { confidence: 3, notes: notes("1", "no Brunson", "won easy") }), card("bet:2", "Nuggets @ Bulls", { notes: notes("2", "x") }), card("bet:3", GAME)];
    const got = cardsOnGame(cards, GAME);
    expect(got.map((c) => [c.key, c.sure, c.notes.map((n) => [n.of, n.about, n.pre.text, n.post.text])])).toEqual([
      ["bet:1", ["3/5"], [[{ kind: "bet", id: "1" }, "", "no Brunson", "won easy"]]],
      ["bet:3", [""], []],
    ]);
    expect(got[0]!.card).toBe(cards[0]);
    expect(cardsOnGame(cards, "")).toEqual([]);
    expect(cardsOnGame([null, 4, {}], GAME)).toEqual([]);
  });
  it("a rollover: the notes of its piece on this game only, named; a dutch: its own, and each piece's confidence", () => {
    const roll = card("rollover:r", `${GAME} · Nuggets @ Bulls`, { kind: "rollover", lines: [{ text: "Cavs ML", game: GAME, confidence: 4, notes: notes("a", "home team") }, { text: "Jokic 10+", game: "Nuggets @ Bulls", confidence: null, notes: notes("b", "other") }] });
    const dutch = card("dutch:d", GAME, { kind: "dutch", notes: notes("d", "both ways", "", "dutch"), lines: [{ text: "A", game: GAME, confidence: 2 }, { text: "B", game: GAME, confidence: 5 }] });
    const [r, d] = cardsOnGame([roll, dutch], GAME);
    expect([r!.sure, r!.notes.map((n) => [n.of.id, n.about])]).toEqual([["", "4/5", ""], [["a", "Cavs ML"]]]);
    expect([d!.sure, d!.notes.map((n) => [n.of.kind, n.about, n.pre.text])]).toEqual([["", "2/5", "5/5"], [["dutch", "", "both ways"]]]);
  });
});
