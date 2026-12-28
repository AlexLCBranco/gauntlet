import { describe, expect, it } from "vitest";

import { BAR, barWidth, DEFAULT_LAYOUT, fitBar, GAME_ONLY, KEYS, LABELS, MORE, moveTool, normalizeLayout, REMOVED, sameLayout, SEPARATOR, tooltip, unseenTools, visibleBar } from "./toolbarLayout";

describe("toolbar layout", () => {
  const onBar = BAR.filter((id) => id !== SEPARATOR);

  it("is the owner's: four drawing tools, a separator, Board, Map and Slate; the ⋮ menu in order", () => {
    expect(BAR).toEqual(["select", "rectangle", "arrow", "line", SEPARATOR, "widgets", "board", "map", "slate", "bets", "ladder", "planned", "injuries", "rosters", "lines", "plays", "angle", "stats", "rotations", "stamps"]);
    expect(MORE).toEqual(["asset", "embed", "lasso", "markup", "text", "draw"]);
  });

  it("every tool is in one place only, has a name, and none is a removed one", () => {
    const all = [...onBar, ...MORE];
    expect(new Set(all).size).toBe(all.length);
    for (const id of all) expect(LABELS[id], id).toBeTruthy();
    for (const id of REMOVED) expect(all).not.toContain(id);
  });

  it("every tool has keys; no key is used twice; each hint is one of its tool's keys", () => {
    for (const id of [...onBar, ...MORE]) expect(Boolean(KEYS[id]), id).toBe(!GAME_ONLY.has(id));
    const all = Object.values(KEYS).flatMap((k) => k.kbd.split(","));
    expect(new Set(all).size).toBe(all.length);
    for (const [id, k] of Object.entries(KEYS)) expect(k.kbd.split(","), id).toContain(k.hint.toLowerCase());
    // B, M, I are free: tldraw's draw tool lost B, and none of these is a
    // removed tool's or tldraw action's key.
    for (const key of ["b", "m", "i"]) expect(all.filter((x) => x === key)).toHaveLength(1);
  });

  it("tooltips read as Excalidraw's", () => {
    expect(tooltip("rectangle")).toBe("Rectangle — R or 2");
    expect(tooltip("asset")).toBe("Insert image — 9");
    expect(tooltip("draw")).toBe("Draw — P or 7 or X");
    expect(tooltip("markup")).toBe("Markup — K");
  });
});

describe("arranging the toolbar (step 3)", () => {
  const D = DEFAULT_LAYOUT;

  it("pins a menu tool onto the bar at the drop place, and unpins a bar tool into the menu", () => {
    const pinned = moveTool(D, "lasso", "bar", 1);
    expect(pinned.bar).toEqual(["select", "lasso", "rectangle", "arrow", "line", SEPARATOR, "widgets", "board", "map", "slate", "bets", "ladder", "planned", "injuries", "rosters", "lines", "plays", "angle", "stats", "rotations", "stamps"]);
    expect(pinned.more).toEqual(["asset", "embed", "markup", "text", "draw"]);
    const unpinned = moveTool(D, "rectangle", "more", 0);
    expect(unpinned.bar).toEqual(["select", "arrow", "line", SEPARATOR, "widgets", "board", "map", "slate", "bets", "ladder", "planned", "injuries", "rosters", "lines", "plays", "angle", "stats", "rotations", "stamps"]);
    expect(unpinned.more[0]).toBe("rectangle");
  });

  it("reorders within the bar and within the menu", () => {
    expect(moveTool(D, "map", "bar", 0).bar).toEqual(["map", "select", "rectangle", "arrow", "line", SEPARATOR, "widgets", "board", "slate", "bets", "ladder", "planned", "injuries", "rosters", "lines", "plays", "angle", "stats", "rotations", "stamps"]);
    expect(moveTool(D, "draw", "more", 0).more).toEqual(["draw", "asset", "embed", "lasso", "markup", "text"]);
    // An index past the end goes last.
    expect(moveTool(D, "select", "bar", 99).bar.at(-1)).toBe("select");
  });

  it("GT-111: where a tool has no button, a drop's place does not count it", () => {
    const at = D.bar.indexOf("stats");
    // on the whiteboard Stats is dropped before Stamps: its place among the buttons drawn is one less
    const to = moveTool(D, "map", "bar", at - 1, GAME_ONLY).bar;
    expect(to.slice(to.indexOf("stats"))).toEqual(["stats", "map", "rotations", "stamps"]);
  });

  it("Select and the separator never go into the menu; a move that changes nothing returns the same layout", () => {
    expect(moveTool(D, "select", "more", 0)).toBe(D);
    expect(moveTool(D, SEPARATOR, "more", 0)).toBe(D);
    expect(moveTool(D, SEPARATOR, "bar", 0)).toBe(D);
    expect(moveTool(D, "nonsense", "bar", 0)).toBe(D);
    expect(moveTool(D, "rectangle", "bar", 1)).toBe(D);
  });

  it("a stored layout is made whole; an unreadable one is the default", () => {
    for (const bad of [null, "x", 3, {}, { bar: "x", more: [] }]) expect(normalizeLayout(bad)).toBe(D);
    const fixed = normalizeLayout({ bar: ["lasso", "lasso", "zzz", "rectangle"], more: ["select", "asset", 7] });
    // Select back on the bar; every tool once; missing ones right after the tool they follow in the default.
    expect(fixed.bar).toEqual(["lasso", "rectangle", "arrow", "line", SEPARATOR, "widgets", "board", "map", "slate", "bets", "ladder", "planned", "injuries", "rosters", "lines", "plays", "angle", "stats", "rotations", "stamps", "select"]);
    expect(fixed.more).toEqual(["asset", "embed", "markup", "text", "draw"]);
    const all = [...fixed.bar, ...fixed.more];
    expect(new Set(all).size).toBe(all.length);
    expect(sameLayout(normalizeLayout({ bar: [...D.bar], more: [...D.more] }), D)).toBe(true);
    // GT-27: a tool newer than the stored layout (Bets) lands right after the tool it follows in the default (Slate),
    // wherever the owner put that one; with Slate in the menu, at the bar's end
    const moved = normalizeLayout({ bar: ["select", "slate", "rectangle", SEPARATOR, "stamps"], more: ["board", "map", "widgets", "arrow", "line", ...D.more] });
    expect(moved.bar).toEqual(["select", "slate", "bets", "ladder", "planned", "injuries", "rosters", "lines", "plays", "angle", "stats", "rotations", "rectangle", SEPARATOR, "stamps"]);
    const away = normalizeLayout({ bar: ["select", SEPARATOR, "stamps"], more: ["slate", "board", "map", "widgets", "arrow", "line", "rectangle", ...D.more] });
    expect(away.bar).toEqual(["select", SEPARATOR, "stamps", "bets", "ladder", "planned", "injuries", "rosters", "lines", "plays", "angle", "stats", "rotations"]);
  });
});

