import type { Editor } from "tldraw";

import { windowSize } from "../pages/arrive";
import { pageBox, showPageStart } from "../pages/keepFilled";
import { SHEET } from "../pages/sheet";
import { WIDE_COLS, wideScale } from "./columns";

// GT-109 (owner, 2026-12-22): a Slate the owner adds starts with 3 columns, as wide as the page, its top right under the
// toolbar. AddSlate.ts puts it there with its meta `wide` on; its first cards give it its size (SlateWidget.tsx,
// sport/SportSlateWidget.tsx: placeWide), and `wide` goes off. A day without games keeps it on, so the first day with
// games it is turned to is as wide as the page too.

/** Room between the toolbar and the Slate, as over the toolbar (toolbar.css). */
const GAP = 6;

/** Where a new Slate's top left corner goes: the page's left, right under the toolbar as it is when the page opens. */
export function wideCorner(editor: Editor): { x: number; y: number } {
  const page = pageBox.get() ?? SHEET;
  const bar = document.querySelector(".gk-toolbar")?.getBoundingClientRect();
  return { x: page.x, y: page.y + (bar ? bar.bottom - editor.getViewportScreenBounds().y : 50) + GAP };
}

/** What a new Slate is given besides its day. */
export const WIDE_START = { props: { cols: WIDE_COLS }, meta: { wide: true } } as const;
export const isWide = (shape: { readonly meta?: unknown }) => (shape.meta as { wide?: unknown } | undefined)?.wide === true;

/** The size and place of a wide Slate whose first cards are drawn (`natural`: at 100%), in `drawn` columns. */
export function placeWide(editor: Editor, natural: { w: number; h: number }, drawn: number) {
  const page = pageBox.get() ?? SHEET;
  // (a page drawn on in a bigger window is wider than this one: the Slate stays in sight)
  const scale = wideScale(Math.min(page.w, windowSize(editor).w), natural.w, drawn);
  return { x: page.x, size: { scale, w: natural.w * scale, h: natural.h * scale } };
}

/** A new Slate is at the page's top left: shows it when the view is elsewhere. */
export function showWide(editor: Editor) {
  const [view, page] = [editor.getViewportPageBounds(), pageBox.get() ?? SHEET];
  if (view.x > page.x + 1 || view.y > page.y + 1) showPageStart(editor, editor.getZoomLevel());
}
