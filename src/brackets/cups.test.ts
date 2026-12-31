import { matchGrid, pickWinner } from "linkkit/src/domain/bracket";
import { fillBracket, type FilledBracket } from "linkkit/src/domain/filledBracket";
import { createMapId } from "linkkit/src/domain/ids";
import type { LinkMap, NodeId } from "linkkit/src/domain/types";
import { describe, expect, it } from "vitest";

import { footballCupList, hasTeams, type CupBracket, type CupRound, type CupTie } from "./cups";
import { bracketMark, seededWords, type BracketMark } from "./fill";

const made = (list: FilledBracket): LinkMap => {
  const r = fillBracket(createMapId(), { width: 800, height: 600 }, list);
  if ("refused" in r) throw new Error(r.refused);
  return r.map;
};
const rows = (map: LinkMap, node: NodeId) => map.nodes[node]!.match!.slots.map((p) => (p ? map.players![p]!.name : null));
const drawn = (map: LinkMap) => matchGrid(map).map((round) => round.map((n) => rows(map, n)));
const hovers = (map: LinkMap) => matchGrid(map).map((round) => round.map((n) => map.nodes[n]!.match!.hover));
const winners = (map: LinkMap) => Object.values(map.nodes).filter((n) => n.match!.winner).length;

const team = (id: string) => ({ id, name: `${id} FC`, short: id });
/** "A 2-1 B" played, "A v B" to play, "A" one team known, "" nobody; the winner is the one with more goals. */
const tie = (text: string, more: Partial<CupTie> = {}): CupTie => {
  if (!text) return { legs: [] };
  const [a, s, b] = text.split(" ");
  if (!b) return { a: team(a!), legs: [], ...more };
  const score = s === "v" ? undefined : (s!.split("-").map(Number) as [number, number]);
  return { a: team(a!), b: team(b), legs: score ? [{ score }] : [{}], ...(score ? { score, ...(score[0] === score[1] ? {} : { winner: score[0] > score[1] ? a! : b }) } : {}), ...more };
};
const round = (name: string, legs: 1 | 2, ...ties: (string | CupTie)[]): CupRound => ({ name, legs, ties: ties.map((t) => (typeof t === "string" ? tie(t) : t)) });
const cup = (...rounds: CupRound[]): CupBracket => ({ comp: "x.cup", name: "Some Cup", season: "2026-27", rounds });
const TWO = [{ score: [1, 1] as const }, { score: [1, 0] as const }];

