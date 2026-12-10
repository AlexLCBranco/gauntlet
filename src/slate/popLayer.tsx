import type { ReactNode, SyntheticEvent } from "react";
import { createPortal } from "react-dom";

import "./dateBar.css";

// Moved here from hover.tsx (GT-38) so the Bets widget can use the layer and the date bar without the Slate's code.

let layer: HTMLElement | null = null;
/** The one layer every Slate widget's popups and date bar are drawn in:
    a `.ck-root` (calendarkit's colours and font), above the whiteboard. */
export function popLayer(): HTMLElement {
  if (layer?.isConnected) return layer;
  layer = document.createElement("div");
  layer.className = "ck-root ck-slate-widget gs-slate-pops";
  layer.dataset.testid = "slate-popups";
  document.body.appendChild(layer);
  return layer;
}

/** Presses on what is drawn in the layer are its own: React would carry
    them (through the portal) to the whiteboard's canvas, which would start
    a selection under them. */
const own = (e: SyntheticEvent) => e.stopPropagation();
export function InLayer({ children }: { children: ReactNode }) {
  return createPortal(
    <div className="gs-slate-pop-host" onPointerDown={own} onPointerUp={own} onClick={own} onDoubleClick={own} onContextMenu={own}>
      {children}
    </div>,
    popLayer(),
  );
}
