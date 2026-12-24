import { useEffect, useRef, useState } from "react";
import { useEditor, useValue } from "tldraw";

import { placeInDay, shortDay } from "./pageDay";
import { daysOfPages, setHandDay } from "./pageDayLive";

/**
 * GT-43: the page's day, beside the page arrows ("Day: Sat 14 Nov 2026").
 * A click opens "Change day" with a day picker; the day picked is set by
 * hand and wins from then on. GT-117: a day with more than one page says which
 * one this is ("Day: Wed 23 Dec 2026 · page 2 of 2").
 */
export function DayButton() {
  const editor = useEditor();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  // A string, so a change on the page that keeps its day redraws nothing.
  const [dayText, from, n, of] = useValue(
    "page day",
    () => {
      const id = editor.getCurrentPageId();
      const pages = daysOfPages(editor);
      const d = pages.find((p) => p.id === id)!;
      const place = placeInDay(pages, id);
      return `${d.day} ${d.from} ${place.n} ${place.of}`;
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
        {Number(of) > 1 && ` · page ${n} of ${of}`}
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

