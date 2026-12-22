import { expect, it } from "vitest";

import { andList, missing, playerLinks, statmuseUrl, tickedFirst } from "./links";
import type { Line, LineStatus } from "./rosters";

const l = (full: string, min: number, status: LineStatus = ""): Line => ({ id: min, name: full.split(" ")[1]!, full, gp: 5, min, status, why: "", mine: false });
const SM = "https://statmuse-builder.vercel.app/";
const urls = (line: Line, lines: Line[]) => playerLinks(line, "NYK", lines).map((x) => [x.label, x.url]);
/** What the other app reads from the address. */
const read = (url: string) => [...new URL(url).searchParams];

it("GT-82: a playing player's two links; accents and Jr. go as the NBA spells them", () => {
  const p = l("Pacôme Dadiet Jr.", 9);
  expect(urls(p, [p])).toEqual([
    ["StatMuse builder", `${SM}?player=Pac%C3%B4me%20Dadiet%20Jr.`],
    ["Hoop Rotations", "https://rotationkit.vercel.app/player?name=Pac%C3%B4me%20Dadiet%20Jr."],
  ]);
  expect(read(urls(p, [p])[0]![1]!)).toEqual([["player", "Pacôme Dadiet Jr."]]);
});

it("GT-82: Out or Questionable: his team without him; playing: him without whoever is Out, at most the 3 with most minutes", () => {
  const towns = l("Karl-Anthony Towns", 33);
  const one = [towns, l("Jalen Brunson", 35, "out"), l("Josh Hart", 31, "questionable")];
  expect(urls(one[1]!, one)[2]).toEqual(["Knicks without Brunson", `${SM}?player=Knicks&without=Jalen%20Brunson`]);
  expect(urls(one[2]!, one)[2]).toEqual(["Knicks without Hart", `${SM}?player=Knicks&without=Josh%20Hart`]);
  expect(urls(towns, one)[2]).toEqual(["Towns without Brunson", `${SM}?player=Karl-Anthony%20Towns&without=Jalen%20Brunson`]);
  const four = [towns, l("Tyler Kolek", 12, "out"), l("Jalen Brunson", 35, "out"), l("Josh Hart", 31, "out"), l("Mikal Bridges", 30, "out")];
  expect(urls(towns, four)[2]![0]).toBe("Towns without Brunson, Hart and Bridges");
  expect(read(urls(towns, four)[2]![1]!)).toEqual([["player", "Karl-Anthony Towns"], ["without", "Jalen Brunson"], ["without", "Josh Hart"], ["without", "Mikal Bridges"]]);
  expect(tickedFirst(four).length).toBe(3);
  expect(missing(one).map((x) => x.name)).toEqual(["Brunson", "Hart"]);
});

it("GT-82: the team question for last season; names in a sentence", () => {
  expect(statmuseUrl("Trail Blazers", ["A B", "C D"], "last season")).toBe(`${SM}?player=Trail%20Blazers&without=A%20B&without=C%20D&period=last%20season`);
  expect([andList(["A"]), andList(["A", "B"]), andList(["A", "B", "C"])]).toEqual(["A", "A and B", "A, B and C"]);
});
