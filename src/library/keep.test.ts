import { describe, expect, it } from "vitest";

import { pagesToLeave } from "./keep";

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
