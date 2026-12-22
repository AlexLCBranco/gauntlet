import { describe, expect, it } from "vitest";

import { withNote } from "./gameNotes";
import { outcome } from "./noteSave";

describe("GT-90: saving a note", () => {
  const note = { text: "a", stamp: "s" };
  it("what bettracker's answer means", () => {
    expect(outcome(200, { note })).toEqual({ is: "saved", note });
    expect(outcome(409, { error: "changed", note })).toEqual({ is: "stale", note });
    expect(outcome(401, { error: "Not logged in" })).toEqual({ is: "login" });
    expect([outcome(400, { error: "too long" }), outcome(404, { error: "Bet not found" })]).toEqual([{ is: "refused" }, { is: "refused" }]);
    // down, or another site's page: it is tried again
    for (const [s, b] of [[500, { error: "x" }], [502, null], [404, null], [200, null], [200, {}], [409, {}]] as const) expect(outcome(s, b), `${s}`).toBeNull();
  });
  it("a saved note is in the day's cards at once: on the card, or on the piece, and nowhere else", () => {
    const n = (id: string, kind = "bet") => ({ of: { kind, id }, pre: { text: id, stamp: id }, post: { text: "", stamp: "0" } });
    const cards = [{ key: "bet:1", notes: n("1"), lines: [] }, { key: "rollover:r", lines: [{ text: "x", notes: n("2") }, { text: "y", notes: n("3") }] }, { key: "dutch:1", notes: n("1", "dutch"), lines: [{ text: "z" }] }];
    const one = withNote(cards, { kind: "bet", id: "1" }, "post", note) as any[];
    expect(one[0].notes).toEqual({ ...n("1"), post: note });
    expect(one.slice(1)).toEqual(cards.slice(1));
    const two = withNote(cards, { kind: "bet", id: "3" }, "pre", note) as any[];
    expect(two[1].lines).toEqual([cards[1]!.lines[0], { text: "y", notes: { ...n("3"), pre: note } }]);
    expect([two[0], two[2]]).toEqual([cards[0], cards[2]]);
  });
});