describe("the bar never overflows", () => {
  const ALL = ["select", "rectangle", "arrow", "line", SEPARATOR, "widgets", "board", "map", "slate", "bets", "ladder", "planned", "injuries", "rosters", "lines", "plays", "angle", "stats", "rotations", "stamps", "asset", "embed", "lasso", "markup", "text", "draw"];

  it("measures as toolbar.css draws it: the default bar is 773 px, everything pinned 1013 px; 40 px more with a game board's Angle button", () => {
    expect(barWidth(visibleBar(BAR.filter((id) => !GAME_ONLY.has(id))))).toBe(773);
    expect(barWidth(visibleBar(BAR))).toBe(813);
    expect(barWidth(visibleBar(ALL))).toBe(1053);
  });

  it("GT-145: a football match's board has Bets, Angle, stamps and pictures, and none of the NBA's tools", () => {
    const seen = (board: "none" | "nba" | "football") => ALL.filter((id) => id !== SEPARATOR && !unseenTools(board).has(id));
    const football = seen("football");
    for (const id of ["injuries", "rosters", "lines", "plays", "stats", "rotations"]) expect(football).not.toContain(id);
    for (const id of ["bets", "planned", "ladder", "angle", "slate", "stamps", "text", "asset", "board"]) expect(football).toContain(id);
    // an NBA game's board has every tool; the whiteboard as before
    expect(seen("nba")).toEqual(ALL.filter((id) => id !== SEPARATOR));
    expect(unseenTools("none")).toEqual(GAME_ONLY);
  });

  it("the separator shows only between two tools", () => {
    expect(visibleBar(["select", SEPARATOR])).toEqual(["select"]);
    expect(visibleBar([SEPARATOR, "select", "map"])).toEqual(["select", "map"]);
    expect(visibleBar(["select", SEPARATOR, "map"])).toEqual(["select", SEPARATOR, "map"]);
  });

  it("with room, everything shows; short of room, the last pinned tools wait in the menu, in bar order; Select always stays", () => {
    expect(fitBar(ALL, 1053)).toEqual({ shown: ALL, spilled: [] });
    const narrow = fitBar(ALL, 820);
    expect(narrow.spilled).toEqual(["asset", "embed", "lasso", "markup", "text", "draw"]);
    expect(barWidth(narrow.shown)).toBeLessThanOrEqual(820);
    const tiny = fitBar(ALL, 10);
    expect(tiny.shown).toEqual(["select"]);
    expect(tiny.spilled).toEqual(ALL.filter((id) => id !== "select" && id !== SEPARATOR));
  });
});
