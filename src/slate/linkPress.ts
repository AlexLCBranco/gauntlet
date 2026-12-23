import { useEffect, useRef, type DragEvent as ReactDragEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";

/** How far a press may move and still be a click on a link. */
const CLICK_SLOP = 4;

/**
 * GT-16: a link inside a widget (`selector`) opens in a new tab when
 * clicked, as the NBA Slate's links do (hover.tsx). The whiteboard keeps the
 * press (its click never reaches the link), so a drag that starts on the
 * link still moves the widget. Spread the result on the widget.
 */
export function useLinkPress(selector: string) {
  const press = useRef<{ x: number; y: number; href: string }>(undefined);
  useEffect(() => {
    const up = (e: PointerEvent) => {
      const p = press.current;
      press.current = undefined;
      if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) <= CLICK_SLOP) window.open(p.href, "_blank", "noopener");
    };
    window.addEventListener("pointerup", up, true);
    return () => window.removeEventListener("pointerup", up, true);
  }, []);
  return {
    onPointerDownCapture: (e: ReactPointerEvent) => {
      const a = e.button === 0 ? (e.target as Element).closest?.<HTMLAnchorElement>(selector) : null;
      if (a?.href) press.current = { x: e.clientX, y: e.clientY, href: a.href };
    },
    // GT-104: a drag that starts on the link is the widget's, never the browser's own drag of an address (tldraw then gave
    // up the move and the widget landed in the page's top left corner)
    onDragStart: (e: ReactDragEvent) => {
      if ((e.target as Element).closest?.(selector)) e.preventDefault();
    },
    // The link was opened on the pointer's release (or the press was a drag)
    onClickCapture: (e: ReactMouseEvent) => {
      if ((e.target as Element).closest?.(selector)) e.preventDefault();
    },
  };
}
