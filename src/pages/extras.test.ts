import { describe, expect, it } from "vitest";

import { dayPageOf, extrasName, extrasOf } from "./extras";
import { orderByDay } from "./dayOrder";

const DAY = "2026-12-29";
const pages = [
  { id: "before", day: "2026-12-28" },
  { id: "one", day: DAY },
  { id: "ex", day: DAY, extras: "two" },
  { id: "two", day: DAY },
  { id: "after", day: "2026-12-30" },
];

describe("GT-153: a day's Extras", () => {
  it("is called by its day", () => {
    expect(extrasName(DAY)).toBe("Tue 29 Dec · Extras");
  });
  it("one a day, whichever page of the day asks; another day has none", () => {
    expect(extrasOf(pages, "one")).toBe("ex");
    expect(extrasOf(pages, "two")).toBe("ex");
    expect(extrasOf(pages, "before")).toBeNull();
  });
  it("back goes to the page it was made from, else to the day's first page, else nowhere", () => {
    expect(dayPageOf(pages, "ex")).toBe("two");
    expect(dayPageOf(pages.filter((p) => p.id !== "two"), "ex")).toBe("one");
    expect(dayPageOf(pages.map((p) => (p.id === "two" ? { ...p, day: "2026-12-30" } : p)), "ex")).toBe("one");
    expect(dayPageOf(pages.filter((p) => p.id !== "one" && p.id !== "two"), "ex")).toBeNull();
  });
  it("put right after its day's board, it stays there: the order by day moves nothing", () => {
    expect(orderByDay(pages).moved.size).toBe(0);
  });
});
