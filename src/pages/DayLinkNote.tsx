import { useEffect, useState } from "react";

import { DAY_LINK_EVENT, takeWaitingNote, type PageNote } from "./dayLink";

// GT-23: "No board for 24/11/2026", when a link asked for a day no page is
// named with. It goes away by itself. The look is the import notice's.

export function DayLinkNote() {
  const [text, setText] = useState<PageNote | null>(null);
  useEffect(() => {
    const on = () => setText(takeWaitingNote());
    on();
    window.addEventListener(DAY_LINK_EVENT, on);
    return () => window.removeEventListener(DAY_LINK_EVENT, on);
  }, []);
  useEffect(() => {
    if (!text) return;
    // A note with a button (Undo) stays a little longer.
    const t = setTimeout(() => setText(null), text.action ? 10_000 : 6000);
    return () => clearTimeout(t);
  }, [text]);
  if (!text) return null;
  return (
    <div className="gk-import-notice gauntlet-island" role="status" data-testid="day-link-note" onPointerDown={(e) => e.stopPropagation()}>
      <div className="gk-import-notice__head">
        <span>{text.text}</span>
        {text.action && (
          <button
            type="button"
            className="gk-note-action"
            data-testid="day-link-note-action"
            onClick={() => {
              setText(null);
              text.action!.run();
            }}
          >
            {text.action.label}
          </button>
        )}
        <button type="button" aria-label="Close" title="Close" onClick={() => setText(null)}>
          ×
        </button>
      </div>
    </div>
  );
}
