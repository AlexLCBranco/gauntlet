import { describe, expect, it } from "vitest";

import { dayAddress, dayLineOf, hasSportBoard, sportBoardsText, type GameCrumb } from "./dayLine";

const DAY = "2026-12-29";
const day = { id: "day", day: DAY };
const nba = { id: "nba", day: DAY, sport: "nba", sportOf: "day" };
const tennis = { id: "tennis", day: DAY, sport: "tennis", sportOf: "day" };
const extras = { id: "ex", day: DAY, extras: "day" };
const other = { id: "other", day: "2026-12-28", sport: "football", sportOf: "x" };
const heat: GameCrumb = { id: "0022600400", words: "Mavericks @ Heat", sport: "nba" };
const derby: GameCrumb = { id: "m-1", words: "Arsenal x Chelsea", sport: "football" };

describe("GT-163: the line of a day's boards", () => {
  it("on the day's board: the day, then its sport boards, Extras, and the games no sport board has", () => {
    expect(dayLineOf([other, day, extras, tennis, nba], "day", DAY, [heat, derby])).toEqual({
      day: DAY,
      path: [{ words: "Tue 29 Dec", page: "day", here: true }],
      pages: [
        { words: "NBA", page: "nba" },
        { words: "Tennis", page: "tennis" },
        { words: "Extras", page: "ex" },
      ],
      games: [derby],
    });
  });
  it("with no sport board every game is straight under the day", () => {
    const line = dayLineOf([day], "day", DAY, [heat, derby]);
    expect(line.pages).toEqual([]);
    expect(line.games).toEqual([heat, derby]);
  });
  it("on a sport board: the day, the sport, and that sport's games", () => {
    expect(dayLineOf([day, nba, extras], "nba", DAY, [heat, derby])).toEqual({ day: DAY, path: [{ words: "Tue 29 Dec", page: "day" }, { words: "NBA", page: "nba", here: true }], pages: [], games: [heat] });
  });
  it("on the Extras: the day and Extras, nothing under it", () => {
    expect(dayLineOf([day, nba, extras], "ex", DAY, [heat])).toEqual({ day: DAY, path: [{ words: "Tue 29 Dec", page: "day" }, { words: "Extras", page: "ex", here: true }], pages: [], games: [] });
  });
  it("the day's own board is not in the whiteboard: the line says so", () => {
    expect(dayLineOf([nba], "nba", DAY, []).path[0]).toEqual({ words: "Tue 29 Dec", page: null });
  });
  it("a game's board knows from the list kept whether its sport has a board that day", () => {
    const text = sportBoardsText([other, day, extras, tennis, nba]);
    expect(JSON.parse(text)).toEqual({ "2026-12-28": ["football"], [DAY]: ["tennis", "nba"] });
    expect(hasSportBoard(text, DAY, "nba")).toBe(true);
    expect(hasSportBoard(text, DAY, "football")).toBe(false);
    expect(hasSportBoard(text, "2026-12-30", "nba")).toBe(false);
    expect([null, "", "[]", "null", "not json"].map((t) => hasSportBoard(t, DAY, "nba"))).toEqual([false, false, false, false, false]);
  });
  it("and goes there by address", () => {
    expect(dayAddress(DAY)).toBe("/?date=2026-12-29");
    expect(dayAddress(DAY, "nba")).toBe("/?date=2026-12-29&sport=nba");
  });
});
