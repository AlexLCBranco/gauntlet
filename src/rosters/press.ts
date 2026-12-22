import { useEffect, useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import type { Editor } from "tldraw";

import { CLICK_SLOP } from "../widgets/holdPick";

/**
 * GT-81: the buttons inside the Rosters widget (names, statuses). They fill most of it, so a drag that starts on one
 * must still move the widget: the whiteboard gets the press (widgets/holdPick.ts holds its pick back), and a release
 * where it was pressed is the click, as for a widget's links (slate/linkPress.ts). `act` gets the button's `data-do`.
 */
export function useButtonPress(editor: Editor, act: (what: string, button: HTMLElement) => void) {
  const press = useRef<{ x: number; y: number; button: HTMLElement }>(undefined);
  const now = useRef(act);
  now.current = act;
  useEffect(() => {
    const up = (e: PointerEvent) => {
      const p = press.current;
      press.current = undefined;
      if (p?.button.isConnected && Math.hypot(e.clientX - p.x, e.clientY - p.y) <= CLICK_SLOP) now.current(p.button.dataset.do!, p.button);
    };
    const cancel = () => (press.current = undefined);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", cancel, true);
    return () => {
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", cancel, true);
    };
  }, []);
  const buttonOf = (t: EventTarget) => (t as Element).closest?.<HTMLButtonElement>("button[data-do]:not(:disabled)") ?? null;
  return {
    onPointerDownCapture: (e: ReactPointerEvent) => {
      const button = e.button === 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && editor.getCurrentToolId() === "select" ? buttonOf(e.target) : null;
      press.current = button ? { x: e.clientX, y: e.clientY, button } : undefined;
    },
    // Enter or Space on a button (a mouse click was done on its release)
    onClickCapture: (e: ReactMouseEvent) => {
      const button = e.detail === 0 ? buttonOf(e.target) : null;
      if (button) now.current(button.dataset.do!, button);
    },
  };
}
