import { describe, expect, it } from "vitest";

import { countdownOf, countdownTip, startTime, type Starter } from "./countdown";

const at = (iso: string) => Date.parse(iso);
const s = (label: string, iso: string, o: Partial<Starter> = {}): Starter => ({ start: at(iso), toCome: true, counts: true, name: (first) => `${first ? "First" : "Next"} match · ${label}`, ...o });

describe("countdownOf (GT-16)", () => {
  const day = [s("B", "2026-11-21T19:30:00Z"), s("A", "2026-11-21T15:00:00Z"), s("C", "2026-11-21T23:00:00Z")];

  it("before the day's first game: counts to it, whatever the order given", () => {
    const c = countdownOf(day, at("2026-11-21T12:00:00Z"))!;
    expect(c).toMatchObject({ first: true, name: "First match · A" });
    expect(c.url).toBe("https://halftime-timer.vercel.app/?end=2026-11-21T15%3A00%3A00Z&name=First%20match%20%C2%B7%20A");
  });

  it("once the first has started: the next one that hasn't, named \"Next\"", () => {
    expect(countdownOf(day, at("2026-11-21T15:00:00Z"))).toMatchObject({ first: false, name: "Next match · B" });
    expect(countdownOf(day, at("2026-11-21T20:00:00Z"))).toMatchObject({ first: false, name: "Next match · C" });
  });

  it("none left to start: nothing", () => {
    expect(countdownOf(day, at("2026-11-21T23:00:00Z"))).toBeUndefined();
    expect(countdownOf([], at("2026-11-21T12:00:00Z"))).toBeUndefined();
  });

  it("a game that is on or over is skipped even when its time says later; it still was the day's first", () => {
    const list = [s("A", "2026-11-21T15:00:00Z", { toCome: false }), s("B", "2026-11-21T19:30:00Z")];
    expect(countdownOf(list, at("2026-11-21T12:00:00Z"))).toMatchObject({ first: false, name: "Next match · B" });
  });

  it("a game called off or without a time is never counted to, and never the day's first", () => {
    const list = [s("off", "2026-11-21T13:00:00Z", { toCome: false, counts: false }), s("B", "2026-11-21T19:30:00Z")];
    expect(countdownOf(list, at("2026-11-21T12:00:00Z"))).toMatchObject({ first: true, name: "First match · B" });
  });

  it("two sports together: the earliest of either", () => {
    const nba = (label: string, iso: string): Starter => ({ start: at(iso), toCome: true, counts: true, name: (first) => `${first ? "First" : "Next"} game · ${label}` });
    const list = [nba("BOS @ DET 21:00", "2026-11-22T00:00:00Z"), s("Arsenal–Chelsea 16:30", "2026-11-21T19:30:00Z")];
    expect(countdownOf(list, at("2026-11-21T12:00:00Z"))!.name).toBe("First match · Arsenal–Chelsea 16:30");
    expect(countdownOf(list, at("2026-11-21T20:00:00Z"))!.name).toBe("Next game · BOS @ DET 21:00");
  });
});

describe("the button's words", () => {
  it("says which game the timer counts to", () => {
    expect(countdownTip({ first: true, name: "First match · Arsenal–Chelsea 16:30", url: "" }, "match")).toBe("Open a timer that counts down to the first match: Arsenal–Chelsea 16:30");
    expect(countdownTip({ first: false, name: "Next game · BOS @ DET 21:00", url: "" }, "game")).toBe("The first game has started. Open a timer that counts down to the next game: BOS @ DET 21:00");
  });
  it("shows a start in the Slate's time zone, 24 hours", () => {
    expect(startTime(at("2026-11-21T19:30:00Z"), "America/Sao_Paulo")).toBe("16:30");
  });
});
