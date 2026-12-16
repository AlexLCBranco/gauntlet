import { describe, expect, it } from "vitest";

import { boardInfoOf } from "./boardInfo";
import { addGameBoard, GAME_BOARDS_KEY, gameAddress, gameDocKey, gameLabel, gameOfAddress, isGameId, markSeeded, readGameBoards, shortDay } from "./gameBoards";

/** A browser's localStorage, as a plain map. */
const storage = (start: Record<string, string> = {}) => {
  const m = new Map(Object.entries(start));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

describe("GT-60: a board for every NBA game", () => {
  it("a game's board has its own address and its own document, never the main whiteboard's", () => {
    expect(gameAddress("0022600123")).toBe("/?game=0022600123");
    expect(gameOfAddress("?game=0022600123")).toBe("0022600123");
    expect(gameOfAddress("?date=2026-12-14")).toBeNull();
    expect(gameOfAddress("")).toBeNull();
    expect(gameDocKey("0022600123")).toBe("gauntlet-game-0022600123");
    expect(gameDocKey("0022600123")).not.toBe("gauntlet-whiteboard");
  });

  it("an address with an odd game id opens the main whiteboard", () => {
    expect(gameOfAddress("?game=")).toBeNull();
    expect(gameOfAddress("?game=../x")).toBeNull();
    expect(gameOfAddress(`?game=${"1".repeat(41)}`)).toBeNull();
    expect(isGameId("0022600123")).toBe(true);
  });

  it("names the board as the strip shows it: Knicks @ Rockets · 14 Dec", () => {
    expect(shortDay("2026-12-14")).toBe("14 Dec");
    expect(shortDay("2027-01-03")).toBe("3 Jan");
    expect(gameLabel({ away: "Knicks", home: "Rockets", day: "2026-12-14" })).toBe("Knicks @ Rockets · 14 Dec");
    expect(gameLabel({ away: "", home: "Rockets", day: "" })).toBe("TBD @ Rockets");
    // the feed has only team ids: the names are calendarkit's
    expect(boardInfoOf({ gameId: "1", dateEt: "2026-12-14", awayTeam: { teamId: 1610612752, teamTricode: "NYK" }, homeTeam: { teamId: 1610612745, teamTricode: "HOU" } })).toEqual({ away: "Knicks", home: "Rockets", day: "2026-12-14" });
    expect(boardInfoOf({ gameId: "2", awayTeam: { teamId: 0, teamTricode: "" }, homeTeam: { teamId: 0 } })).toEqual({ away: "TBD", home: "TBD", day: "" });
  });

  it("the list: a board is added once (the click), keeps what it had, and is seeded once", () => {
    const s = storage();
    expect(readGameBoards(s)).toEqual({});
    addGameBoard("g1", { away: "Knicks", home: "Rockets", day: "2026-12-14" }, s, 1000);
    addGameBoard("g1", { away: "X", home: "Y", day: "2027-01-01" }, s, 2000);
    expect(readGameBoards(s)).toEqual({ g1: { away: "Knicks", home: "Rockets", day: "2026-12-14", made: 1000 } });
    markSeeded("g1", s);
    expect(readGameBoards(s).g1!.seeded).toBe(true);
    addGameBoard("g2", { away: "Lakers", home: "Suns", day: "2026-12-15" }, s, 3000);
    expect(Object.keys(readGameBoards(s)).sort()).toEqual(["g1", "g2"]);
  });

  it("an unreadable list counts as none, and bad entries are left out", () => {
    expect(readGameBoards(storage({ [GAME_BOARDS_KEY]: "{oops" }))).toEqual({});
    expect(readGameBoards(storage({ [GAME_BOARDS_KEY]: "[1,2]" }))).toEqual({});
    expect(Object.keys(readGameBoards(storage({ [GAME_BOARDS_KEY]: JSON.stringify({ "a/b": { away: "x" }, ok: { away: "A", home: "B", day: "2026-12-14", made: 5 } }) })))).toEqual(["ok"]);
  });
});
