import { getSchema } from "@tiptap/core";
import { describe, expect, it } from "vitest";

import { isPart, sharedMark } from "./pickedPart";
import { cleanColor, textExtensions } from "./textColor";
import { cleanRatio, TextSize } from "./textSize";

const schema = getSchema(textExtensions);
/** Two lines: "one two" ("one" red and 1.5 times as large), "three". */
const doc = schema.nodeFromJSON({
  type: "doc",
  content: [
    { type: "paragraph", content: [{ type: "text", text: "one", marks: [{ type: "textColor", attrs: { color: "red" } }, { type: "textSize", attrs: { ratio: 1.5 } }] }, { type: "text", text: " two" }] },
    { type: "paragraph", content: [{ type: "text", text: "three" }] },
  ],
});
const color = (from: number, to: number) => sharedMark(doc, from, to, "textColor", (a) => cleanColor(a.color), "yellow");
const ratio = (from: number, to: number) => sharedMark(doc, from, to, "textSize", (a) => cleanRatio(a.ratio), 1);

describe("GT-129 the picked words", () => {
  it("a part is some of the words: not none, not all", () => {
    expect(isPart(doc, 1, 1)).toBe(false);
    expect(isPart(doc, 1, 4)).toBe(true);
    expect(isPart(doc, 1, 8)).toBe(true); // the whole first line
    expect(isPart(doc, 1, 15)).toBe(false);
    expect(isPart(doc, 0, doc.content.size)).toBe(false);
  });

  it("the picked words' colour and size, the box's where they have none", () => {
    expect([color(1, 4), ratio(1, 4)]).toEqual(["red", 1.5]);
    expect([color(4, 15), ratio(4, 15)]).toEqual(["yellow", 1]);
    expect([color(2, 12), ratio(2, 12)]).toEqual(["mixed", "mixed"]);
  });
});

describe("GT-129 word size", () => {
  const render = (r: unknown) => (TextSize.config.renderHTML as (p: unknown) => unknown).call({}, { mark: { attrs: { ratio: r } }, HTMLAttributes: {} });

  it("keeps a sensible number, drops anything else", () => {
    expect(cleanRatio(1.23456)).toBe(1.2346);
    expect(cleanRatio("1.5")).toBe(1.5);
    for (const bad of [0, -1, NaN, Infinity, 1000, "", "2em; color: red", null, undefined, {}]) expect(cleanRatio(bad)).toBeNull();
  });

  it("draws the words that many times the text's own size", () => {
    expect(render(1.5)).toEqual(["span", { "data-text-size": "1.5", style: "font-size: 1.5em; line-height: var(--tl-rich-text-heading-line-height, 1.35)" }, 0]);
    expect(render("x;y")).toEqual(["span", {}, 0]);
  });
});
