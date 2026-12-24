import { describe, expect, it } from "vitest";

import type { Injury } from "../injuries/injuries";
import { foldName } from "../injuries/names";
import { TEAMS } from "../stats/espn";
import { asOf, injuryOf, nextMark, nickname, seasonOf, teamLines, triOf, usableRoster, withMark, withNote, withPick, type DayMarks, type Roster } from "./rosters";

const p = (id: number, full: string, min: number, gp = 10) => ({ id, name: full.split(" ").at(-1)!, full, gp, min });
const nyk: Roster = { api: 1, season: "2026-27", team: "NYK", stamp: "s", players: [p(1, "Jalen Brunson", 35.3), p(2, "Karl-Anthony Towns", 32.9), p(3, "Pacôme Dadiet", 9.1), p(4, "New Guy", 0, 0)] };
const hurt = (full: string, status: Injury["status"], team = "NY", why = "wrist"): Injury => ({ id: full, team, name: full, full, status, why, at: "", back: "" });
const shown = (injuries: Injury[], marks: DayMarks = {}) => teamLines(nyk, injuries, marks).map((l) => `${l.name}${l.status && ` ${l.status}`}${l.mine ? " mine" : ""}`);

describe("GT-81: the lines", () => {
  it("minutes order; an Out player goes under the others; a questionable one stays where he is", () => {
    expect(shown([])).toEqual(["Brunson", "Towns", "Dadiet", "Guy"]);
    expect(shown([hurt("Jalen Brunson", "out"), hurt("Karl Anthony Towns", "questionable")])).toEqual(["Towns questionable", "Dadiet", "Guy", "Brunson out"]);
  });
  it("the owner's mark wins over the list, also when it says he plays; without it the list's status is back", () => {
    const list = [hurt("Jalen Brunson", "out")];
    const mark = (status: "playing" | "questionable" | "out"): DayMarks => ({ "jalen brunson": { status, full: "Jalen Brunson", team: "NYK" } });
    expect(shown(list, mark("playing"))[0]).toBe("Brunson mine");
    expect(shown(list, mark("questionable"))[0]).toBe("Brunson questionable mine");
    expect(shown([], mark("out")).at(-1)).toBe("Brunson out mine");
    expect(shown(list).at(-1)).toBe("Brunson out");
  });
  it("names match without accents, signs and Jr.; no match is no status; two of a name: only the one on the team", () => {
    expect(foldName("Luka Dončić")).toBe(foldName("Luka Doncic"));
    expect(foldName("Craig Porter Jr.")).toBe(foldName("Craig Porter"));
    expect(foldName("Nae'Qwan Tomlin")).toBe("naeqwan tomlin");
    expect(shown([hurt("Pacome Dadiet", "out")]).at(-1)).toBe("Dadiet out");
    expect(shown([hurt("Jaylen Brunson", "out")])).toEqual(shown([]));
    const two = [hurt("Jalen Brunson", "out", "LAL"), hurt("Jalen Brunson", "questionable", "NY")];
    expect(injuryOf(nyk.players[0]!, "NYK", two)?.status).toBe("questionable");
    expect(injuryOf(nyk.players[0]!, "BOS", two)).toBeUndefined();
  });
  it("a click goes Playing → Questionable → Out → Playing; ESPN's in-between words go to Out", () => {
    expect([nextMark(""), nextMark("questionable"), nextMark("out"), nextMark("doubtful"), nextMark("maybe")]).toEqual(["questionable", "out", "playing", "out", "out"]);
  });
});

describe("GT-119: why he is marked", () => {
  const marked = withMark({}, "NYK", "Jalen Brunson", "questionable");
  const why = withNote(marked, "Jalen Brunson", "  spare spot, 3in4 ");
  it("the reason is saved with its mark, is on his line, and goes when the mark goes", () => {
    expect(why).toEqual({ "jalen brunson": { status: "questionable", full: "Jalen Brunson", team: "NYK", note: "spare spot, 3in4" } });
    expect(teamLines(nyk, [], why).map((l) => l.note)).toEqual(["spare spot, 3in4", undefined, undefined, undefined]);
    const off = withMark(why, "NYK", "Jalen Brunson", null);
    expect(off).toEqual({});
    // marked again later: no old reason
    expect(withMark(off, "NYK", "Jalen Brunson", "out")["jalen brunson"]).not.toHaveProperty("note");
  });
  it("another status keeps the reason; an emptied one is gone; no mark, no reason", () => {
    expect(withMark(why, "NYK", "Jalen Brunson", "out")["jalen brunson"]).toMatchObject({ status: "out", note: "spare spot, 3in4" });
    expect(withNote(why, "Jalen Brunson", " ")).toEqual(marked);
    expect(withNote({}, "Jalen Brunson", "Twitter")).toEqual({});
  });
  it("a quick reason goes after what is typed, once", () => {
    expect([withPick("", "Twitter"), withPick("Shams said it", "Twitter"), withPick("twitter", "Twitter")]).toEqual(["Twitter", "Shams said it, Twitter", "twitter"]);
  });
});

it("GT-81: when a roster that has stopped is from, never passing later or earlier news off as the game day's", () => {
  const game = { day: "2026-12-21", tip: Date.parse("2026-12-22T00:30:00Z") };
  const dayOf = (at: number) => new Date(at - 8 * 3_600_000).toISOString().slice(0, 10);
  const say = (at: string, late: boolean) => asOf({ at: Date.parse(at), late }, game, dayOf, (d) => d);
  expect(say("2026-12-22T00:10:00Z", false)).toBe("As of 2026-12-21, tip-off");
  expect(say("2026-12-19T20:00:00Z", false)).toBe("As of 2026-12-19");
  expect(say("2026-12-22T15:00:00Z", true)).toBe("Saved after the game, 2026-12-22");
  expect(say("2026-12-22T01:30:00Z", true)).toBe("Saved after the start, 2026-12-21");
});

it("GT-81: the season is in the game's id; an answer for another team or of another shape is not used; every team has its nickname", () => {
  expect([seasonOf("0022600411"), seasonOf("0029900001"), seasonOf("x")]).toEqual(["2026-27", "2099-00", ""]);
  expect(usableRoster(nyk, "2026-27/NYK")).toBe(nyk);
  expect(usableRoster(nyk, "2026-27/CLE")).toBeNull();
  expect(usableRoster({ ...nyk, players: [{ id: 1 }] }, "2026-27/NYK")).toBeNull();
  expect(["NYK", "GSW", "POR", "MIN", "PHI"].map(nickname)).toEqual(["Knicks", "Warriors", "Trail Blazers", "Timberwolves", "76ers"]);
  expect(TEAMS.length).toBe(30);
  expect(["NY", "GS", "UTAH", "WSH", "CLE"].map(triOf)).toEqual(["NYK", "GSW", "UTA", "WAS", "CLE"]);
});
