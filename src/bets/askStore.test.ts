import { afterEach, describe, expect, it, vi } from "vitest";

import { askStore } from "./askStore";

afterEach(() => vi.unstubAllGlobals());

describe("askStore", () => {
  it("GT-90: a note saved while an older answer is still being read stays: the old text does not come back", async () => {
    type A = { stamp: string; text: string };
    vi.stubGlobal("document", { visibilityState: "visible" });
    let read!: (v: unknown) => void;
    const json = vi.fn(() => new Promise((r) => (read = r)));
    vi.stubGlobal("fetch", async () => ({ status: 200, ok: true, json }));
    const s = askStore<A, object>({ valid: () => true, address: () => "/x", usable: (v) => v as A, kept: () => ({ stamp: "0", text: "old" }), keep: () => {}, readerNow: () => null });
    s.showKept({}, "day");
    s.refresh({}, "day");
    // the answer has begun to arrive, and the save lands before it is read to its end
    await vi.waitFor(() => expect(json).toHaveBeenCalled());
    s.patch("day", (a) => ({ ...a, text: "new" }));
    read({ stamp: "1", text: "old" });
    await vi.waitFor(() => expect(s.isAsking("day")).toBe(false));
    expect(s.now("day")!.text).toBe("new");
  });
});
