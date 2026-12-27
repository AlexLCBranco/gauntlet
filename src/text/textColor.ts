import { Mark, mergeAttributes } from "@tiptap/core";
import { DefaultColorStyle, tipTapDefaultExtensions, type TLTextOptions } from "tldraw";

import { TextSize } from "./textSize";

// GT-40: a colour for only the words picked in a text (text boxes, shape and
// arrow labels, sticky notes). tldraw 5.5.2's text editor (TipTap) already
// styles a selection with bold, italic, highlight, code, link and bullet
// lists, and its StarterKit has underline and strike (no buttons); it has
// no colour. This adds one: a mark `textColor` whose `color` is a tldraw
// colour name ("red": follows dark / light mode, as every tldraw colour) or
// an exact "#rrggbb" (the fixed dark colours and custom colours: the same in
// both modes, as src/style/colors.ts). Saved in the shape's `richText`, so
// copy / paste, duplicate, the saved boards and undo keep it as any text;
// the PNG export draws it (tldraw's export embeds computed styles).

const NAMES = new Set<string>(DefaultColorStyle.values);
const HEX = /^#[0-9a-f]{6}$/i;

/** A colour the mark may hold, else null (anything else is dropped). */
export function cleanColor(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (NAMES.has(value)) return value;
  return HEX.test(value) ? value.toLowerCase() : null;
}

/** The CSS colour drawn for a mark's colour: a tldraw name reads the
    whiteboard's variable for it (colorVars.ts), a hex is itself. */
export function cssColor(color: string): string {
  return color.startsWith("#") ? color : `var(--gk-tc-${color})`;
}

export const TextColor = Mark.create({
  name: "textColor",
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (el) => cleanColor(el.getAttribute("data-text-color")),
        renderHTML: () => ({}),
      },
    };
  },
  parseHTML() {
    return [{ tag: "span[data-text-color]", getAttrs: (el) => (cleanColor((el as HTMLElement).getAttribute("data-text-color")) ? null : false) }];
  },
  renderHTML({ mark, HTMLAttributes }) {
    const color = cleanColor(mark.attrs.color);
    if (!color) return ["span", HTMLAttributes, 0];
    return ["span", mergeAttributes(HTMLAttributes, { "data-text-color": color, style: `color: ${cssColor(color)}` }), 0];
  },
});

/** tldraw's own text extensions plus the colour and the size. */
export const textExtensions = [...tipTapDefaultExtensions, TextColor, TextSize];

/** For `<Tldraw options={{ text }}>`: one object, so the editor's text setup never changes identity. */
export const textOptions: TLTextOptions = { tipTapConfig: { extensions: textExtensions } };
