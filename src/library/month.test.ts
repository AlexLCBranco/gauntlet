import { describe, expect, it } from "vitest";
import { addMonths, monthDays, monthList, monthName, monthOf } from "./month";

describe("GT-75 the months of the page where you pick a board", () => {
  const days = ["2026-10-30", "2026-08-02", "2026-11-12"];

  it("moves over a year's end and names a month", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(monthName("2026-11")).toBe("November 2026");
  });

  it("lays a month out Monday first", () => {
    const nov = monthDays("2026-11"); // 1 Nov 2026 is a Sunday
    expect(nov.slice(0, 7)).toEqual(["", "", "", "", "", "", "2026-11-01"]);
    expect(nov.at(-1)).toBe("2026-11-30");
    expect(monthDays("2028-02").filter(Boolean)).toHaveLength(29);
  });

  it("lists every month from the oldest board's to today's, newest first, empty ones too", () => {
    expect(monthList(days, "2026-12-19")).toEqual(["2026-12", "2026-11", "2026-10", "2026-09", "2026-08"]);
    expect(monthList(days, "2026-10-01")).toEqual(["2026-11", "2026-10", "2026-09", "2026-08"]);
    expect(monthList([], "2026-10-01")).toEqual(["2026-10"]);
  });

  it("opens on the month asked for, else on the newest board's", () => {
    const at = (search: string) => monthOf(search, days, "2026-12-19");
    expect(at("")).toBe("2026-11");
    expect(at("?month=2026-09")).toBe("2026-09");
    expect(at("?month=2026-12")).toBe("2026-12");
    expect(at("?month=1999-01")).toBe("2026-11");
    expect(at("?month=banana")).toBe("2026-11");
  });
});
