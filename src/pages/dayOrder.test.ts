import { describe, expect, it } from "vitest";

import { isOwnName, listRows, orderByDay } from "./dayOrder";

const p = (id: string, day: string, name = "Page 9") => ({ id, day: `2026-12-${day}`, name });
const sorted = (pages: ReturnType<typeof p>[]) => {
  const { order, moved } = orderByDay(pages);
  return [order.map((x) => x.id).join(""), [...moved].sort().join("")];
};

describe("GT-139: the pages of a day sit together, the oldest day on top", () => {
  it("a page of the 26th below the 27th goes to the end of its day, and only it moves", () => {
    expect(sorted([p("a", "25"), p("b", "26"), p("c", "26"), p("d", "27"), p("e", "26")])).toEqual(["abced", "e"]);
  });
  it("in order already: nothing moves, also with no page at all", () => {
    expect(sorted([p("a", "25"), p("b", "26"), p("c", "26")])).toEqual(["abc", ""]);
    expect(sorted([])).toEqual(["", ""]);
  });
  it("a page dragged out of its day comes back to the nearest place in it", () => {
    expect(sorted([p("c", "26"), p("a", "25"), p("b", "26"), p("d", "27")])[0]).toBe("acbd");
    expect(sorted([p("a", "26"), p("c", "26"), p("d", "27"), p("b", "26")])[0]).toBe("acbd");
  });
});

describe("GT-139: what the list writes", () => {
  it("Page 1, 2, 3 under one day; a day with one page is one line", () => {
    const rows = listRows([p("a", "24", "Page 8"), p("b", "26", "Page 11"), p("c", "26", "Page 12"), p("d", "26", "Page 16")]);
    expect(rows.map((r) => [r.head, r.label])).toEqual([
      [null, "Thu 24 Dec 2026"],
      ["Sat 26 Dec 2026", "Page 1"],
      [null, "Page 2"],
      [null, "Page 3"],
    ]);
    expect(rows.map((r) => r.full)).toEqual(["Thu 24 Dec 2026", "Sat 26 Dec 2026 · page 1", "Sat 26 Dec 2026 · page 2", "Sat 26 Dec 2026 · page 3"]);
  });
  it("a typed name is shown as it is, and its page still counts", () => {
    const rows = listRows([p("a", "24", "Plans"), p("b", "26", "Parlays"), p("c", "26", "Page 12")]);
    expect(rows.map((r) => [r.head, r.label])).toEqual([
      ["Thu 24 Dec 2026", null],
      ["Sat 26 Dec 2026", null],
      [null, "Page 2"],
    ]);
  });
  it("tells the whiteboard's own names from typed ones", () => {
    for (const name of ["Page 1", "Page 12", "Page 12 Copy", "Page 12 "]) expect(isOwnName(name)).toBe(true);
    for (const name of ["Plans", "Page", "Page 12 plans", "Board 14/11", ""]) expect(isOwnName(name)).toBe(false);
  });
});
