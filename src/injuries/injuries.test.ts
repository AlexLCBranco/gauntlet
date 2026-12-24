import { describe, expect, it } from "vitest";

import { ago, AWAY_MS, BACK_MS, backText, dayLines, isNew, listed, NO_MARKS, opened, shortName, splitWatched, usableInjuries, type Game, type Injury } from "./injuries";

const p = (id: string, team: string, status: Injury["status"] = "out"): Injury => ({ id, team, name: id, full: id, status, why: "knee", at: "2026-12-22T10:00:00.000Z", back: "" });
const GAMES: Game[] = [["NY", "CLE"], ["DAL", "GS"]];
const T = Date.parse("2026-12-22T12:00:00Z");

describe("the day's lines", () => {
  it("has only the teams that play, in tip-off order, away first, the worst status on top", () => {
    const list = [p("gs", "GS"), p("dal2", "DAL", "questionable"), p("dal1", "DAL"), p("bos", "BOS"), p("cle", "CLE"), p("ny", "NY")];
    expect(dayLines(list, NO_MARKS, GAMES, T).map((l) => [l.id, l.game])).toEqual([["ny", 0], ["cle", 0], ["dal1", 1], ["dal2", 1], ["gs", 1]]);
  });

  it("puts watched players on top; one on no list has a line when his team plays", () => {
    const lines = dayLines([p("gs", "GS"), p("ny", "NY")], NO_MARKS, GAMES, T);
    const w = (id: string, team: string) => ({ id, team, name: id, full: id });
    const { top, rest } = splitWatched(lines, [w("gs", "GS"), w("fit", "CLE"), w("away", "BOS")], GAMES);
    expect(top.map((l) => [l.id, l.status])).toEqual([["fit", "none"], ["gs", "out"]]);
    expect(rest.map((l) => l.id)).toEqual(["ny"]);
  });
});

describe("GT-86: the owner's marks over ESPN's list", () => {
  const mark = (full: string, status: "playing" | "questionable" | "out", team = "NYK") => ({ [full.toLowerCase()]: { status, full, team } });
  const list = [{ ...p("1", "NY"), full: "Jalen Brunson", back: "2027-01-10" }];
  const said = (own: Parameters<typeof dayLines>[4], players = list) => dayLines(players, NO_MARKS, GAMES, T, own).map((l) => [l.full, l.team, l.status, l.why, l.mine]);

  it("a mark wins over the list; one on no list has a line when he is Out or Questionable, not when he plays", () => {
    expect(said({})).toEqual([["Jalen Brunson", "NY", "out", "knee", undefined]]);
    expect(said(mark("Jalen Brunson", "questionable"))).toEqual([["Jalen Brunson", "NY", "questionable", "knee", true]]);
    expect(said(mark("Jalen Brunson", "playing"))).toEqual([["Jalen Brunson", "NY", "playing", "", true]]);
    expect(said({ ...mark("Josh Hart", "out"), ...mark("Mikal Bridges", "playing"), ...mark("Jaylen Brown", "out", "BOS") })).toEqual([
      ["Jalen Brunson", "NY", "out", "knee", undefined],
      ["Josh Hart", "NY", "out", "", true],
    ]);
    const [hart] = dayLines([], NO_MARKS, GAMES, T, mark("Josh Hart", "out"));
    expect([hart!.name, hart!.game]).toEqual(["J. Hart", 0]);
  });
  it("GT-119: the reason is on his line: one on ESPN's list, one on no list, and a watched one who plays", () => {
    const why = (full: string, status: "playing" | "out") => ({ [full.toLowerCase()]: { status, full, team: "NYK", note: "Twitter" } });
    const notes = (own: Parameters<typeof dayLines>[4]) => dayLines(list, NO_MARKS, GAMES, T, own).map((l) => [l.full, l.note]);
    expect(notes(why("Jalen Brunson", "out"))).toEqual([["Jalen Brunson", "Twitter"]]);
    expect(notes(why("Josh Hart", "out"))).toEqual([["Jalen Brunson", undefined], ["Josh Hart", "Twitter"]]);
    const own = why("Josh Hart", "playing");
    expect(splitWatched(dayLines(list, NO_MARKS, GAMES, T, own), [{ id: "77", name: "J. Hart", full: "Josh Hart", team: "NY" }], GAMES, own).top.map((l) => l.note)).toEqual(["Twitter"]);
  });
  it("two of one name: the mark is for the one on its team; his own mark is never New", () => {
    const two = [...list, { ...p("2", "DAL"), full: "Jalen Brunson" }];
    expect(said(mark("Jalen Brunson", "questionable"), two).map((l) => l[2])).toEqual(["questionable", "out"]);
    const m = { ...NO_MARKS, base: { "1": "out" } };
    expect(dayLines(list, m, GAMES, T, mark("Jalen Brunson", "questionable")).some((l) => isNew(m, l))).toBe(false);
  });
  it("a watched player has one line, whether he is there by ESPN's id or by a mark", () => {
    const w = { id: "77", name: "J. Hart", full: "Josh Hart", team: "NY" };
    const top = (own: Parameters<typeof dayLines>[4]) => splitWatched(dayLines(list, NO_MARKS, GAMES, T, own), [w], GAMES, own).top.map((l) => [l.full, l.status, l.mine]);
    expect(top({})).toEqual([["Josh Hart", "none", undefined]]);
    expect(top(mark("Josh Hart", "out"))).toEqual([["Josh Hart", "out", true]]);
    expect(top(mark("Josh Hart", "playing"))).toEqual([["Josh Hart", "playing", true]]);
  });
});

