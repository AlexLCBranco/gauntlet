import { describe, expect, it } from "vitest";

import { dayCardsAddress, dayMonthOf, dayResult, dayTitleOf, keepDay, KEPT_DAYS, keptDay, signedMoney, usableDay, type DayCards } from "./betsDay";

const answer = (date = "2026-12-07", over: Record<string, unknown> = {}): DayCards => ({ api: 1, date, cards: [{ key: "a" }], labelTones: {}, stamp: "s1", ...over }) as DayCards;

/** localStorage, in memory. */
function storage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  } as Storage;
}

describe("usableDay (GT-27)", () => {
  it("takes bettracker's answer for the day asked, of the kit's api", () => {
    expect(usableDay(answer(), "2026-12-07", 1)).toEqual(answer());
    expect(usableDay(answer("2026-12-07", { cards: [] }), "2026-12-07", 1)?.cards).toEqual([]);
  });
  it("refuses another day, another api, or something that is not an answer", () => {
    expect(usableDay(answer(), "2026-12-08", 1)).toBeNull();
    expect(usableDay(answer(), "2026-12-07", 2)).toBeNull();
    for (const bad of [null, "x", [], {}, { ...answer(), cards: "none" }, { ...answer(), stamp: 3 }, { error: "Not logged in" }]) expect(usableDay(bad, "2026-12-07", 1)).toBeNull();
  });
  it("an answer with no label colours has none", () => {
    expect(usableDay({ ...answer(), labelTones: undefined }, "2026-12-07", 1)?.labelTones).toEqual({});
  });
});

describe("the days kept in this browser (GT-27)", () => {
  it("keeps a day's last answer and gives it back", () => {
    const s = storage();
    expect(keptDay("2026-12-07", s)).toBeNull();
    keepDay(answer(), 1, s);
    keepDay(answer("2026-12-07", { stamp: "s2" }), 2, s);
    expect(keptDay("2026-12-07", s)).toEqual(answer("2026-12-07", { stamp: "s2" }));
    expect(keptDay("2026-12-06", s)).toBeNull();
  });
  it("something unreadable kept is no answer", () => {
    const s = storage();
    s.setItem("gauntlet:bets-day:2026-12-07", "{not json");
    expect(keptDay("2026-12-07", s)).toBeNull();
  });
  it(`keeps ${KEPT_DAYS} days: past that, the ones kept longest ago go`, () => {
    const s = storage();
    const day = (i: number) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    for (let i = 0; i < KEPT_DAYS + 3; i++) keepDay(answer(day(i)), 1000 + i, s);
    expect(s.length).toBe(KEPT_DAYS);
    expect(keptDay(day(0), s)).toBeNull();
    expect(keptDay(day(2), s)).toBeNull();
    expect(keptDay(day(3), s)).not.toBeNull();
    // a day kept again counts as new
    keepDay(answer(day(3)), 5000, s);
    keepDay(answer("2027-06-01"), 5001, s);
    expect(keptDay(day(3), s)).not.toBeNull();
    expect(keptDay(day(4), s)).toBeNull();
    s.setItem("other", "x");
    expect(s.getItem("other")).toBe("x");
  });
});

describe("how a day is written (GT-27)", () => {
  it("day/month in the messages, with the year in the title", () => {
    expect(dayMonthOf("2026-12-07")).toBe("07/12");
    expect(dayTitleOf("2026-12-07")).toBe("07/12/2026");
    expect(dayMonthOf("soon")).toBe("soon");
  });
});

describe("GT-37: the widget asks for every bet of the day, whatever money it was made with", () => {
  // bettracker's own kit (src/betkit/kit.tsx): money "real" leaves the money out, and bettracker then answers real only
  const kitUrl = (date: string, unitsView = false, money: string = "real") =>
    `/bets/api/cards?date=${encodeURIComponent(date)}${unitsView ? "&units=1" : ""}${money === "real" ? "" : `&money=${money}`}`;
  it("asks the kit for money=both", () => {
    expect(dayCardsAddress(kitUrl, "2026-12-09")).toBe("/bets/api/cards?date=2026-12-09&money=both");
  });
  it("adds money=both when an older kit leaves the money out", () => {
    expect(dayCardsAddress((d) => `/bets/api/cards?date=${d}`, "2026-12-09")).toBe("/bets/api/cards?date=2026-12-09&money=both");
    expect(dayCardsAddress(() => "/bets/api/cards?date=2026-12-09&money=real", "2026-12-09")).toBe("/bets/api/cards?date=2026-12-09&money=both");
  });
});

describe("dayResult (GT-53)", () => {
  const card = (money: string, settled: boolean, net: number) => ({ key: Math.random().toString(), money, settled, net });
  it("a day with one win and three losses: the right total; pending bets left out and counted", () => {
    const r = dayResult([card("real", true, 90), card("real", true, -10), card("real", true, -20), card("real", true, -30.5), card("real", false, 0), card("real", false, 0)]);
    expect(r).toEqual({ totals: [{ money: "real", net: 29.5 }], pending: 2 });
  });
  it("each kind of money has its own total, never added together, in the order real, bonus, hypothetical", () => {
    const r = dayResult([card("hypothetical", true, -13), card("bonus", true, 12), card("real", true, 11), card("real", true, 0.1), card("real", true, 0.2)]);
    expect(r).toEqual({ totals: [{ money: "real", net: 11.3 }, { money: "bonus", net: 12 }, { money: "hypothetical", net: -13 }], pending: 0 });
  });
  it("only pending bets: no total, the pending count", () => {
    expect(dayResult([card("real", false, 0)])).toEqual({ totals: [], pending: 1 });
  });
  it("cards from a bettracker before BT-99 (no settled): nothing to show", () => {
    expect(dayResult([{ key: "a", money: "real" }])).toBeNull();
    expect(dayResult([])).toBeNull();
  });
  it("money as the cards write it, with + or −", () => {
    expect(signedMoney(1234.5, "real")).toBe("+R$ 1.234,50");
    expect(signedMoney(-30, "bonus")).toBe("−B$ 30,00");
    expect(signedMoney(0, "hypothetical")).toBe("H$ 0,00");
  });
});
