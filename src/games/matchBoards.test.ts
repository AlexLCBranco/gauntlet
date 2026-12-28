import { describe, expect, it } from "vitest";

import { matchDay, matchInfo, matchLinks, matchScore, scoreDates, type Snap } from "./matchBoards";

const snap: Snap = {
  teams: { 1: { name: "Coventry City", short: "Coventry", abbr: "COV" }, 2: { name: "Chelsea", short: "Chelsea", abbr: "CHE" } },
  comps: { "eng.1": { name: "Premier League" } },
  matches: [{ id: "77", t: "2026-11-21T15:00Z", c: "eng.1", st: "pre", h: "1", a: "2" }],
};

describe("GT-145: a football match for its board", () => {
  it("is called by its two teams, with every way they are written, on its Slate day", () => {
    expect(matchInfo(snap, "77")).toEqual({ home: "Coventry", away: "Chelsea", day: "2026-11-21", football: true, names: ["Coventry City", "Coventry", "COV", "Chelsea", "CHE"] });
    expect(matchInfo(snap, "78")).toBeNull();
  });

  it("its day runs until 05:00 in São Paulo; a match with no time yet stays on its date", () => {
    expect(matchDay({ t: "2026-11-22T02:30Z" })).toBe("2026-11-21");
    expect(matchDay({ t: "2026-11-22T07:30Z" })).toBe("2026-11-21");
    expect(matchDay({ t: "2026-11-22T07:30Z", tbd: 1 })).toBe("2026-11-22");
  });

  it("links to Sofascore, FotMob and its day in footykit", () => {
    const links = matchLinks(snap, "77");
    expect(links.map((l) => l.label)).toEqual(["Sofascore", "FotMob", "FootyKit"]);
    expect(new URL(links[0]!.href).searchParams.get("q")).toBe("!ducky site:sofascore.com Coventry City Chelsea Nov 21 2026");
    expect(new URL(links[1]!.href).searchParams.get("q")).toBe("!ducky site:fotmob.com Coventry City Chelsea Nov 21 2026");
    expect(links[2]!.href).toBe("/football/?day=2026-11-21");
    expect(matchLinks(snap, "78")).toEqual([]);
  });

  it("its score: only once it started, and never while hidden", () => {
    expect(matchScore({ st: "in", hs: 1, as: 0 }, false)).toEqual({ home: 1, away: 0, over: false });
    expect(matchScore({ st: "post", hs: 0, as: 0 }, false)).toEqual({ home: 0, away: 0, over: true });
    expect(matchScore({ st: "post", hs: 2, as: 1 }, true)).toBeNull();
    expect(matchScore({ st: "pre" }, false)).toBeNull();
    expect(matchScore({ st: "ppd", hs: 0, as: 0 }, false)).toBeNull();
  });

  it("live scores are asked by US Eastern dates", () => {
    expect(scoreDates([{ t: "2026-11-21T15:00Z" }, { t: "2026-11-22T02:00Z" }, { t: "2026-11-22T06:00Z" }])).toEqual(["20261121", "20261122"]);
  });
});
