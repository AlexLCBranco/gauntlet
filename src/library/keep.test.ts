import { describe, expect, it } from "vitest";

import { DEFAULT_KEEP, KEEP_KEY, pagesToLeave, readKeep } from "./keep";

/** A browser's localStorage, as a plain map. */
const storage = (start: Record<string, string> = {}) => {
  const m = new Map(Object.entries(start));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

const pages = (n: number, pinned: number[] = []) => Array.from({ length: n }, (_, i) => ({ id: `page:${i + 1}`, pinned: pinned.includes(i + 1) }));
const all = () => true;

describe("GT-32 step 5: pages past the newest N leave the whiteboard", () => {
  it("26 pages with 30 kept: nothing leaves", () => {
    expect(pagesToLeave(pages(26), 30, "page:26", all)).toEqual({ leave: [], waiting: [] });
  });

  it("31 pages: only the oldest leaves", () => {
    expect(pagesToLeave(pages(31), 30, "page:31", all)).toEqual({ leave: ["page:1"], waiting: [] });
  });

  it("a page without a checked copy waits, and no newer page leaves in its place", () => {
    expect(pagesToLeave(pages(32), 30, "page:32", (id) => id !== "page:1")).toEqual({ leave: ["page:2"], waiting: ["page:1"] });
  });

  it("a kept (pinned) page and the page shown now stay; the next oldest leaves", () => {
    expect(pagesToLeave(pages(32, [1]), 30, "page:2", all)).toEqual({ leave: ["page:3", "page:4"], waiting: [] });
  });

  it("the number is a setting: 28 kept of 31 moves three", () => {
    expect(pagesToLeave(pages(31), 28, "page:31", all).leave).toEqual(["page:1", "page:2", "page:3"]);
  });
});

describe("GT-51: the whiteboard keeps 7 pages", () => {
  it("the default is 7", () => {
    expect(DEFAULT_KEEP).toBe(7);
    expect(readKeep(storage())).toBe(7);
  });

  it("the 30 saved in his browser becomes 7 once", () => {
    const s = storage({ [KEEP_KEY]: "30" });
    expect(readKeep(s)).toBe(7);
    expect(s.m.get(KEEP_KEY)).toBe("7");
  });

  it("after that, his own choice stays", () => {
    const s = storage({ [KEEP_KEY]: "30" });
    readKeep(s);
    s.setItem(KEEP_KEY, "12");
    expect(readKeep(s)).toBe(12);
    expect(readKeep(s)).toBe(12);
  });

  it("10 pages with 7 kept: the 3 oldest leave", () => {
    expect(pagesToLeave(pages(10), 7, "page:10", all).leave).toEqual(["page:1", "page:2", "page:3"]);
  });
});
