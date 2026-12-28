import { describe, expect, it } from "vitest";

import { boardInfoOf } from "./boardInfo";
import { addGameBoard, GAME_BOARDS_KEY, gameAddress, gameBoardList, gameBoardsOfDay, gameDocKey, gameLabel, gameListLine, gameOfAddress, isGameId, setGameScores, longDay, readGameBoards, removeGameBoard, setRostersPut, shortDay, backAddress, stepGame, matchIdOf, matchKey } from "./gameBoards";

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
    expect(longDay("2026-12-18")).toBe("Fri 18 Dec");
    expect(longDay("")).toBe("");
    expect(gameLabel({ away: "", home: "Rockets", day: "" })).toBe("TBD @ Rockets");
    // the feed has only team ids: the names are calendarkit's
    expect(boardInfoOf({ gameId: "1", dateEt: "2026-12-14", awayTeam: { teamId: 1610612752, teamTricode: "NYK" }, homeTeam: { teamId: 1610612745, teamTricode: "HOU" } })).toEqual({ away: "Knicks", home: "Rockets", day: "2026-12-14" });
    expect(boardInfoOf({ gameId: "2", awayTeam: { teamId: 0, teamTricode: "" }, homeTeam: { teamId: 0 } })).toEqual({ away: "TBD", home: "TBD", day: "" });
  });

  it("the list: a board is added once (the click), keeps what it had, and remembers a hidden score", () => {
    const s = storage();
    expect(readGameBoards(s)).toEqual({});
    addGameBoard("g1", { away: "Knicks", home: "Rockets", day: "2026-12-14" }, s, 1000);
    addGameBoard("g1", { away: "X", home: "Y", day: "2027-01-01" }, s, 2000);
    expect(readGameBoards(s)).toEqual({ g1: { away: "Knicks", home: "Rockets", day: "2026-12-14", made: 1000, rosters: "new" } });
    setRostersPut("g1", s);
    expect(readGameBoards(s).g1!.rosters).toBe("put");
    setGameScores("g1", true, s);
    expect(readGameBoards(s).g1!.hideScore).toBe(true);
    setGameScores("g1", false, s);
    expect(readGameBoards(s).g1).not.toHaveProperty("hideScore");
    addGameBoard("g2", { away: "Lakers", home: "Suns", day: "2026-12-15" }, s, 3000);
    expect(Object.keys(readGameBoards(s)).sort()).toEqual(["g1", "g2"]);
  });

  it("an unreadable list counts as none, and bad entries are left out", () => {
    expect(readGameBoards(storage({ [GAME_BOARDS_KEY]: "{oops" }))).toEqual({});
    expect(readGameBoards(storage({ [GAME_BOARDS_KEY]: "[1,2]" }))).toEqual({});
    expect(Object.keys(readGameBoards(storage({ [GAME_BOARDS_KEY]: JSON.stringify({ "a/b": { away: "x" }, ok: { away: "A", home: "B", day: "2026-12-14", made: 5 } }) })))).toEqual(["ok"]);
  });
});

describe("GT-73: the way back and the night's other boards", () => {
  it("back goes to the game's day, or just to the whiteboard", () => {
    expect(backAddress("2026-12-18")).toBe("/?date=2026-12-18&from=game");
    expect(backAddress("")).toBe("/");
    expect(backAddress(undefined)).toBe("/");
  });
  it("‹ › go round the night's boards; a night with one board has none", () => {
    const night = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect([stepGame(night, "a", 1), stepGame(night, "c", 1), stepGame(night, "a", -1)]).toEqual(["b", "a", "c"]);
    expect(stepGame([{ id: "a" }], "a", 1)).toBeNull();
    expect(stepGame(night, "x", 1)).toBeNull();
  });
});

describe("GT-61: the list of game boards", () => {
  const g = (day: string, made: number, away = "Knicks", home = "Rockets") => ({ away, home, day, made });

  it("newest day first; on one day, the board made last first", () => {
    const list = gameBoardList({ a: g("2026-12-14", 1), b: g("2026-12-15", 2), c: g("2026-12-14", 5), d: g("2026-11-30", 9) });
    expect(list.map((x) => x.id)).toEqual(["b", "c", "a", "d"]);
  });

  it("each line says the day, the game and its pages, in plain words", () => {
    expect(gameListLine(g("2026-12-14", 1), 3)).toBe("14 Dec · Knicks @ Rockets · 3 pages");
    expect(gameListLine(g("2026-12-14", 1), 1)).toBe("14 Dec · Knicks @ Rockets · 1 page");
    expect(gameListLine(g("2026-01-02", 1, "Wolves", "Heat"), null)).toBe("2 Jan · Wolves @ Heat");
    expect(gameListLine(g("", 1, "", ""), 2)).toBe("TBD @ TBD · 2 pages");
  });

  it("a day's game boards; a removed one leaves the list, the others stay", () => {
    const s = storage();
    addGameBoard("g1", { away: "Knicks", home: "Rockets", day: "2026-12-14" }, s, 1);
    addGameBoard("g2", { away: "Wolves", home: "Heat", day: "2026-12-14" }, s, 2);
    addGameBoard("g3", { away: "Suns", home: "Kings", day: "2026-12-13" }, s, 3);
    expect(gameBoardsOfDay("2026-12-14", readGameBoards(s)).map((x) => x.id)).toEqual(["g2", "g1"]);
    removeGameBoard("g2", s);
    expect(Object.keys(readGameBoards(s)).sort()).toEqual(["g1", "g3"]);
    removeGameBoard("nope", s);
    expect(Object.keys(readGameBoards(s)).sort()).toEqual(["g1", "g3"]);
  });
});

describe("GT-145: a football match's board", () => {
  const match = { home: "Arsenal", away: "Chelsea", day: "2026-11-21", football: true as const, names: ["Arsenal", "ARS", "Chelsea", "CHE"] };

  it("its key is footykit's match id, its address ?match=<id>, and it never mixes with an NBA game", () => {
    const id = matchKey("401941713");
    expect(gameAddress(id)).toBe("/?match=401941713");
    expect(gameOfAddress("?match=401941713")).toBe(id);
    expect(matchIdOf(id)).toBe("401941713");
    expect(gameDocKey(id)).toBe("gauntlet-match-401941713");
    expect(gameOfAddress("?game=401941713")).toBe("401941713");
    expect(gameDocKey("401941713")).toBe("gauntlet-game-401941713");
    expect(matchIdOf("0022600430")).toBeNull();
    // no address but its own opens it, and no nonsense opens anything
    expect(gameOfAddress("?game=m-401941713")).toBeNull();
    expect(gameOfAddress("?match=a%20b")).toBeNull();
    expect(gameOfAddress("?match=")).toBeNull();
  });

  it("is in the list, home team first, with no rosters to put on it", () => {
    const s = storage();
    addGameBoard(matchKey("1"), match, s, 5);
    const back = readGameBoards(s)[matchKey("1")]!;
    expect(back).toEqual({ ...match, made: 5 });
    expect(gameLabel(back)).toBe("Arsenal x Chelsea · 21 Nov");
    expect(gameListLine(back, 1)).toBe("21 Nov · Arsenal x Chelsea · 1 page");
  });
});
