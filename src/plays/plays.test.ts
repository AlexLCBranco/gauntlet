import { describe, expect, it } from "vitest";

import saved from "./fixtures/answer-401910160.json";
import { counts, isPlaysKey, listKey, mergeLines, nextList, playsKey, quarter, usablePlays, type GamePlay, type GamePlays, type PlayLine } from "./plays";

// GT-92, from ESPN's saved Knicks @ Cavaliers of 21 Dec 2026, as the site makes it short (scripts/plays.test.mjs checks
// that this copy is what it makes).
const answer = (read = 1, change: Partial<GamePlays> = {}): GamePlays => ({ ...(saved as unknown as GamePlays), read, ...change });
const HARDEN = "3992";
const assists = (a: GamePlays) => a.plays.filter((p) => p.who === HARDEN && p.stat === "ast");
const says = (l: { q: number; clock: string; what: string }) => `${quarter(l.q)} ${l.clock} ${l.what}`;

describe("a player's list", () => {
  it("Harden's 7 assists, in order, with the clock and the shot; nothing marked", () => {
    const list = nextList(undefined, answer(5), HARDEN, "ast")!;
    expect(list.lines.map(says)).toEqual([
      "Q1 11:26 Mobley 3-pointer, 24 ft",
      "Q1 4:47 Allen dunk, 1 ft",
      "Q2 3:57 Merrill 2-pointer",
      "Q3 11:15 Mobley 3-pointer, 23 ft",
      "Q3 6:52 Mobley 2-pointer, 5 ft",
      "Q3 3:35 Thomas 3-pointer, 23 ft",
      "Q4 7:15 Merrill 3-pointer, 23 ft",
    ]);
    expect([list.read, list.final, list.box]).toEqual([5, true, 7]);
    expect(new Set(list.lines.map((l) => l.mark))).toEqual(new Set([""]));
    expect(new Date(list.lines[0]!.at).toISOString()).toBe("2026-12-22T00:11:57.000Z");
    expect(counts(list.lines)).toEqual({ sheet: 7, trust: 7 });
  });

  it("Shaky ones are not trusted; Good ones are; a taken away one is not on the sheet", () => {
    const line = (id: string, more: Partial<PlayLine>): PlayLine => ({ id, q: 1, clock: id, at: 0, what: "", mark: "", gone: false, ...more });
    expect(counts([line("a", {}), line("b", { mark: "good" }), line("c", { mark: "shaky" }), line("d", { mark: "shaky", gone: true })])).toEqual({ sheet: 3, trust: 2 });
  });
});

describe("the list of now over the one kept", () => {
  const first = () => mergeLines([], assists(answer())).map((l, i): PlayLine => (i === 2 ? { ...l, mark: "good" } : i === 3 ? { ...l, mark: "shaky" } : l));

  it("a play missing from a second copy stays where it was, taken away; it comes back with its mark", () => {
    const now = assists(answer());
    const without = mergeLines(first(), now.filter((_, i) => i !== 3));
    expect(without.map((l) => l.gone)).toEqual([false, false, false, true, false, false, false]);
    expect(without[3]).toMatchObject({ clock: "11:15", mark: "shaky" });
    expect(without.map((l) => l.mark)[2]).toBe("good");
    expect(mergeLines(without, now)).toEqual(first());
  });

  it("the first, the last and two in a row taken away keep their places", () => {
    const now = assists(answer());
    const left = mergeLines(first(), [now[1]!, now[2]!, now[3]!]);
    expect(left.map((l) => l.gone)).toEqual([true, false, false, false, true, true, true]);
    expect(left.map((l) => l.id)).toEqual(now.map((p) => p.id));
    expect(mergeLines(left, [now[1]!, now[2]!, now[3]!])).toEqual(left);
  });

  it("other numbers for the same plays, and other words for the same play, take nothing away", () => {
    const now = assists(answer());
    const renumbered = now.map((p, i): GamePlay => ({ ...p, id: now[i + 1]?.id ?? "x" }));
    expect(mergeLines(first(), renumbered).map((l) => [l.gone, l.mark])).toEqual(first().map((l) => [false, l.mark]));
    const reworded = now.map((p, i) => (i === 3 ? { ...p, clock: "11:14", what: "Mobley 2-pointer, 22 ft" } : p));
    expect(mergeLines(first(), reworded)[3]).toMatchObject({ clock: "11:14", mark: "shaky", gone: false });
  });

  it("a new play comes in at its place", () => {
    const now = assists(answer());
    const next = mergeLines(mergeLines([], now.slice(0, 5)), now);
    expect(next.map((l) => l.id)).toEqual(now.map((p) => p.id));
    expect(next.some((l) => l.gone)).toBe(false);
  });

  it("nothing new, an older answer and a final list change nothing", () => {
    const live = (read: number, drop = false) => answer(read, { state: "live", plays: answer().plays.filter((p) => !drop || p.id !== "40191016011") });
    const list = nextList(undefined, live(10), HARDEN, "ast")!;
    expect(list.final).toBe(false);
    expect(nextList(list, live(20), HARDEN, "ast")).toBeNull();
    expect(nextList(list, live(5, true), HARDEN, "ast")).toBeNull();
    expect(nextList(list, live(20, true), HARDEN, "ast")!.lines[0]!.gone).toBe(true);
    const over = nextList(list, answer(30), HARDEN, "ast")!;
    expect(over.final).toBe(true);
    expect(nextList(over, live(40, true), HARDEN, "ast")).toBeNull();
  });
});

it("only that game's answer is used", () => {
  const key = playsKey("2026-12-21", "NY", "CLE");
  expect(isPlaysKey(key)).toBe(true);
  expect(isPlaysKey(playsKey("", "NY", "CLE"))).toBe(false);
  expect(usablePlays(JSON.parse(JSON.stringify(answer())), key)).not.toBeNull();
  expect(usablePlays(answer(), playsKey("2026-12-21", "DAL", "GS"))).toBeNull();
  expect(usablePlays({ ...answer(), state: "?" }, key)).toBeNull();
  expect(usablePlays({ error: "ESPN did not answer" }, key)).toBeNull();
  expect(listKey(HARDEN, "ast")).toBe("3992:ast");
  expect([1, 4, 5, 6].map(quarter)).toEqual(["Q1", "Q4", "OT", "OT2"]);
});
