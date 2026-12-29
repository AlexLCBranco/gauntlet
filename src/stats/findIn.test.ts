import { describe, expect, it } from "vitest";

import { readPlayers, TEAM_CHOICES } from "./espn";
import { findIn } from "./findIn";

const teams = (typed: string) => findIn(TEAM_CHOICES, typed).map((t) => t.name);

describe("a team by any part of its name (GT-147)", () => {
  it("the nickname, the city, the short name", () => {
    for (const typed of ["blaz", "port", "POR", "trail bl", "lazers"]) expect(teams(typed)).toEqual(["Portland Trail Blazers"]);
    expect(teams("gsw")).toEqual(["Golden State Warriors"]);
  });
  it("a word that starts with it comes first", () => {
    expect(teams("la").slice(0, 2)).toEqual(["LA Clippers", "Los Angeles Lakers"]);
    expect(teams("la")).toContain("Atlanta Hawks");
  });
  it("nothing typed is every team, in the usual order; no such team is none", () => {
    expect(teams("  ")).toHaveLength(30);
    expect(teams("")[0]).toBe("Atlanta Hawks");
    expect(teams("xyz")).toEqual([]);
    expect(teams("?")).toEqual([]);
  });
});

describe("a player by his first or last name", () => {
  const list = readPlayers({
    items: [
      { id: "1", displayName: "Robert Williams III" },
      { id: "2", displayName: "Luka Dončić" },
      { id: "3", displayName: "Shai Gilgeous-Alexander" },
      { id: "4", displayName: "Brandon Williams", age: 27 },
      { id: "5", displayName: "Brandon Williams", age: 41 },
      { id: 6, displayName: "Not a player" },
    ],
  })!;
  const names = (typed: string) => findIn(list, typed).map((p) => p.name);
  it("accents, capitals and dashes do not matter", () => {
    expect(names("williams")).toContain("Robert Williams III");
    expect(names("rob")).toEqual(["Robert Williams III"]);
    expect(names("williams iii")).toEqual(["Robert Williams III"]);
    expect(names("doncic")).toEqual(["Luka Dončić"]);
    expect(names("gilgeous-a")).toEqual(["Shai Gilgeous-Alexander"]);
  });
  it("two of the same name are told apart by their age", () => {
    expect(list.map((p) => p.name)).toHaveLength(5);
    expect(findIn(list, "brandon").map((p) => p.hint)).toEqual(["27 years old", "41 years old"]);
    expect(findIn(list, "luka")[0]!.hint).toBeUndefined();
  });
  it("an answer that is no list of players is null", () => {
    for (const no of [null, {}, { items: [] }, { items: "x" }]) expect(readPlayers(no)).toBeNull();
  });
});
