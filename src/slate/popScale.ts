import { useLayoutEffect, type RefObject } from "react";
import { react, type Editor } from "tldraw";

// GT-39: a Slate's hover popups are drawn as big as the Slate is drawn. calendarkit (CK-66) and footykit (FK-116)
// read the CSS custom property `--slate-pop-scale` from what was hovered (or a parent) and draw their popups at that
// scale, placed by their drawn size so they stay inside the window. Here each Slate widget sets it to its own scale
// times the whiteboard's zoom. Owner, 2026-12-12: popups follow the Slate down to half size, then stop shrinking
// (the spec's "11 px text" floor could not hold with "half size at half size": the popups' text is 12-13 px).

export const POP_SCALE_VAR = "--slate-pop-scale";
/** The smallest a popup is drawn: half its full size (owner, 2026-12-12). */
export const POP_SCALE_FLOOR = 0.5;

/** The popups' scale for a widget drawn at `scale` on a whiteboard zoomed to `zoom`. */
export function popScaleFor(scale: number, zoom: number): number {
  const s = (scale > 0 ? scale : 1) * (zoom > 0 ? zoom : 1);
  return Math.max(POP_SCALE_FLOOR, Math.round(s * 1000) / 1000);
}

/** Keeps `--slate-pop-scale` on the widget's root up to date with its scale and the whiteboard's zoom. Set on the
    element itself (no React redraw on a zoom). */
export function usePopScale(root: RefObject<HTMLElement | null>, editor: Editor, scale: number): void {
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    return react("slate popup scale", () => {
      el.style.setProperty(POP_SCALE_VAR, String(popScaleFor(scale, editor.getZoomLevel())));
    });
  }, [root, editor, scale]);
}
