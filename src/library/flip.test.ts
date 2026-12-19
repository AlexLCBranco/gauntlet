import { describe, expect, it } from "vitest";

import { dayAddress, dayAndMonth, dayOrder, dayPlace, dayTitle, fromAddress, shortDay } from "./flip";

const b = (page: string, day: string | null, savedAt: string, order = "a1") => ({ page, day, savedAt, order });

describe("GT-46 flipping saved boards day by day", () => {
  const list = dayOrder([
    b("C", "2026-11-14", "2026-11-14T20:00:00Z", "a3"),
    b("A", "2026-11-12", "2026-11-12T10:00:00Z"),
    b("B2", "2026-11-14", "2026-11-14T09:00:00Z", "a2"),
    b("D", null, "2026-11-16T15:00:00Z"),
    b("B1", "2026-11-14", "2026-11-15T09:00:00Z", "a1"),
  ]);

  it("puts the oldest day first, and the pages of one day in the whiteboard's order", () => {
    expect(list.map((x) => x.page)).toEqual(["A", "B1", "B2", "C", "D"]);
  });

  it("counts the pages of one day", () => {
    expect(dayPlace(list, 0)).toEqual({ day: "2026-11-12", n: 1, of: 1 });
    expect(dayPlace(list, 1)).toEqual({ day: "2026-11-14", n: 1, of: 3 });
    expect(dayPlace(list, 3)).toEqual({ day: "2026-11-14", n: 3, of: 3 });
    expect(dayPlace(list, 4)).toEqual({ day: "2026-11-16", n: 1, of: 1 });
  });

  it("writes the day short, with 1 of 2 when a day has two pages", () => {
    expect(shortDay("2026-11-14")).toBe("Sat 14 Nov 2026");
    expect(dayAndMonth("2026-11-14")).toBe("14 Nov");
    expect(dayTitle(list, 0)).toBe("Thu 12 Nov 2026");
    expect(dayTitle(list, 2)).toBe("Sat 14 Nov · 2 of 3");
  });
});

describe("GT-49 a link for each day", () => {
  const list = dayOrder([
    { file: "a", day: "2026-11-10", savedAt: "2026-11-10T10:00:00Z", order: "a1" },
    { file: "b1", day: "2026-11-13", savedAt: "2026-11-13T10:00:00Z", order: "a2" },
    { file: "b2", day: "2026-11-13", savedAt: "2026-11-13T11:00:00Z", order: "a3" },
    { file: "c", day: "2026-11-16", savedAt: "2026-11-16T10:00:00Z", order: "a4" },
  ]);
  const at = (search: string) => {
    const r = fromAddress(list, search);
    return r && [list[r.index]!.file, r.note];
  };

  it("writes the address of each board", () => {
    expect(list.map((_, i) => dayAddress(list, i))).toEqual(["?date=2026-11-10", "?date=2026-11-13", "?date=2026-11-13&page=2", "?date=2026-11-16"]);
  });

  it("opens the day asked for, and its second page", () => {
    expect(at("?date=2026-11-13")).toEqual(["b1", null]);
    expect(at("?date=2026-11-13&page=2")).toEqual(["b2", null]);
    expect(at("?date=2026-11-13&page=9")).toEqual(["b2", null]);
    expect(at("?open=a")).toEqual(["a", null]);
  });

  it("GT-75: with no board asked for (or one that is gone), no board: you pick one", () => {
    expect(at("")).toBeNull();
    expect(at("?month=2026-11")).toBeNull();
    expect(at("?open=gone.json")).toBeNull();
  });

  it("a day with no board opens the closest day with a note (the older on a tie)", () => {
    expect(at("?date=2026-11-14")).toEqual(["b1", "No board on 14 Nov. Showing 13 Nov."]);
    expect(at("?date=2026-11-15")).toEqual(["c", "No board on 15 Nov. Showing 16 Nov."]);
    expect(at("?date=2026-11-07")).toEqual(["a", "No board on 7 Nov. Showing 10 Nov."]);
    expect(at("?date=2026-11-12")).toEqual(["b1", "No board on 12 Nov. Showing 13 Nov."]);
    // 11 Nov: one day from the 10th, two from the 13th.
    expect(at("?date=2026-11-11")).toEqual(["a", "No board on 11 Nov. Showing 10 Nov."]);
    expect(at("?date=banana")).toEqual(["c", 'No board on "banana". Showing the newest board.']);
  });
});
