import { describe, expect, it } from "vitest";

import { findPageForDay, parseDay } from "./dayLink";
import { dayHeads, localDay, mostDays, pickDay, placeInDay, realDayOf, shortDay, shortDayNoYear, startDay, widgetDays, type DayedPage } from "./pageDay";

const base = { widgets: [] as string[], name: "Page 5", saved: "2026-12-11", today: "2026-12-11" };

describe("pickDay (GT-43): hand > Slate/Bets > made > name > saved", () => {
  it("a day set by hand wins over everything", () => {
    expect(pickDay({ ...base, hand: "2026-11-02", widgets: ["2026-11-14"], made: "2026-11-15", name: "Board 16/11" })).toEqual({ day: "2026-11-02", from: "hand" });
  });
  it("then the Slates' and Bets' day", () => {
    expect(pickDay({ ...base, widgets: ["2026-11-14"], made: "2026-11-15", name: "Board 16/11" })).toEqual({ day: "2026-11-14", from: "widget" });
  });
  it("then the day it was made", () => {
    expect(pickDay({ ...base, made: "2026-11-15", name: "Board 16/11" })).toEqual({ day: "2026-11-15", from: "made" });
  });
  it("then the day in its name (no year: the closest to today)", () => {
    expect(pickDay({ ...base, name: "Board 16/11" })).toEqual({ day: "2026-11-16", from: "name" });
  });
  it("else the day it was saved", () => {
    expect(pickDay(base)).toEqual({ day: "2026-12-11", from: "saved" });
  });
  it("a page made past midnight with a Slate of the day before is the Slate's day", () => {
    expect(pickDay({ ...base, made: "2026-11-15", widgets: ["2026-11-14"] })).toEqual({ day: "2026-11-14", from: "widget" });
  });
  it("a hand day or made day that is not a real day is passed over", () => {
    expect(pickDay({ ...base, hand: "2026-02-30", made: "soon" })).toEqual({ day: "2026-12-11", from: "saved" });
  });
});

describe("mostDays (GT-43)", () => {
  it("the day most widgets have", () => {
    expect(mostDays(["2026-11-14", "2026-11-15", "2026-11-15"])).toBe("2026-11-15");
  });
  it("a tie goes to the earliest", () => {
    expect(mostDays(["2026-11-15", "2026-11-14"])).toBe("2026-11-14");
    expect(mostDays(["2026-11-15", "2026-11-15", "2026-11-13", "2026-11-13"])).toBe("2026-11-13");
  });
  it("none: null", () => {
    expect(mostDays([])).toBeNull();
  });
});

describe("widgetDays (GT-43)", () => {
  it("reads the NBA, sport and Bets widgets' date, skips the rest and empty dates", () => {
    const shapes = [
      { type: "calendarkit-slate", props: { date: "2026-11-14" } },
      { type: "sport-slate", props: { date: "2026-11-14" } },
      { type: "bets-day", props: { date: "2026-11-13" } },
      { type: "calendarkit-slate", props: { date: "" } },
      { type: "text", props: { date: "2026-01-01" } },
    ];
    expect(widgetDays(shapes)).toEqual(["2026-11-14", "2026-11-14", "2026-11-13"]);
  });
});

describe("findPageForDay (GT-43)", () => {
  const d = parseDay("2026-11-14")!;
  it("finds a page by its day when its name has none", () => {
    const pages = [
      { id: "a", name: "Page 4", day: "2026-11-13" },
      { id: "b", name: "Page 5", day: "2026-11-14" },
    ];
    expect(findPageForDay(pages, d)?.id).toBe("b");
  });
  it("GT-117: among pages of that day, the first in the list (its \"page 1 of 2\"), whatever the names say", () => {
    const pages = [
      { id: "a", name: "Page 4", day: "2026-11-14" },
      { id: "b", name: "14/11 NBA", day: "2026-11-14" },
    ];
    expect(findPageForDay(pages, d)?.id).toBe("a");
  });
  it("no page has that day: by name, as before", () => {
    expect(findPageForDay([{ id: "a", name: "14/11", day: null }], d)?.id).toBe("a");
    expect(findPageForDay([{ id: "a", name: "Page 1", day: "2026-11-13" }], d)).toBeNull();
  });
});

