import { describe, expect, it } from "vitest";

import { dayPageOf, extrasName, extrasOf, pageOfDay, sportOfPage, sportPageName, sportPageOf } from "./extras";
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

describe("GT-162: a day's sport boards", () => {
  const all = [...pages.slice(0, 2), { id: "nba", day: DAY, sport: "nba", sportOf: "one" }, ...pages.slice(2)];
  it("are called by their day and sport", () => {
    expect(sportPageName(DAY, "nba")).toBe("Tue 29 Dec · NBA");
    expect(sportPageName(DAY, "football")).toBe("Tue 29 Dec · Football");
  });
  it("one a day for each sport", () => {
    expect(sportPageOf(all, DAY, "nba")).toBe("nba");
    expect(sportPageOf(all, DAY, "football")).toBeNull();
    expect(sportPageOf(all, "2026-12-30", "nba")).toBeNull();
  });
  it("back goes to the page it was made from; an Extras never goes back to a sport board", () => {
    expect(dayPageOf(all, "nba")).toBe("one");
    expect(dayPageOf(all.filter((p) => p.id !== "one" && p.id !== "two"), "ex")).toBeNull();
  });
  it("is told by the page's meta, and right after its day's board it stays", () => {
    expect(sportOfPage(pageOfDay("p", DAY, { sport: "tennis", sportOf: "one" }))).toBe("tennis");
    expect(sportOfPage(pageOfDay("p", DAY, { sport: "chess", sportOf: "one" }))).toBeNull();
    expect(sportOfPage(pageOfDay("p", DAY, {}))).toBeNull();
    expect(orderByDay(all).moved.size).toBe(0);
  });
});
