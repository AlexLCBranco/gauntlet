import { describe, expect, it } from "vitest";

import { PAGE_NAMES, pageNamed } from "./pageNames";

describe("GT-130: the names for a game board's pages", () => {
  it("are the owner's, in the order of the game", () => {
    expect(PAGE_NAMES.map((n) => n.name)).toEqual(["Pregame", "1H live", "Halftime", "3Q live", "4Q", "4Q live"]);
  });
  it("a name typed by hand counts as used, whatever its letters; a longer name does not", () => {
    const pages = [{ name: "Page 1" }, { name: " halftime " }, { name: "4Q live" }];
    expect(pageNamed(pages, "Halftime")).toBe(pages[1]);
    expect(pageNamed(pages, "4Q")).toBeUndefined();
  });
});
