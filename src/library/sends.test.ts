import { describe, expect, it } from "vitest";

import { inWhiteboard, withRequest, type SendRequest } from "./sends";

const r = (pageId: string, want: "in" | "out", at = 1): SendRequest => ({ file: `${pageId.slice(5)}.json`, pageId, want, at });

describe("GT-50 send requests", () => {
  it("a send then Undo before the whiteboard took it in leaves nothing", () => {
    expect(withRequest([r("page:a", "in")], r("page:a", "out", 2))).toEqual([]);
  });
  it("the same request twice is kept once (the first)", () => {
    expect(withRequest([r("page:a", "in", 1)], r("page:a", "in", 2))).toEqual([r("page:a", "in", 1)]);
  });
  it("requests for other pages stay, in order", () => {
    expect(withRequest([r("page:a", "in"), r("page:b", "out")], r("page:c", "in", 3))).toEqual([r("page:a", "in"), r("page:b", "out"), r("page:c", "in", 3)]);
  });
  it("in the whiteboard: it has the page and no Undo waits, or a send waits", () => {
    expect(inWhiteboard("page:a", ["page:a"], [])).toBe(true);
    expect(inWhiteboard("page:a", [], [])).toBe(false);
    expect(inWhiteboard("page:a", [], [r("page:a", "in")])).toBe(true);
    expect(inWhiteboard("page:a", ["page:a"], [r("page:a", "out")])).toBe(false);
  });
});
