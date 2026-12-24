import { beforeEach, describe, expect, it } from "vitest";

import { lastSlateKind, rememberSlateKind } from "./slateMemory";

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
});
