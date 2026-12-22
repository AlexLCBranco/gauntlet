import { describe, expect, it } from "vitest";

import { typed, typedAt, typingOver, type TypedLine } from "./lines";

const L = (id: string, text: string, why = ""): TypedLine => ({ id, text, why, at: 5 });

describe("GT-88: typed lines", () => {
  it("the time, with the day when it is not the board's day; a night runs until 5:00", () => {
    const at = Date.parse("2026-12-21T18:09:00Z"); // 15:09 in São Paulo
    expect(typedAt(at, "2026-12-21")).toBe("15:09");
    expect(typedAt(at, "2026-12-22")).toBe("21 Dec 15:09");
    expect(typedAt(Date.parse("2026-12-22T03:30:00Z"), "2026-12-21")).toBe("00:30");
  });
  it("a line starts with its first letter and keeps its first time when it changes", () => {
    const one = typed([], "a", "text", "C", 10);
    expect(one).toEqual([{ id: "a", text: "C", why: "", at: 10 }]);
    expect(typed(one, "a", "text", "Cavs ML", 99)).toEqual([{ id: "a", text: "Cavs ML", why: "", at: 10 }]);
    expect(typed(one, "a", "why", "no Brunson\nno 2s", 99)[0]).toEqual({ id: "a", text: "C", why: "no Brunson\nno 2s", at: 10 });
    expect(typed([], "a", "text", "  ", 10)).toEqual([]);
  });
  it("several pasted lines are one line of text", () => {
    expect(typed([], "a", "text", "Cavs ML \n 1.80", 1)[0]!.text).toBe("Cavs ML 1.80");
  });
  it("the end: an emptied line gets its words back, a new one with none is not kept, an emptied why is gone", () => {
    expect(typingOver([L("a", ""), L("b", "x")], "a", "text", "Cavs ML")).toEqual([L("a", "Cavs ML"), L("b", "x")]);
    expect(typingOver([L("a", " "), L("b", "x")], "a", "text", "")).toEqual([L("b", "x")]);
    expect(typingOver([L("a", "x", " ")], "a", "why", "old")).toEqual([L("a", "x")]);
    expect(typingOver([L("a", " x ")], "a", "text", "")).toEqual([L("a", "x")]);
  });
});
