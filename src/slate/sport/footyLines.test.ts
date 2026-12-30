import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { hasNote, LINE_MIN, LINE_PIECES, LINE_ROOM, lineBox, WINDOW_PIECES } from "./footyLines";

// footykit's card is drawn to text here, without a browser: its stores then need to be told what they hold at first
vi.mock("react", async (load) => {
  const react = await load<typeof import("react")>();
  return { ...react, useSyncExternalStore: (sub: () => () => void, get: () => unknown) => react.useSyncExternalStore(sub, get, get) };
});

/** A day's match and what each side played before it, as footykit's snapshot has them. */
const match = (id: string, t: string, h: string, a: string, more: object = {}) => ({ id, t, c: "eng.1", st: "pre", h, a, v: "Highbury", city: "London", r: "Round 12", ...more });
const snap = {
  generatedAt: "2026-11-21T10:00:00Z",
  teams: Object.fromEntries([["1", "Arsenal", "ARS"], ["2", "Chelsea", "CHE"], ["3", "Everton", "EVE"]].map(([id, name, abbr]) => [id, { name, short: name, abbr }])),
  comps: { "eng.1": { name: "Premier League", code: "PL", kind: "league" } },
  clubs: [],
  tables: { "eng.1": [{ name: "Premier League", rows: [["1", 1], ["2", 2], ["3", 3]].map(([team, rank]) => ({ team, rank, pts: 9, p: 5, w: 3, d: 0, l: 2, gf: 9, ga: 5 })) }] },
  matches: [
    match("70", "2026-11-14T15:00Z", "1", "3", { st: "post", hs: 2, as: 0 }),
    match("71", "2026-11-15T15:00Z", "3", "2", { st: "post", hs: 1, as: 1 }),
    match("77", "2026-11-21T15:00Z", "1", "2"),
  ],
};

describe("GT-151: a football match's line", () => {
  let html = "";
  beforeAll(async () => {
    const kit = await import("./footyPinned");
    const data = await kit.loadFootyData("America/Sao_Paulo", `data:application/json,${encodeURIComponent(JSON.stringify(snap))}`);
    html = renderToStaticMarkup(createElement(kit.SlateMatchCard, { data, matchId: "77", timeZone: "America/Sao_Paulo" }));
  });
  const count = (cls: string) => html.split(/class="/).slice(1).filter((x) => x.slice(0, x.indexOf('"')).split(" ").includes(cls)).length;
  const words = () => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

  it("footykit's card has every piece of the line and of its hover window, one per team where it is a team's", () => {
    for (const p of [...LINE_PIECES, ...WINDOW_PIECES]) expect(count(p.cls), p.name).toBe("side" in p && p.side ? 2 : 1);
  });

  it("they say the start, both teams, each side's last result and the stadium, the home side first", () => {
    const text = words();
    expect(text).toContain("12:00");
    expect(text.indexOf("Arsenal")).toBeGreaterThan(-1);
    expect(text.indexOf("Chelsea")).toBeGreaterThan(text.indexOf("Arsenal"));
    expect(html).toMatch(/data-side="home".*W1.*data-side="away".*D1/s);
    expect(text).toContain("Highbury");
  });

  it("is drawn at full size when the widget is wide enough, else smaller, always as wide as the widget", () => {
    expect(lineBox(1017)).toEqual({ zoom: 1, card: 1017 - LINE_ROOM });
    const one = lineBox(509);
    expect(one.card).toBeCloseTo(LINE_MIN, 5);
    expect(one.card * one.zoom).toBeCloseTo(509 - LINE_ROOM, 5);
  });

  it("a note with words in any part, or a mark, is something written; spaces are not", () => {
    const none = { pre: "", live: "", post: "" };
    expect(hasNote(none)).toBe(false);
    expect(hasNote({ ...none, pre: " \n" })).toBe(false);
    expect(hasNote({ ...none, post: "x" })).toBe(true);
    expect(hasNote({ ...none, marks: ["away"] })).toBe(true);
  });
});
