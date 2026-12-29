import { describe, expect, it } from "vitest";

/** GT-150: "Saved boards" is called "Library" now: the old name is in no text the app shows (comments may say it). */
describe("GT-150 the Library's name", () => {
  it("no text of the app says Saved boards", () => {
    const code = import.meta.glob(["/src/**/*.{ts,tsx}", "/library/*.html", "/backup/*.html", "/index.html", "!/src/**/*.test.ts"], { query: "?raw", import: "default", eager: true }) as Record<string, string>;
    expect(Object.keys(code).length).toBeGreaterThan(100);
    const shown = (text: string) => text.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, "").replace(/(^|\s)\/\/.*$/gm, "");
    expect(Object.keys(code).filter((f) => /Saved\s+boards/.test(shown(code[f]!)))).toEqual([]);
  });
});
