import { afterEach, describe, expect, it, vi } from "vitest";

import { withNote } from "./gameNotes";
import { noteKey, noteTyped, open, openNote, outcome, typeNote } from "./noteSave";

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

describe("GT-90: typing again while the last save is still on its way", () => {
  afterEach(() => vi.unstubAllGlobals());
  /** bettracker, answering a save only when told to: one note, refused when it was typed over another one than it has. */
  function tracker(text: string) {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", { get length() { return kept.size; }, key: (i: number) => [...kept.keys()][i] ?? null, getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
    const t = { text, sent: 0, land: [] as (() => void)[] };
    vi.stubGlobal("fetch", (_url: string, init: { body: string }) => {
      const p = JSON.parse(init.body) as { text: string; stamp: string };
      t.sent++;
      return new Promise((done) =>
        t.land.push(() => {
          const ok = p.stamp === `stamp of ${t.text}`;
          if (ok) t.text = p.text;
          done({ status: ok ? 200 : 409, json: async () => ({ note: note(t.text) }) });
        }),
      );
    });
    return t;
  }
  const note = (text: string) => ({ text, stamp: `stamp of ${text}` });
  const DAY = "2026-12-21";

  it.each([
    ["more words", "why two three"],
    ["back to what it said at first", "why"],
  ])("the save lands after the note is opened and before the first key: %s", async (_what, last) => {
    const of = { kind: "bet", id: last };
    const key = noteKey(of, "pre");
    const t = tracker("why");
    openNote(key, note("why"));
    typeNote(of, "pre", DAY, "why two");
    noteTyped(of, "pre");
    expect(open.has(key)).toBe(false);
    openNote(key, note("why")); // the day on screen has the old note still
    t.land.shift()!();
    await vi.waitFor(() => expect(localStorage.length).toBe(0));
    typeNote(of, "pre", DAY, last);
    noteTyped(of, "pre");
    expect(t.sent).toBe(2);
    t.land.shift()!();
    await vi.waitFor(() => expect(localStorage.length).toBe(0));
    expect(t.text).toBe(last);
  });

  it("a note changed in bettracker while it is open here is still never written over", async () => {
    const of = { kind: "bet", id: "9" };
    const key = noteKey(of, "pre");
    const t = tracker("why");
    openNote(key, note("why"));
    t.text = "written there";
    typeNote(of, "pre", DAY, "why two");
    noteTyped(of, "pre");
    t.land.shift()!();
    await vi.waitFor(() => expect(localStorage.getItem(`gauntlet:bet-note:${key}`)).toContain('"state":"changed"'));
    expect(t.text).toBe("written there");
  });
});
