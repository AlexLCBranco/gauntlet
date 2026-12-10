import { describe, expect, it } from "vitest";

import { copyProblem, libraryFileName, libraryProblem, printText, type LibraryFile } from "./format";

const copy = (over: Partial<LibraryFile> = {}): LibraryFile => ({
  format: "gauntlet-library",
  version: 1,
  savedAt: "2026-12-09T12:00:00.000Z",
  site: "http://localhost",
  pageId: "page:abc",
  page: "Mon 08/12",
  day: "2026-12-08",
  print: "p1",
  content: { pageRecord: { id: "page:abc" }, shapes: [{ id: "shape:a" }, { id: "shape:b" }], bindings: [], assets: [], schema: {} },
  pictures: { "asset:1": "a.png" },
  images: ["a.png"],
  boards: {},
  maps: {},
  slate: null,
  bets: {},
  ...over,
});
const expected = { pageId: "page:abc", savedAt: "2026-12-09T12:00:00.000Z", print: "p1", shapes: 2, pictures: new Map([["a.png", 10]]) };

describe("library copies (GT-32)", () => {
  it("a whole copy has no problem", () => {
    expect(libraryProblem(copy())).toBeNull();
    expect(copyProblem(JSON.stringify(copy()), expected, new Map([["a.png", 10]]))).toBeNull();
  });

  it("a copy cut short is not whole", () => {
    const text = JSON.stringify(copy());
    expect(copyProblem(text.slice(0, text.length - 20), expected, new Map([["a.png", 10]]))).toMatch(/can't be read/);
  });

  it("a copy missing a picture, or with a picture of the wrong size, is not whole", () => {
    expect(copyProblem(JSON.stringify(copy()), expected, new Map())).toMatch(/1 of the copy's 1 picture is missing/);
    expect(copyProblem(JSON.stringify(copy()), expected, new Map([["a.png", 9]]))).toMatch(/missing/);
  });

  it("a copy missing a thing of the page is not whole", () => {
    const short = copy({ content: { ...copy().content, shapes: [{ id: "shape:a" }] } });
    expect(copyProblem(JSON.stringify(short), expected, new Map([["a.png", 10]]))).toMatch(/1 of the page's 2 things/);
  });

  it("another save of the page (an older one) is not the copy just written", () => {
    expect(copyProblem(JSON.stringify(copy({ savedAt: "2026-12-09T11:00:00.000Z" })), expected, new Map([["a.png", 10]]))).toMatch(/not the one just saved/);
  });

  it("other files are not library copies", () => {
    expect(libraryProblem({ format: "gauntlet-archive" })).toMatch(/not a saved board/);
    expect(libraryProblem({ ...copy(), version: 2 })).toMatch(/newer/);
    expect(libraryProblem({ ...copy(), images: [3] })).toMatch(/pictures/);
    expect(libraryProblem({ ...copy(), boards: { b: { name: "x" } } })).toMatch(/a board/);
  });

  it("names the file after the page, safe on Windows", () => {
    expect(libraryFileName("page:Ab_1-x")).toBe("Ab_1-x.json");
    expect(libraryFileName("page:a/b:c")).toBe("a-b-c.json");
  });

  it("the print does not depend on the order of records", () => {
    const a = printText({ page: "P", shapes: [{ id: "shape:b" }, { id: "shape:a" }], bindings: [], assets: [], boards: {}, maps: {}, bets: {} });
    const b = printText({ page: "P", shapes: [{ id: "shape:a" }, { id: "shape:b" }], bindings: [], assets: [], boards: {}, maps: {}, bets: {} });
    expect(a).toBe(b);
    expect(printText({ page: "Q", shapes: [], bindings: [], assets: [], boards: {}, maps: {}, bets: {} })).not.toBe(a);
  });
});
