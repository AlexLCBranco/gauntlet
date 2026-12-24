import { describe, expect, it } from "vitest";

import { canRename, categoryOf, deleteCategory, EMPTY_SHELF, isTaken, putNextTo, quickRow, readShelf, renameCategory, sections, toCategory, typedCategory, withName, withoutStamp, withPin, withUse, type Shelf } from "./shelf";

const ids = ["a", "b", "c"];
const view = (s: Shelf, search?: string) => Object.fromEntries(sections(ids, s, search).map((x) => [x.title, x.ids]));

describe("GT-120: stamps in categories, with names and pins", () => {
  it("stamps made before: all Unsorted, none pinned; also when what is stored can't be read", () => {
    for (const stored of [undefined, null, "?", {}, { categories: 3, pins: "a", of: 1 }]) expect(view(readShelf(stored))).toEqual({ Pinned: [], Unsorted: ids });
  });

  it("an added stamp with no category is Unsorted; one with a category is there, and that one is picked next time", () => {
    const s = toCategory(toCategory(EMPTY_SHELF, ["a"], "Logos"), ["b"], "");
    expect(view(s)).toEqual({ Pinned: [], Logos: ["a"], Unsorted: ["b", "c"] });
    expect(s.last).toBe("");
    expect(toCategory(s, ["c"], "Logos").last).toBe("Logos");
  });

  it("Pinned is first and Unsorted last; a pinned stamp is in its category too, and pins keep the owner's order", () => {
    let s = toCategory(EMPTY_SHELF, ["a"], "Logos");
    s = withPin(withPin(s, "c"), "a");
    expect(sections(ids, s).map((x) => x.title)).toEqual(["Pinned", "Logos", "Unsorted"]);
    expect(view(s)).toEqual({ Pinned: ["c", "a"], Logos: ["a"], Unsorted: ["b", "c"] });
    expect(withPin(s, "a", "c").pins).toEqual(["a", "c"]);
  });

  it("deleting a category moves its stamps to Unsorted, and they stay pinned", () => {
    const s = deleteCategory(withPin(toCategory(EMPTY_SHELF, ["a", "b"], "Logos"), "a"), "Logos");
    expect(view(s)).toEqual({ Pinned: ["a"], Unsorted: ids });
    expect(s.last).toBe("");
    // the same name made again starts empty
    expect(view(toCategory(s, ["c"], "Logos"))).toMatchObject({ Logos: ["c"], Unsorted: ["a", "b"] });
  });

  it("renaming a category takes its stamps along; a name in use, or the app's own words, change nothing", () => {
    const s = toCategory(toCategory(EMPTY_SHELF, ["a"], "Logos"), ["b"], "Icons");
    expect(view(renameCategory(s, "Icons", " Small  icons "))).toMatchObject({ Logos: ["a"], "Small icons": ["b"] });
    expect(renameCategory(s, "Icons", "Small icons").last).toBe("Small icons");
    for (const no of ["", "logos", "Pinned", "unsorted"]) expect(renameCategory(s, "Icons", no)).toBe(s);
    expect(canRename(s, "Icons", "ICONS")).toBe(true);
  });

  it("a typed category that is there already is that one, in big or small letters", () => {
    const s = toCategory(EMPTY_SHELF, ["a"], "Seleção");
    expect(typedCategory(s, " selecao ")).toBe("Seleção");
    expect(typedCategory(s, "Teams")).toBe("Teams");
    expect(typedCategory(s, "unsorted")).toBe("");
    expect(typedCategory(s, "  ")).toBe("");
    expect(isTaken("pinned")).toBe(true);
  });

  it("search looks in names and categories", () => {
    const s = withName(toCategory(EMPTY_SHELF, ["a"], "Logos"), "b", "Lakers logo");
    expect(view(s, "LOGO")).toEqual({ Pinned: [], Logos: ["a"], Unsorted: ["b"] });
    expect(view(s, "lakers")).toEqual({ Pinned: [], Logos: [], Unsorted: ["b"] });
  });

  it("a deleted stamp leaves nothing behind", () => {
    const s = withoutStamp(withPin(withName(EMPTY_SHELF, "a", "x"), "a"), "a");
    expect(s).toEqual(EMPTY_SHELF);
    expect(categoryOf(s, "a")).toBe("");
  });

  it("moving next to another: before it, after it, or to the end", () => {
    expect(putNextTo(ids, "c", "a")).toEqual(["c", "a", "b"]);
    expect(putNextTo(ids, "a", "b", true)).toEqual(["b", "a", "c"]);
    expect(putNextTo(ids, "a", null)).toEqual(["b", "c", "a"]);
    expect(putNextTo(ids, "b", "b")).toEqual(ids);
  });
});

describe("GT-121: the quick tray's row", () => {
  it("pinned first, in the owner's order, whatever was used; then the last used; then the newest", () => {
    const s = withUse(withPin(withPin(EMPTY_SHELF, "c"), "a"), ["b"], 5);
    expect(quickRow(["a", "b", "c", "d", "e"], s, s.of, 8)).toEqual(["c", "a", "b", "e", "d"]);
    expect(quickRow(["a", "b", "c", "d", "e"], s, s.of, 3)).toEqual(["c", "a", "b"]);
    const later = withUse(withUse(s, ["a"], 8), ["d"], 9);
    expect(quickRow(["a", "b", "c", "d", "e"], later, later.of, 8)).toEqual(["c", "a", "d", "b", "e"]);
  });
  it("while the tray is open a use moves nothing; one added meanwhile comes in first", () => {
    const s = withUse(withUse(EMPTY_SHELF, ["a"], 1), ["b"], 2);
    const now = withUse(withUse(s, ["a"], 3), ["n"], 4);
    expect(quickRow(["a", "b"], now, s.of, 8)).toEqual(["b", "a"]);
    expect(quickRow(["a", "b", "n"], now, s.of, 8)).toEqual(["n", "b", "a"]);
  });
});
