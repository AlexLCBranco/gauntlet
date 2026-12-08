import { describe, expect, it } from "vitest";

import { dayInName, findDayPage, isoDay, nameMatch, parseDay, showDay } from "./dayLink";

const day = { year: 2026, month: 11, day: 24 };
const early = { year: 2026, month: 11, day: 5 };

describe("parseDay (GT-23)", () => {
  it("reads a real day", () => {
    expect(parseDay("2026-11-24")).toEqual(day);
    expect(parseDay("2028-02-29")).toEqual({ year: 2028, month: 2, day: 29 });
  });
  it("is null for what is not a real day", () => {
    for (const t of ["", "banana", "24/11/2026", "2026-13-01", "2026-02-30", "2026-11-00", "2026-11-24x", "2026-1-5"]) {
      expect(parseDay(t), t).toBeNull();
    }
  });
  it("is shown day first", () => {
    expect(showDay(day)).toBe("24/11/2026");
    expect(showDay(early)).toBe("05/11/2026");
  });
});

describe("nameMatch (GT-23)", () => {
  it("each accepted way of writing the day", () => {
    expect(nameMatch("24/11/2026", day)).toBe(2);
    expect(nameMatch("24/11/26", day)).toBe(2);
    expect(nameMatch("2026-11-24", day)).toBe(2);
    expect(nameMatch("24/11", day)).toBe(1);
  });
  it("with other text around it", () => {
    expect(nameMatch("24/11 NBA", day)).toBe(1);
    expect(nameMatch("NBA 24/11/2026 late games", day)).toBe(2);
    expect(nameMatch("Slate (2026-11-24)", day)).toBe(2);
  });
  it("leading zeros are optional", () => {
    expect(nameMatch("5/11", early)).toBe(1);
    expect(nameMatch("05/11", early)).toBe(1);
    expect(nameMatch("5/11/2026", early)).toBe(2);
    expect(nameMatch("2026-11-5", early)).toBe(2);
    expect(nameMatch("3/1/26", { year: 2026, month: 1, day: 3 })).toBe(2);
  });
  it("day first, then month, always", () => {
    expect(nameMatch("11/24", day)).toBe(0);
    expect(nameMatch("11/5", early)).toBe(0);
  });
  it("another year, another day or no day is no match", () => {
    expect(nameMatch("24/11/2025", day)).toBe(0);
    expect(nameMatch("24/11/25", day)).toBe(0);
    expect(nameMatch("2025-11-24", day)).toBe(0);
    expect(nameMatch("23/11", day)).toBe(0);
    expect(nameMatch("Page 1", day)).toBe(0);
    expect(nameMatch("", day)).toBe(0);
  });
  it("digits that are part of something longer don't count", () => {
    expect(nameMatch("124/11", day)).toBe(0);
    expect(nameMatch("24/112", day)).toBe(0);
    expect(nameMatch("24/11/202", day)).toBe(0);
    expect(nameMatch("1/24/11", day)).toBe(0);
  });
  it("a name with two days matches either", () => {
    expect(nameMatch("23/11 and 24/11", day)).toBe(1);
    expect(nameMatch("24/11/2025, 24/11/2026", day)).toBe(2);
  });
});

describe("findDayPage (GT-23)", () => {
  const pages = (...names: string[]) => names.map((name, i) => ({ id: i, name }));
  it("finds the page named with the day", () => {
    expect(findDayPage(pages("Page 1", "24/11/2026", "25/11/2026"), day)?.id).toBe(1);
  });
  it("is null when no page has it", () => {
    expect(findDayPage(pages("Page 1", "25/11"), day)).toBeNull();
    expect(findDayPage([], day)).toBeNull();
  });
  it("a name with no year matches that day of any year", () => {
    expect(findDayPage(pages("24/11 NBA"), day)?.id).toBe(0);
    expect(findDayPage(pages("24/11 NBA"), { ...day, year: 2031 })?.id).toBe(0);
  });
  it("the right year wins over no year, wherever it is in the list", () => {
    expect(findDayPage(pages("24/11/2026", "24/11"), day)?.id).toBe(0);
    expect(findDayPage(pages("24/11", "24/11/26"), day)?.id).toBe(1);
  });
  it("among equals, the one furthest down the list", () => {
    expect(findDayPage(pages("24/11", "x", "24/11 NBA"), day)?.id).toBe(2);
    expect(findDayPage(pages("24/11/2026", "2026-11-24", "24/11"), day)?.id).toBe(1);
  });
});

describe("dayInName (GT-27)", () => {
  const today = "2026-12-08";
  const iso = (name: string, now = today) => {
    const d = dayInName(name, now);
    return d ? isoDay(d) : null;
  };
  it("reads the day a page name says, in every way the owner writes it, with other words around", () => {
    expect(iso("24/11/2026")).toBe("2026-11-24");
    expect(iso("24/11/26 NBA")).toBe("2026-11-24");
    expect(iso("Board 2026-11-24 night")).toBe("2026-11-24");
    expect(iso("5/1/2027")).toBe("2027-01-05");
  });
  it("with no year, it is that day nearest to today", () => {
    expect(iso("24/11")).toBe("2026-11-24");
    expect(iso("2/1 NBA")).toBe("2027-01-02");
    expect(iso("28/12", "2027-01-03")).toBe("2026-12-28");
    expect(iso("29/2", "2027-06-01")).toBe("2028-02-29");
  });
  it("a day with its year wins over one without; the first of each counts", () => {
    expect(iso("23/11 and 24/11/2026")).toBe("2026-11-24");
    expect(iso("23/11, 24/11")).toBe("2026-11-23");
  });
  it("is null when the name has no real day", () => {
    for (const name of ["Page 1", "", "31/2/2026", "40/13", "1/24/11", "2026-13-01", "v1.2"]) expect(iso(name)).toBeNull();
  });
});
