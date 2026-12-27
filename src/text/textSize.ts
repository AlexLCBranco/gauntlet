import { Mark, mergeAttributes } from "@tiptap/core";

// GT-129: a size for only the words picked in a text. A mark `textSize`
// whose `ratio` is how many times the text's own font size the words are
// (1.5 on a 24 px text is 36 px): a text box scaled from its corner scales
// its larger and smaller words with it. Saved in the shape's `richText`, as
// the colour (./textColor.ts), so copy / paste, undo, the saved boards, the
// PNG export and tldraw's own measuring all see it.

/** A ratio the mark may hold, else null (anything else is dropped). */
export function cleanRatio(value: unknown): number | null {
  const n = typeof value === "string" && value.trim() ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0.02 || n > 50) return null;
  return Math.round(n * 10_000) / 10_000;
}

export const TextSize = Mark.create({
  name: "textSize",
  addAttributes() {
    return {
      ratio: {
        default: null,
        parseHTML: (el) => cleanRatio(el.getAttribute("data-text-size")),
        renderHTML: () => ({}),
      },
    };
  },
  parseHTML() {
    return [{ tag: "span[data-text-size]", getAttrs: (el) => (cleanRatio((el as HTMLElement).getAttribute("data-text-size")) ? null : false) }];
  },
  renderHTML({ mark, HTMLAttributes }) {
    const ratio = cleanRatio(mark.attrs.ratio);
    if (!ratio) return ["span", HTMLAttributes, 0];
    // tldraw's line height is in px, for the text's own size: larger words need their own (as its headings do)
    return ["span", mergeAttributes(HTMLAttributes, { "data-text-size": String(ratio), style: `font-size: ${ratio}em; line-height: var(--tl-rich-text-heading-line-height, 1.35)` }), 0];
  },
});
