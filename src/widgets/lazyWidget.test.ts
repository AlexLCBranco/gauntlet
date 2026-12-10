import { describe, expect, it } from "vitest";

import { isOldCode, retryableLazy } from "./lazyWidget";

// GT-36: a Bets widget's code that failed to load (a deploy since the tab was opened) drew the same crash on every
// "Try again". These are the two pure parts of the fix; e2e/betscrash.e2e.ts shows it on the page.

describe("isOldCode: the errors of a page whose code files are gone", () => {
  it("knows the browsers' words for a code file that did not load", () => {
    expect(isOldCode(new TypeError("Failed to fetch dynamically imported module: https://x/assets/BetsWidget-DHW8b5pd.js"))).toBe(true); // Chrome, Edge
    expect(isOldCode(new TypeError("Importing a module script failed."))).toBe(true); // Safari
    expect(isOldCode(new TypeError("error loading dynamically imported module"))).toBe(true); // Firefox
    expect(isOldCode(new Error("Unable to preload CSS for /assets/BetsWidget-CA6lNwqj.css"))).toBe(true); // Vite
  });
  it("is false for any other failure (a bug, a broken answer)", () => {
    expect(isOldCode(new TypeError("Cannot read properties of undefined (reading 'tone')"))).toBe(false);
    expect(isOldCode(new Error("Test failure in the bets widget"))).toBe(false);
    expect(isOldCode(undefined)).toBe(false);
  });
});

describe("retryableLazy: Try again loads the code again only when it failed", () => {
  const fake = () => null;
  it("keeps the same component while the code loads fine", async () => {
    let loads = 0;
    const l = retryableLazy(async () => {
      loads++;
      return { default: fake };
    });
    const first = l.get();
    l.retry();
    expect(l.get()).toBe(first);
    expect(loads).toBe(0); // nothing is loaded until React draws it
  });
  it("after a failed load, retry() gives a new component that loads again", async () => {
    let fail = true;
    let loads = 0;
    const l = retryableLazy(async () => {
      loads++;
      if (fail) throw new TypeError("Failed to fetch dynamically imported module");
      return { default: fake };
    });
    const first = l.get();
    // what React does when it draws the component: call its loader
    const load = (c: unknown) => (c as { _payload: { _result: () => Promise<unknown> } })._payload._result();
    await expect(load(first)).rejects.toThrow();
    fail = false;
    l.retry();
    const second = l.get();
    expect(second).not.toBe(first);
    await expect(load(second)).resolves.toEqual({ default: fake });
    expect(loads).toBe(2);
  });
});
