import { useEffect, useRef, useState } from "react";
import { useEditor, useValue } from "tldraw";

import { localDay, pickDay, shortDay, widgetDays } from "./pageDay";
import { savedDay, setHandDay } from "./pageDayLive";

/**
 * GT-43: the page's day, beside the page arrows ("Day: Sat 14 Nov 2026").
 * A click opens "Change day" with a day picker; the day picked is set by
 * hand and wins from then on.
 */
export function DayButton() {
  const editor = useEditor();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  // A string, so a change on the page that keeps its day redraws nothing.
  const [dayText, from] = useValue(
    "page day",
    () => {
      const page = editor.getCurrentPage();
      // Only the widgets' days are read from the shapes: a cheap pass over the page's (cached) shapes.
      const widgets = widgetDays(editor.getCurrentPageShapes());
      const now = new Date();
      const d = pickDay({ hand: page.meta?.day, widgets, made: page.meta?.made, name: page.name, saved: savedDay(page.id, now), today: localDay(now) });
      return `${d.day} ${d.from}`;
    },
    [editor],
  ).split(" ");

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", away, true);
    return () => window.removeEventListener("pointerdown", away, true);
  }, [open]);

  return (
    <span ref={box} className="gauntlet-pages__day-box">
      <button
        type="button"
        className="gauntlet-pages__day"
        data-testid="page-day"
        data-day={dayText}
        data-from={from}
        title="Change day"
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => setOpen((o) => !o)}
      >
        Day: {shortDay(dayText)}
      </button>
      {open && (
        <span className="gauntlet-pages__day-pick" role="dialog" aria-label="Change day">
          <label>
            Change day
            <input
              type="date"
              data-testid="page-day-input"
              defaultValue={dayText}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Escape") setOpen(false);
                e.stopPropagation();
              }}
              onChange={(e) => {
                if (!e.target.value) return;
                setHandDay(editor, editor.getCurrentPageId(), e.target.value);
                setOpen(false);
                editor.focus();
              }}
            />
          </label>
        </span>
      )}
    </span>
  );
}

