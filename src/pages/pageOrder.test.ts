import { describe, expect, it } from "vitest";

import { pagesToLeave } from "../library/keep";
import { byArrival, namesAfterMove, nextCame } from "./pageOrder";

const p = (id: string, name: string, came?: number) => ({ id, name, came });
/** The list's names from top to bottom after the move. */
const shown = (before: ReturnType<typeof p>[], order: string[]) => {
  const after = order.map((id) => before.find((x) => x.id === id)!);
  const names = namesAfterMove(before, after);
  return after.map((x) => `${x.id}: ${names.get(x.id) ?? x.name}`);
};

describe("GT-107: page numbers follow the place", () => {
  it("page 2 dragged above page 1 is page 1", () => {
    expect(shown([p("a", "Page 1"), p("b", "Page 2")], ["b", "a"])).toEqual(["b: Page 1", "a: Page 2"]);
  });
  it("a name typed by hand goes with its page", () => {
    expect(shown([p("a", "Page 1"), p("h", "Halftime"), p("c", "Page 3")], ["c", "a", "h"])).toEqual(["c: Page 1", "a: Page 3", "h: Halftime"]);
  });
  it("only the numbers in use are used", () => {
    expect(shown([p("a", "Page 21"), p("b", "Page 22"), p("c", "Page 23")], ["a", "c", "b"])).toEqual(["a: Page 21", "c: Page 22", "b: Page 23"]);
  });
  it("nothing to rename: no change", () => {
    expect(namesAfterMove([p("a", "A"), p("b", "B")], [p("b", "B"), p("a", "A")]).size).toBe(0);
  });
});

describe("GT-107: which pages leave the whiteboard does not follow the list's order", () => {
  it("the page that came first leaves first, wherever it is in the list", () => {
    const list = [p("c", "C", 3), p("b", "B", 2), p("a", "A", 1)].map((x) => ({ ...x, pinned: false }));
    expect(pagesToLeave(byArrival(list), 2, "c", () => true).leave).toEqual(["a"]);
  });
  it("no page was ever moved: the list's order", () => {
    const list = [p("a", "A"), p("b", "B")];
    expect(byArrival(list)).toEqual(list);
    expect(nextCame(list)).toBeUndefined();
  });
  it("a page added later came last", () => {
    expect(nextCame([p("c", "C", 3), p("a", "A", 1)])).toBe(4);
  });
});
