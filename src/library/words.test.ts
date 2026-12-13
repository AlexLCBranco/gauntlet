import { describe, expect, it } from "vitest";

import { boardHas, boardWords } from "./words";

const rich = (t: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] });

const copy = {
  content: {
    shapes: [
      { type: "text", props: { richText: rich("Lakers to cover") } },
      { type: "geo", props: { richText: rich("Under 220") } },
      { type: "frame", props: { name: "Late games" } },
      { type: "free-card", props: { card: { id: "c", title: "<b>Jokic</b> rebounds" } } },
      { type: "calendarkit-slate", props: { date: "2026-11-14" } },
    ],
  },
  boards: { b1: { name: "Daily", board: { lists: { l1: { title: "Picks" } }, cards: { c1: { title: "Celtics ML" } } } } },
  slate: {
    schedule: {
      leagueSchedule: {
        gameDates: [
          { games: [{ gameDateEst: "2026-11-14T00:00:00Z", homeTeam: { teamCity: "Denver", teamName: "Nuggets", teamTricode: "DEN" }, awayTeam: { teamCity: "Utah", teamName: "Jazz", teamTricode: "UTA" } }] },
          { games: [{ gameDateEst: "2026-11-15T00:00:00Z", homeTeam: { teamCity: "Miami", teamName: "Heat", teamTricode: "MIA" } }] },
        ],
      },
    },
  },
};

describe("GT-48 the words of a saved board", () => {
  const w = boardWords(copy);

  it("has its texts, labels and frame names", () => {
    expect(w).toContain("lakers to cover");
    expect(w).toContain("under 220");
    expect(w).toContain("late games");
  });

  it("has its cards and lists (on boards and free), without marks", () => {
    expect(w).toContain("picks");
    expect(w).toContain("celtics ml");
    expect(w).toContain("jokic rebounds");
    expect(w).not.toContain("<b>");
  });

  it("has the teams of its Slate's night only", () => {
    expect(w).toContain("denver nuggets den");
    expect(w).toContain("jazz");
    expect(w).not.toContain("heat");
  });

  it("finds a board by its day written three ways, its name and its words", () => {
    const b = { page: "Page 12", day: "2026-11-14", savedAt: "2026-11-15T03:00:00Z", words: w };
    for (const s of ["2026-11-14", "14/11", "Saturday 14 November", "page 12", "nuggets", "Celtics", "jazz 14/11"]) expect(boardHas(b, s), s).toBe(true);
    for (const s of ["15/11", "heat", "celtics heat"]) expect(boardHas(b, s), s).toBe(false);
    expect(boardHas(b, "  ")).toBe(true);
  });
});