describe("New and Back", () => {
  const first = [p("a", "NY"), p("b", "NY", "questionable")];
  const second = [p("b", "NY", "out"), p("c", "NY")];

  it("nothing is new the first time; then a changed status and a new player are, until the board is opened again later", () => {
    let m = listed(opened(NO_MARKS, T), null, first, T);
    expect(first.some((x) => isNew(m, x))).toBe(false);
    // reloaded a minute later, a new list
    m = listed(opened(m, T + 60_000), first, second, T + 60_000);
    expect(second.map((x) => isNew(m, x))).toEqual([true, true]);
    // a quick reload keeps the marks
    m = opened(m, T + 120_000);
    expect(isNew(m, second[0]!)).toBe(true);
    // back after a real while: seen already
    m = opened(m, T + 120_000 + AWAY_MS + 1);
    expect(second.some((x) => isNew(m, x))).toBe(false);
  });

  it("a player who came off the list stays one day as Back; back on the list, he is not", () => {
    const m = listed(listed(NO_MARKS, null, first, T), first, second, T);
    const at = (t: number) => dayLines(second, m, GAMES, t).filter((l) => l.status === "back").map((l) => l.id);
    expect(at(T + 1000)).toEqual(["a"]);
    expect(at(T + BACK_MS)).toEqual([]);
    expect(listed(m, second, first, T + 1000).gone.map((g) => g.p.id)).toEqual(["c"]);
    // another list the same day keeps him
    expect(listed(m, second, second, T + 1000).gone.map((g) => g.p.id)).toEqual(["a"]);
  });
});

describe("words", () => {
  it("says how long ago and when he is back", () => {
    expect(["2026-12-22T11:59:40Z", "2026-12-22T11:15:00Z", "2026-12-22T10:00:00Z", "2026-12-21T11:00:00Z", "2026-12-19T11:00:00Z", ""].map((t) => ago(t, T))).toEqual(["just now", "45 min ago", "2 h ago", "1 day ago", "3 days ago", ""]);
    expect(backText("2027-01-10", "2026-12-22")).toBe("back ~Jan 10");
    expect(backText("2027-10-01", "2026-12-22")).toBe("back ~Oct 2027");
    expect(backText("2026-12-21", "2026-12-22")).toBe("");
    expect(shortName("Gary Payton II")).toBe("G. Payton II");
  });
  it("refuses an answer it cannot draw", () => {
    expect(usableInjuries({ api: 1, stamp: "x", players: [p("a", "NY")] })).not.toBeNull();
    expect(usableInjuries({ api: 1, stamp: "x", players: [{ id: "a" }] })).toBeNull();
    expect(usableInjuries({ error: "ESPN did not answer" })).toBeNull();
  });
});
