import { getSchema } from "@tiptap/core";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";

import { switchCase } from "./switchCase";
import { textExtensions } from "./textColor";

const schema = getSchema(textExtensions);
type Piece = { type: "text"; text: string; marks?: { type: string; attrs?: Record<string, unknown> }[] };
const t = (text: string, ...marks: NonNullable<Piece["marks"]>): Piece => ({ type: "text", text, ...(marks.length ? { marks } : {}) });

/** The words from `from` to `to` of one line switched: the line's pieces, and what is picked then. */
function run(pieces: Piece[], from = 0, to = pieces.reduce((n, p) => n + p.text.length, 0)) {
  const doc = schema.nodeFromJSON({ type: "doc", content: [{ type: "paragraph", content: pieces }] });
  const tr = EditorState.create({ doc, selection: TextSelection.create(doc, from + 1, to + 1) }).tr;
  const picked = switchCase(tr);
  const out: { text: string; marks: string[] }[] = [];
  tr.doc.descendants((n) => void (n.isText && out.push({ text: n.text!, marks: n.marks.map((m) => m.type.name).sort() })));
  return { text: tr.doc.textContent, out, picked: picked && tr.doc.textBetween(picked.from, picked.to), changed: tr.docChanged };
}

describe("GT-116: the picked words in capitals, and back", () => {
  it.each([
    ["potato", "POTATO"],
    ["POTATO", "potato"],
    ["Potato", "POTATO"],
    ["José é bom", "JOSÉ É BOM"],
    ["É AÇÃO", "é ação"],
    ["Lakers -4.5", "LAKERS -4.5"],
    ["straße", "STRASSE"],
  ])("%s → %s", (from, to) => {
    expect(run([t(from)])).toMatchObject({ text: to, picked: to });
  });

  it("only the picked words change, and they stay picked", () => {
    expect(run([t("one potato two")], 4, 10)).toMatchObject({ text: "one POTATO two", picked: "POTATO" });
  });

  it("numbers alone: nothing changes", () => {
    expect(run([t("24.5")])).toMatchObject({ text: "24.5", picked: null, changed: false });
  });

  it("bold, colour and links stay where they were; a small letter anywhere in the picked words makes all capitals", () => {
    const r = run([t("BIG "), t("red", { type: "bold" }, { type: "textColor", attrs: { color: "red" } }), t(" straße", { type: "link", attrs: { href: "https://example.com/" } })]);
    expect(r.out).toEqual([
      { text: "BIG ", marks: [] },
      { text: "RED", marks: ["bold", "textColor"] },
      { text: " STRASSE", marks: ["link"] },
    ]);
    expect(r.picked).toBe("BIG RED STRASSE");
  });

  it("over two lines", () => {
    const doc = schema.nodeFromJSON({ type: "doc", content: ["Ab", "cd"].map((x) => ({ type: "paragraph", content: [t(x)] })) });
    const tr = EditorState.create({ doc, selection: TextSelection.create(doc, 1, 7) }).tr;
    expect(switchCase(tr)).toEqual({ from: 1, to: 7 });
    expect(tr.doc.textBetween(0, tr.doc.content.size, "|")).toBe("AB|CD");
  });
});
