import { describe, expect, it } from "vitest";

import { marksFile, marksOf, marksProblem, withMarks } from "./marks";

const page = "page:p";
const shape = (id: string, type: string, parentId = page) => ({ id, typeName: "shape", type, parentId });
const binding = (id: string, fromId: string, toId: string) => ({ id, typeName: "binding", type: "arrow", fromId, toId });

describe("GT-32 step 3: marks on a saved board", () => {
  it("finds the marks: new pen, text and arrow shapes, not the copy's things", () => {
    const copy = [shape("shape:slate", "calendarkit-slate"), shape("shape:t", "text")];
    const records = [...copy, shape("shape:pen", "draw"), shape("shape:a", "arrow"), shape("shape:note", "text"), binding("binding:1", "shape:a", "shape:slate"), { id: page, typeName: "page" }];
    const m = marksOf(records, page, new Set(copy.map((c) => c.id)));
    expect(m.shapes.map((s) => s.id)).toEqual(["shape:pen", "shape:a", "shape:note"]);
    expect(m.bindings.map((b) => b.id)).toEqual(["binding:1"]);
  });

  it("never takes a picture, a widget or a thing inside the copy's frame as a mark", () => {
    const records = [shape("shape:frame", "frame"), shape("shape:img", "image"), shape("shape:in", "draw", "shape:frame")];
    expect(marksOf(records, page, new Set(["shape:frame"])).shapes).toEqual([]);
  });

  it("opens with the copy first: a mark with a copy's id, or of another kind, is dropped", () => {
    const copy = [shape("shape:t", "text")];
    const file = marksFile(page, "2026-12-10T12:00:00.000Z", {
      shapes: [shape("shape:t", "draw"), shape("shape:pen", "draw"), shape("shape:img", "image"), shape("shape:a", "arrow")],
      bindings: [binding("binding:1", "shape:a", "shape:t"), binding("binding:2", "shape:a", "shape:gone"), binding("binding:3", "shape:img", "shape:t")],
    });
    const ids = withMarks(copy, file).map((r) => (r as { id: string }).id);
    expect(ids).toEqual(["shape:t", "shape:pen", "shape:a", "binding:1"]);
  });

  it("checks a marks file is this board's", () => {
    const file = marksFile(page, "2026-12-10T12:00:00.000Z", { shapes: [], bindings: [] });
    expect(marksProblem(file, page)).toBeNull();
    expect(marksProblem(file, "page:other")).toMatch(/another saved board/);
    expect(marksProblem({ format: "x" }, page)).toMatch(/not a saved board's marks/);
    expect(marksProblem({ ...file, shapes: null }, page)).toMatch(/damaged/);
  });
});
