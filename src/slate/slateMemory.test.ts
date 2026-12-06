import { beforeEach, describe, expect, it } from "vitest";

import { lastSlateKind, rememberSlateKind, rememberSlateSize, slateSizeOf } from "./slateMemory";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  };
});

describe("what the Slate button remembers", () => {
  it("the kind placed last; NBA until one was, and for junk", () => {
    expect(lastSlateKind()).toBe("nba");
    rememberSlateKind("football");
    expect(lastSlateKind()).toBe("football");
    store.set("gauntlet:slate-kind", "hockey");
    expect(lastSlateKind()).toBe("nba");
  });
  it("each kind's own size", () => {
    expect(slateSizeOf("football")).toBeUndefined();
    rememberSlateSize("football", 0.2);
    rememberSlateSize("nba", 0.6);
    expect(slateSizeOf("football")).toBe(0.2);
    expect(slateSizeOf("nba")).toBe(0.6);
    expect(slateSizeOf("nba+football")).toBeUndefined();
  });
  it("never a size that can't be used, nor an unknown kind's", () => {
    for (const bad of [0, -1, 0.001, 99, NaN, Infinity]) rememberSlateSize("football", bad);
    expect(slateSizeOf("football")).toBeUndefined();
    rememberSlateSize("hockey", 0.5);
    expect(slateSizeOf("hockey")).toBeUndefined();
    store.set("gauntlet:slate-size", '{"nba":"big","football":0.3}');
    expect(slateSizeOf("nba")).toBeUndefined();
    expect(slateSizeOf("football")).toBe(0.3);
    store.set("gauntlet:slate-size", "not json");
    expect(slateSizeOf("football")).toBeUndefined();
  });
});
