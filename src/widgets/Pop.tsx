import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { react, type Editor } from "tldraw";

import { InLayer } from "../slate/popLayer";
import "./pop.css";

/** Calls `close` when the page moves (scroll, zoom, another page), on a wheel turn outside the menu (a page that can't
    scroll further does not move), and when the window loses the keyboard (a click into a web embed, another tab). */
export function useGoneWithPage(editor: Editor, close: () => void, inside: (t: Node) => boolean) {
  const now = useRef({ close, inside });
  now.current = { close, inside };
  useEffect(() => {
    let first = true;
    const stop = react("menu goes when the page moves", () => {
      editor.getCamera();
      editor.getCurrentPageId();
      if (!first) now.current.close();
      first = false;
    });
    const wheel = (e: WheelEvent) => {
      if (!now.current.inside(e.target as Node)) now.current.close();
    };
    const blur = () => now.current.close();
    window.addEventListener("wheel", wheel, { capture: true, passive: true });
    window.addEventListener("blur", blur);
    return () => {
      stop();
      window.removeEventListener("wheel", wheel, true);
      window.removeEventListener("blur", blur);
    };
  }, [editor]);
}

/**
 * A small menu in the layer above the whiteboard (GT-82; GT-84 uses it for every right-click menu inside a widget):
 * under (or above) the button that opened it, or with its corner at a point. It goes away on a press anywhere else,
 * Escape, and when the page moves under it.
 */
export function Pop({ editor, button, at, close, label, testid, children }: { editor: Editor; button?: HTMLElement; at?: { x: number; y: number }; close: () => void; label: string; testid: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const closeNow = useRef(close);
  closeNow.current = close;
  const [x, y] = [at?.x ?? 0, at?.y ?? 0];
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const place = () => {
      const b = button?.getBoundingClientRect() ?? { left: x, top: y, bottom: y };
      const gap = button ? 4 : 0;
      const [w, h] = [el.offsetWidth, el.offsetHeight];
      const under = b.bottom + gap;
      el.style.left = `${Math.max(8, Math.min(b.left, document.documentElement.clientWidth - w - 8))}px`;
      el.style.top = `${Math.max(8, under + h > window.innerHeight - 8 ? b.top - h - gap : under)}px`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [button, x, y]);
  useGoneWithPage(editor, close, (t) => !!box.current?.contains(t));
  useEffect(() => {
    const press = (e: PointerEvent) => {
      const t = e.target as Node;
      // the button that opened it closes it itself, on its click (a right-click on it opens another menu)
      if (!box.current?.contains(t) && !(e.button === 0 && button?.contains(t))) closeNow.current();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      closeNow.current();
    };
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("keydown", key, true);
    };
  }, [button]);
  return (
    <InLayer>
      {/* no browser menu over this one */}
      <div ref={box} className="gw-pop" role="menu" aria-label={label} data-testid={testid} onContextMenu={(e) => e.preventDefault()}>
        {children}
      </div>
    </InLayer>
  );
}
