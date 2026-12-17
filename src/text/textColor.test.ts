import { describe, expect, it } from "vitest";

import { cleanColor, cssColor, TextColor } from "./textColor";

// The mark as it is drawn (no page in unit tests: the whole text is drawn in e2e/textcolor.e2e.ts).
const render = (color: unknown) => (TextColor.config.renderHTML as (p: unknown) => unknown).call({}, { mark: { attrs: { color } }, HTMLAttributes: {} });

describe("GT-40 word colour", () => {
  it("keeps tldraw colour names and hex colours, drops anything else", () => {
    expect(cleanColor("red")).toBe("red");
    expect(cleanColor("#8A1C1C")).toBe("#8a1c1c");
    expect(cleanColor("tomato")).toBeNull();
    expect(cleanColor("#fff")).toBeNull();
    expect(cleanColor("red; background: url(x)")).toBeNull();
    expect(cleanColor(3)).toBeNull();
  });

  it("draws a name through the whiteboard's variable and a hex as itself", () => {
    expect(cssColor("red")).toBe("var(--gk-tc-red)");
    expect(cssColor("#123456")).toBe("#123456");
  });

  it("draws the marked words in their colour", () => {
    expect(render("red")).toEqual(["span", { "data-text-color": "red", style: "color: var(--gk-tc-red)" }, 0]);
    expect(render("#8A1C1C")).toEqual(["span", { "data-text-color": "#8a1c1c", style: "color: #8a1c1c" }, 0]);
  });

  it("ignores a bad colour in a saved text", () => {
    expect(render("x;y")).toEqual(["span", {}, 0]);
  });
});

describe("GT-52 colours of BoardKit's word bar", () => {
  it("the whiteboard's colours in tldraw's order, then the dark ones, as hexes, no repeats", async () => {
    const { boardBarColors } = await import("./boardBarColors");
    const got = boardBarColors({ black: "#F2F2F2", red: "#e03131", blue: "not a colour", green: "#000000" });
    // tldraw's order is black … green … red; "blue" is no colour and is left out
    expect(got.slice(0, 3)).toEqual(["#f2f2f2", "#000000", "#e03131"]);
    expect(got).toContain("#8a1c1c");
    expect(got.filter((c) => c === "#000000")).toHaveLength(1);
    expect(got.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true);
  });
});
