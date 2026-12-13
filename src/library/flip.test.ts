import { describe, expect, it } from "vitest";

import { dayAndMonth, dayOrder, dayPlace, dayTitle, shortDay } from "./flip";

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