describe("GT-155: a football cup as a bracket", () => {
  it("two games are one match, the result of both in its hover; the final is left to pick", () => {
    const map = made(
      footballCupList(
        cup(
          round("Semi-finals", 2, tie("Boca 2-3 Santos", { legs: TWO }), tie("Lanus 1-1 River", { legs: TWO, pens: [4, 5], winner: "River" })),
          round("Final", 1, "Santos v River"),
        ),
      ),
    );
    expect(map.name).toBe("Some Cup 2026-27");
    expect(drawn(map)).toEqual([[["Boca", "Santos"], ["Lanus", "River"]], [["Santos", "River"]]]);
    expect(hovers(map)).toEqual([["Santos beat Boca 3-2 over two games", "River beat Lanus 5-4 on penalties, after 1-1 over two games"], [undefined]]);
    expect(winners(map)).toBe(2);
    const final = matchGrid(map)[1]![0]!;
    expect(pickWinner(map, final, 1)!.map.nodes[final]!.match!.winner).toBe(map.nodes[final]!.match!.slots[1]);
  });
  it("one of two games played: nobody goes on yet, and the score so far is told", () => {
    const map = made(footballCupList(cup(round("Semi-finals", 2, tie("Boca 2-1 Santos", { winner: undefined, legs: [{ score: [2, 1] }, {}] }), "Lanus v River"), round("Final", 1, ""))));
    expect(drawn(map)[1]).toEqual([[null, null]]);
    expect(hovers(map)[0]).toEqual(["After the first of two games: Boca 2-1 Santos", undefined]);
  });
  it("through on a level score without penalties", () => {
    const map = made(footballCupList(cup(round("Semi-finals", 2, tie("A 2-2 B", { winner: "B", legs: TWO }), "C v D"), round("Final", 1, "B"))));
    expect(hovers(map)[0]![0]).toBe("B went on, after 2-2 over two games");
    expect(drawn(map)[1]).toEqual([["B", null]]);
  });
  it("rounds not drawn yet can be played all the same, and say that the real games can be different", () => {
    const list = footballCupList(cup(round("Quarter-finals", 1, "A 1-0 B", "C v D", "E v F", "G v H"), round("Semi-finals", 2, "", ""), round("Final", 1, "")));
    let map = made(list);
    expect(drawn(map)[1]).toEqual([["A", null], [null, null]]);
    expect(hovers(map)).toEqual([["A beat B 1-0", undefined, undefined, undefined], Array(2).fill("Who plays whom here is not known yet. The real games can be different."), [undefined]]);
    for (const [r, i] of [[0, 1], [0, 2], [0, 3], [1, 0], [1, 1], [2, 0]] as const) map = pickWinner(map, matchGrid(map)[r]![i]!, 0)!.map;
    expect(drawn(map)[2]).toEqual([["A", "E"]]);
    expect(winners(map)).toBe(7);
  });
  it("a round with as many games as the one before (Champions League): the other teams start there", () => {
    const po = round("Play-offs", 2, "A 3-0 B", "C 0-1 D");
    expect(drawn(made(footballCupList(cup(po, round("Round of 16", 2, "Inter v A", "D v Milan"), round("Final", 1, "")))))[1]).toEqual([["Inter", "A"], ["D", "Milan"]]);
    // not drawn yet: an open place beside each winner
    expect(drawn(made(footballCupList(cup(po, round("Round of 16", 2, "", ""), round("Final", 1, "")))))[1]).toEqual([["", "A"], ["", "D"]]);
  });
  it("in the next round without a result here: it went through all the same", () => {
    const map = made(footballCupList(cup(round("Semi-finals", 1, tie("A 1-1 B"), "C 2-0 D"), round("Final", 1, "B 2-1 C"))));
    expect(drawn(map)[1]).toEqual([["B", "C"]]);
    expect(winners(map)).toBe(3);
  });
  it("a team that had no game before starts where it comes in (the World Cup of 1938)", () => {
    const map = made(footballCupList(cup(round("Quarter-finals", 1, "", "C 1-0 D", "E 2-0 F", "G 0-4 H"), round("Semi-finals", 1, "Sweden 8-0 C", "E 0-1 H"), round("Final", 1, "Sweden 1-2 H"))));
    expect(drawn(map)).toEqual([[["C", "D"], ["E", "F"], ["G", "H"]], [["Sweden", "C"], ["E", "H"]], [["Sweden", "H"]]]);
  });
  it("knows a cup with nobody in it", () => {
    const empty = cup(round("Semi-finals", 1, "", ""), round("Final", 1, ""));
    expect(hasTeams(empty)).toBe(false);
    expect(hasTeams(cup(round("Semi-finals", 1, "A", ""), round("Final", 1, "")))).toBe(true);
    expect(drawn(made(footballCupList(empty)))[0]).toEqual([["", ""], ["", ""]]);
  });
  it("is kept on the widget, and says which day it was filled in", () => {
    const filled = footballCupList(cup(round("Semi-finals", 1, "A v B", "C v D"), round("Final", 1, "")));
    const mark: BracketMark = { kind: "football-cup", day: "2026-12-22", before: false, filled };
    expect(JSON.parse(JSON.stringify(mark))).toEqual(mark);
    expect(bracketMark({ bracket: mark })).toBe(mark);
    expect(seededWords(mark)).toBe("Some Cup 2026-27 as it was on Tue 22 Dec");
  });
});
