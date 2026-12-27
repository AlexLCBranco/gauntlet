import { useEffect, useState } from "react";
import { useEditor, useValue, type Editor, type TiptapEditor } from "tldraw";

import { cleanColor } from "./textColor";
import { cleanRatio } from "./textSize";

// GT-129: while only a part of a text is picked, the style panel's colour
// and font size are that part's, not the whole box's. With nothing picked,
// or every word of it (what a double click does), they are the box's.

/** The least of a TipTap document this file reads (a plain object in the unit tests). */
interface Doc {
  textContent: string;
  textBetween(from: number, to: number): string;
  nodesBetween(from: number, to: number, f: (node: { isText: boolean; marks: readonly { type: { name: string }; attrs: Record<string, unknown> }[] }) => void): void;
}

/** Some of the words are picked, not all. */
export function isPart(doc: Doc, from: number, to: number): boolean {
  return to > from && doc.textBetween(from, to).length < doc.textContent.length;
}

/** What every picked word has for a mark (`read` its attributes; `own`: a word without the mark), or "mixed". */
export function sharedMark<T>(doc: Doc, from: number, to: number, mark: string, read: (attrs: Record<string, unknown>) => T | null, own: T): T | "mixed" {
  const found = new Set<T>();
  doc.nodesBetween(from, to, (node) => {
    if (!node.isText) return;
    const m = node.marks.find((k) => k.type.name === mark);
    found.add((m && read(m.attrs)) ?? own);
  });
  return found.size > 1 ? "mixed" : ([...found][0] ?? own);
}

export interface PickedPart {
  /** The colour of the picked words; `own` is the box's. */
  color<T extends string | undefined>(own: T): string | T;
  /** Their font size in px. */
  px: number | "mixed";
  setColor(color: string): void;
  setPx(px: number): void;
}

function pickedPart(editor: Editor, text: TiptapEditor): PickedPart | null {
  if (text.isDestroyed || !text.view) return null;
  const { doc, selection } = text.state;
  const { from, to } = selection;
  if (!isPart(doc, from, to)) return null;
  // the text's own size as it is drawn (a note shrinks its text to fit)
  const base = parseFloat(getComputedStyle(text.view.dom).fontSize) || 24;
  const ratio = sharedMark(doc, from, to, "textSize", (a) => cleanRatio(a.ratio), 1);
  return {
    color: (own) => sharedMark<string | typeof own>(doc, from, to, "textColor", (a) => cleanColor(a.color), own),
    px: ratio === "mixed" ? ratio : Math.round(base * ratio * 10) / 10,
    setColor(color) {
      const clean = cleanColor(color);
      if (!clean) return;
      editor.markHistoryStoppingPoint("colour picked words");
      text.chain().focus().setMark("textColor", { color: clean }).run();
    },
    setPx(px) {
      const next = cleanRatio(px / base);
      if (!next) return;
      editor.markHistoryStoppingPoint("size picked words");
      const chain = text.chain().focus();
      (next === 1 ? chain.unsetMark("textSize") : chain.setMark("textSize", { ratio: next })).run();
    },
  };
}

/** The part of a text picked while typing in it, or null. */
export function usePickedPart(): PickedPart | null {
  const editor = useEditor();
  const text = useValue("text editor", () => editor.getRichTextEditor(), [editor]);
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!text) return;
    const again = () => redraw((n) => n + 1);
    text.on("selectionUpdate", again);
    text.on("update", again);
    return () => {
      text.off("selectionUpdate", again);
      text.off("update", again);
    };
  }, [text]);
  return text ? pickedPart(editor, text) : null;
}
