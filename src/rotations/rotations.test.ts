import { describe, expect, it } from "vitest";

import { findTeams, pictureKey, shownOf, titleOf, type Choice } from "./rotations";

const base: Choice = { view: "player", player: 1628973, team: "", game: "", name: "Jalen Brunson", range: "10" };

describe("Rotations widget (GT-124)", () => {
  it("keeps one picture per thing shown", () => {
    const all = [base, { ...base, range: "5" as const }, { ...base, view: "first" as const }, { ...base, view: "first" as const, player: 0, team: "NYK" }, { ...base, view: "game" as const, game: "0022600411" }, { ...base, view: "game" as const, game: "0022600411", team: "NYK" }];
    expect(new Set(all.map(pictureKey)).size).toBe(all.length);
    // a game has no range: changing it is the same picture
    expect(pictureKey({ ...base, view: "game", game: "1", range: "5" })).toBe(pictureKey({ ...base, view: "game", game: "1", range: "season" }));
  });
  it("does not find a picture of the kit's look before (GT-127)", () => {
    expect(pictureKey(base)).not.toBe("player 1628973 10");
    expect(pictureKey({ ...base, view: "game", game: "1", team: "NYK" })).not.toBe("game 1 NYK");
  });
  it("says in its title which games it counts", () => {
    expect(titleOf(base)).toBe("Rotation bars · last 10 games");
    expect(titleOf({ ...base, view: "first", range: "season" })).toBe("First changes · whole season");
    expect(titleOf({ ...base, view: "game" })).toBe("Rotations of one game");
  });
  it("never shows an empty box: the kit, else the last picture (marked old once Hoop Rotations did not answer), else words", () => {
    expect(shownOf("ready", "ready", true)).toEqual({ state: "ready", draw: "kit" });
    expect(shownOf("ready", "missing", true)).toEqual({ state: "ready", draw: "kit" });
    expect(shownOf("ready", "old", true)).toEqual({ state: "old", draw: "kit" });
    expect(shownOf("ready", "loading", true)).toEqual({ state: "kept", draw: "picture" });
    expect(shownOf("ready", null, false)).toEqual({ state: "loading", draw: null });
    expect(shownOf("ready", "failed", true)).toEqual({ state: "old", draw: "picture" });
    expect(shownOf("ready", "failed", undefined)).toEqual({ state: "loading", draw: null });
    expect(shownOf("ready", "failed", false)).toEqual({ state: "failed", draw: null });
    expect(shownOf("failed", null, true)).toEqual({ state: "failed", draw: null });
    expect(shownOf("loading", null, true)).toEqual({ state: "loading", draw: null });
  });
  it("finds a team by its name, city or short name, from the start of a word", () => {
    const teams = [
      { tricode: "NYK", city: "New York", name: "Knicks" },
      { tricode: "NOP", city: "New Orleans", name: "Pelicans" },
      { tricode: "BKN", city: "Brooklyn", name: "Nets" },
    ];
    const found = (w: string) => findTeams(teams, w).map((t) => t.tricode);
    expect(found("")).toEqual(["NYK", "BKN", "NOP"]);
    expect(found("kni")).toEqual(["NYK"]);
    expect(found("new")).toEqual(["NYK", "NOP"]);
    expect(found("new y")).toEqual(["NYK"]);
    expect(found("nyk")).toEqual(["NYK"]);
    expect(found("icks")).toEqual([]);
  });
});