describe("a day's second page (GT-117)", () => {
  const p = (id: string, day: string, from: DayedPage["from"]): DayedPage => ({ id, day, from });
  const pages = [p("a", "2026-12-22", "widget"), p("b", "2026-12-23", "widget"), p("c", "2026-12-23", "hand"), p("d", "2026-12-24", "made")];

  it("made for a day, it keeps that day after Slates of other days are put on it", () => {
    const slates = ["2026-12-25", "2026-12-26", "2026-12-26"].map((date) => ({ type: "calendarkit-slate", props: { date } }));
    expect(pickDay({ ...base, hand: "2026-12-23", made: "2026-12-23", widgets: widgetDays(slates) })).toEqual({ day: "2026-12-23", from: "hand" });
  });
  it("the first page's day still follows its Slates: more of another day than of its own move it", () => {
    expect(pickDay({ ...base, made: "2026-12-23", widgets: ["2026-12-23", "2026-12-24"] }).day).toBe("2026-12-23");
    expect(pickDay({ ...base, made: "2026-12-23", widgets: ["2026-12-23", "2026-12-24", "2026-12-24"] }).day).toBe("2026-12-24");
  });
  it("which page of its day a page is, in the list's order", () => {
    expect(placeInDay(pages, "b")).toEqual({ n: 1, of: 2 });
    expect(placeInDay(pages, "c")).toEqual({ n: 2, of: 2 });
    expect(placeInDay(pages, "a")).toEqual({ n: 1, of: 1 });
  });
  it("a page has a day of its own by hand, by its widgets or by its name; by when it was made only beside such a page", () => {
    expect(realDayOf(pages, "a")).toBe("2026-12-22");
    expect(realDayOf(pages, "c")).toBe("2026-12-23");
    expect(realDayOf(pages, "d")).toBeNull();
    expect(realDayOf([...pages, p("e", "2026-12-23", "made")], "e")).toBe("2026-12-23");
    expect(realDayOf([p("n", "2026-12-23", "name")], "n")).toBe("2026-12-23");
    expect(realDayOf([p("s", "2026-12-23", "saved")], "s")).toBeNull();
  });
  it("the list writes a day over the first of its pages", () => {
    expect(dayHeads(pages).map((x) => x.id)).toEqual(["a", "b", "d"]);
  });
  it("the button's words", () => {
    expect(shortDayNoYear("2026-12-23")).toBe("Wed 23 Dec");
  });
});

describe("day words (GT-43)", () => {
  it("shortDay", () => {
    expect(shortDay("2026-11-14")).toBe("Sat 14 Nov 2026");
  });
  it("localDay", () => {
    expect(localDay(new Date(2026, 10, 14, 23, 59))).toBe("2026-11-14");
  });
});

describe("the NBA Cup table's day (GT-56)", () => {
  const cup = (day: unknown) => ({ type: "image", props: {}, meta: { day } });
  const slate = (date: string) => ({ type: "calendarkit-slate", props: { date } });
  const day = (shapes: Parameters<typeof widgetDays>[0]) => pickDay({ ...base, made: "2026-12-10", widgets: widgetDays(shapes) });

  it("a page with only a Cup table gets the table's day", () => {
    expect(day([cup("2026-11-25")])).toEqual({ day: "2026-11-25", from: "widget" });
  });
  it("a Slate wins over a Cup table", () => {
    expect(day([cup("2026-11-25"), slate("2026-11-27")])).toEqual({ day: "2026-11-27", from: "widget" });
  });
  it("a picture with no day, or a day that isn't one, counts for nothing", () => {
    expect(day([{ type: "image", props: {} }, cup("Nov 25")])).toEqual({ day: "2026-12-10", from: "made" });
  });
  it("a day on another kind of shape counts for nothing", () => {
    expect(day([{ type: "geo", props: {}, meta: { day: "2026-11-25" } }])).toEqual({ day: "2026-12-10", from: "made" });
  });
});

describe("a new page's start day (GT-56)", () => {
  it("made right after a page with a day by widget or by hand: that day", () => {
    expect(startDay({ day: "2026-11-25", from: "widget" }, "2026-12-14")).toBe("2026-11-25");
    expect(startDay({ day: "2026-11-20", from: "hand" }, "2026-12-14")).toBe("2026-11-20");
  });
  it("a new empty page after a dated page shows that page's day", () => {
    const made = startDay({ day: "2026-11-25", from: "widget" }, "2026-12-14");
    expect(pickDay({ ...base, made, widgets: [] })).toEqual({ day: "2026-11-25", from: "made" });
  });
  it("after a page whose day is only a guess, or no page: today", () => {
    for (const from of ["made", "name", "saved"] as const) expect(startDay({ day: "2026-11-25", from }, "2026-12-14")).toBe("2026-12-14");
    expect(startDay(null, "2026-12-14")).toBe("2026-12-14");
  });
});
