import type { CommandProps } from "@tiptap/core";

// GT-116: the text bar's "Aa": the picked words in capitals, and back. It changes the letters themselves (not how they
// are shown, as the style panel's Aa / AA / aa does for a whole text: ../style/textCase.ts), so copy and export keep
// them. Pure; tested in switchCase.test.ts.

/** Any small letter in it: all capitals; none: all small letters. */
export const switched = (text: string): ((s: string) => string) => (text !== text.toUpperCase() ? (s) => s.toUpperCase() : (s) => s.toLowerCase());

/** Switches the picked letters in `tr`, each piece with the marks it has (bold, colour, link). Returns what is picked
    after it (the same words: "ß" becomes "SS", one longer), or null when nothing changes. */
export function switchCase(tr: CommandProps["tr"]): { from: number; to: number } | null {
  const { from, to } = tr.selection;
  const pieces: { at: number; node: (typeof tr)["doc"]; text: string }[] = [];
  tr.doc.nodesBetween(from, to, (node, pos) => {
    if (!node.isText) return;
    const start = Math.max(from, pos);
    pieces.push({ at: start, node, text: node.text!.slice(start - pos, to - pos) });
  });
  const change = switched(pieces.map((p) => p.text).join(""));
  let grown = 0;
  let any = false;
  // from the end, so the places before stay right
  for (const { at, node, text } of pieces.reverse()) {
    const next = change(text);
    if (next === text) continue;
    any = true;
    grown += next.length - text.length;
    tr.replaceWith(at, at + text.length, node.type.schema.text(next, node.marks));
  }
  return any ? { from, to: to + grown } : null;
}
