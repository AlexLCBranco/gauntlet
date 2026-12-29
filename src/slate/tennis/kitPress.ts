import { useEffect, useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";

import { CLICK_SLOP } from "../../widgets/holdPick";

// GT-156: the Tennis Slate's own buttons and boxes on the whiteboard, which keeps every press (its click never reaches
// them). A press released where it started is the click, or opens the box for typing; a press that moves moves the
// widget. A press anywhere else saves what was typed: the kit saves a box when it is left.

const ROOT = ".gs-tennis";
const el = (t: EventTarget | null) => (t instanceof Element ? t : null);
const target = (t: EventTarget | null) => (el(t)?.closest(".tenniskit") ? el(t)!.closest<HTMLElement>("input, button, summary, a[href]") : null);
const openBox = () => {
  const a = document.activeElement;
  return a instanceof HTMLInputElement && a.closest(ROOT) ? a : null;
};

export function useKitPress(on: () => boolean) {
  const press = useRef<{ x: number; y: number; el: HTMLElement }>(undefined);
  useEffect(() => {
    const down = (e: PointerEvent) => {
      const open = openBox();
      if (open && e.target !== open) open.blur();
    };
    const up = (e: PointerEvent) => {
      const p = press.current;
      press.current = undefined;
      if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > CLICK_SLOP) return;
      // after the whiteboard's own handling of the release (it takes the focus back)
      setTimeout(() => {
        if (!p.el.isConnected) return;
        if (p.el instanceof HTMLInputElement) p.el.focus({ preventScroll: true });
        else p.el.click();
      });
    };
    const cancel = () => (press.current = undefined);
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", cancel, true);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", cancel, true);
    };
  }, []);
  return {
    onPointerDownCapture: (e: ReactPointerEvent) => {
      const t = e.button === 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && on() ? target(e.target) : null;
      press.current = t && document.activeElement !== t ? { x: e.clientX, y: e.clientY, el: t } : undefined;
    },
    // the box being typed in keeps its presses (the caret, selecting)
    onPointerDown: (e: ReactPointerEvent) => {
      if (openBox() === e.target) e.stopPropagation();
    },
    // no focus on the press: a drag that starts on a box moves the widget
    onMouseDownCapture: (e: ReactMouseEvent) => {
      const t = target(e.target);
      if (t && document.activeElement !== t) e.preventDefault();
    },
    // a mouse's own click, should one arrive: it was done on the release (Enter on a button has detail 0)
    onClickCapture: (e: ReactMouseEvent) => {
      const t = target(e.target);
      if (!t || !e.isTrusted || e.detail === 0 || t instanceof HTMLInputElement) return;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
