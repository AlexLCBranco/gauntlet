import { b64Vecs } from "@tldraw/tlschema";
import { describe, expect, it } from "vitest";

import { bounds, layout, plainText, thumbName, thumbOf } from "./thumb";

const rich = (t: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] });
const shape = (id: string, type: string, props: Record<string, unknown>, more: Record<string, unknown> = {}) => ({ id: `shape:${id}`, type, parentId: "page:p", x: 0, y: 0, rotation: 0, opacity: 1, index: "a1", props, ...more });

describe("GT-44 picture of a saved board", () => {
  it("is named after its copy, beside it", () => {
    expect(thumbName("abc_1.json")).toBe("abc_1.webp");
    expect(thumbOf("abc_1.webp")).toBe("abc_1.json");
    expect(thumbOf("abc_1.json")).toBeNull();
  });

  it("reads the words of a rich text", () => {
    expect(plainText({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "14/11" }, { type: "text", text: " NBA" }] }, { type: "paragraph", content: [{ type: "text", text: "two" }] }] })).toBe("14/11 NBA\ntwo");
  });

  it("paints each kind of thing, widgets as tiles", () => {
    const items = layout([
      shape("g", "geo", { geo: "rectangle", w: 100, h: 50, color: "red", fill: "solid", richText: rich("hi"), scale: 1 }, { x: 10, y: 20 }),
      shape("t", "text", { richText: rich("Lakers"), size: "m", color: "blue", w: 80, scale: 1 }, { x: 300, y: 300, index: "a2" }),
      shape("s", "calendarkit-slate", { date: "2026-11-14", w: 480, h: 140, scale: 0.5 }, { x: 500, y: 0, index: "a3" }),
      shape("i", "image", { w: 200, h: 100, assetId: "asset:1" }, { index: "a4" }),
      shape("a", "arrow", { start: { x: 0, y: 0 }, end: { x: 50, y: 50 }, color: "black", size: "m" }, { x: 5, y: 5, index: "a5" }),
      shape("d", "draw", { segments: [{ type: "free", path: b64Vecs.encodePoints([{ x: 0, y: 0, z: 0.5 }, { x: 10, y: 5, z: 0.5 }]) }], color: "green", size: "s", scale: 1, scaleX: 1, scaleY: 1 }, { x: 1000, y: 1000, index: "a6" }),
    ]);
    expect(items.map((i) => i.kind)).toEqual(["box", "text", "widget", "picture", "line", "line"]);
    expect(items[0]).toMatchObject({ at: { x: 10, y: 20 }, w: 100, h: 50, color: "#e03131", fill: true, text: "hi" });
    expect(items[2]).toMatchObject({ label: "Slate", w: 240, h: 70 });
    expect(items[3]).toMatchObject({ assetId: "asset:1" });
    expect(items[4]).toMatchObject({ pts: [{ x: 5, y: 5 }, { x: 55, y: 55 }] });
    const d = items[5] as unknown as { pts: { x: number; y: number }[] };
    expect(d.pts[0]).toEqual({ x: 1000, y: 1000 });
    expect(d.pts[1].x).toBeCloseTo(1010, 1);
  });

  it("places a child through its parent, and goes back to front", () => {
    const items = layout([
      shape("child", "geo", { geo: "rectangle", w: 10, h: 10 }, { parentId: "shape:frame", x: 5, y: 5, index: "a1" }),
      shape("frame", "frame", { w: 100, h: 100, name: "Frame" }, { x: 100, y: 200, index: "a2" }),
      shape("behind", "geo", { geo: "ellipse", w: 10, h: 10 }, { x: 0, y: 0, index: "a0" }),
    ]);
    expect(items.map((i) => (i.kind === "box" ? i.text || (i.round ? "ellipse" : "rect") : i.kind))).toEqual(["ellipse", "Frame", "rect"]);
    expect(items[2]).toMatchObject({ at: { x: 105, y: 205 } });
  });

  it("covers what is on the page; nothing on it: no area", () => {
    expect(bounds(layout([]))).toBeNull();
    expect(bounds(layout([shape("g", "geo", { geo: "rectangle", w: 100, h: 50 }, { x: 10, y: 20 })]))).toEqual({ minX: 10, minY: 20, maxX: 110, maxY: 70 });
  });
});
