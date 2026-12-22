import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { useValue, type Editor, type TLShapeId } from "tldraw";

import { CONTROLS } from "../pages/edges";
import { barPlace } from "./barPlace";
import { asLastRow, COLUMN_CHOICES, LAST_ROW_CHOICES, setSlateLayout, START_COLS } from "./columns";
import { InLayer } from "./popLayer";
import { slateDateLabel } from "./today";

// The date bar of a selected Slate, moved here from SlateWidget.tsx (GT-38) so the Bets widget has the same one
// without loading the Slate's code.

const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
const inMenu = (t: EventTarget | null) => t instanceof Element && !!t.closest('.tlui-popover__content, [role="menu"], [role="dialog"], [role="listbox"]');

/** The whiteboard's floating controls (toolbar, style panel, page arrows…)
    and where they are; read at most every 300 ms (reading a box makes the
    browser lay out: the bar follows the camera). */
let controls: { at: number; rects: DOMRect[] } = { at: -Infinity, rects: [] };
function controlRects() {
  const now = performance.now();
  if (now - controls.at > 300) controls = { at: now, rects: CONTROLS.flatMap((sel) => [...document.querySelectorAll(sel)].map((el) => el.getBoundingClientRect())) };
  return controls.rects;
}


/**
 * The selected widget's night, "‹ Thu, Nov 13, 2026 ›", just above its
 * top-left corner at reading size (in the popups' layer). ‹ › and the
 * ← / → keys step the night as calendarkit's Slate does; Shift+← / →
 * and ↑ / ↓ still nudge the widget, and with anything else selected the
 * arrows nudge as always (owner's step 3 "arrow keys vs nudging").
 */
export function DateBar({
  editor,
  id,
  unit,
  step: stepBy,
  scores,
  notes,
  columns,
  betsLayout,
  children,
}: {
  editor: Editor;
  id: TLShapeId;
  /** What one step is: a night (the NBA Slate) or a day (GT-14: the sport Slates; GT-38: the Bets widget). */
  unit: "night" | "day";
  /** Moves the widget's day one back or forward: one undo step. Without it (GT-89: a widget of one game) the day stays. */
  step?: (dir: -1 | 1) => void;
  /** GT-24: "Hide scores / Show scores"; without it, no such button. */
  scores?: () => void;
  /** GT-7 / GT-24: "Hide notes / Show notes"; without it, no such button. */
  notes?: () => void;
  /** GT-34: "Columns: 1 · 2 · 3", and "Last row: left · middle · right" while `lastRowOpen` (its last row is not full);
      without it, neither. */
  columns?: { lastRowOpen: boolean };
  /** GT-77 (the Bets widget): "Show as: Rows · Cards", the one chosen and its setter; without it, no such choice. */
  betsLayout?: { value: "rows" | "cards"; set: (v: "rows" | "cards") => void };
  /** GT-80 (the Injuries widget): its own buttons, after the arrows. */
  children?: ReactNode;
}) {
  const propsOf = () => editor.getShape(id)?.props as { date?: string; hideNotes?: boolean; hideScores?: boolean; cols?: number; lastRow?: string } | undefined;
  const date = useValue("slate date", () => propsOf()?.date ?? "", [editor, id]);
  const hidden = useValue("slate notes hidden", () => !!propsOf()?.hideNotes, [editor, id]);
  const noScores = useValue("slate scores hidden", () => !!propsOf()?.hideScores, [editor, id]);
  const cols = useValue("slate columns", () => propsOf()?.cols ?? START_COLS, [editor, id]);
  const lastRow = useValue("slate last row", () => asLastRow(propsOf()?.lastRow), [editor, id]);
  const stepRef = useRef(stepBy);
  stepRef.current = stepBy;
  const at = useValue(
    "slate bar place",
    () => {
      const b = editor.getShapePageBounds(id);
      if (!b) return null;
      const p = editor.pageToScreen({ x: b.minX, y: b.minY });
      const q = editor.pageToScreen({ x: b.maxX, y: b.maxY });
      return { x: Math.round(p.x), y: Math.round(p.y), r: Math.round(q.x), b: Math.round(q.y) };
    },
    [editor, id],
  );
  const bar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el || !at) return;
    const win = { w: document.documentElement.clientWidth, h: window.innerHeight };
    const p = barPlace(at, el.offsetWidth, el.offsetHeight, win, controlRects());
    el.style.left = `${p.left}px`;
    el.style.top = `${p.top}px`;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
      if (!stepRef.current || typing(e.target) || inMenu(e.target) || editor.getOnlySelectedShapeId() !== id) return;
      e.preventDefault();
      e.stopPropagation();
      stepRef.current(e.key === "ArrowLeft" ? -1 : 1);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [editor, id]);
  if (!at) return null;
  // A press on the bar keeps the keys on the whiteboard (the bar is outside
  // tldraw's box: a click there would leave the whiteboard unfocused, and
  // tldraw then stops nudging with the arrows).
  const keepFocus = (e: { preventDefault(): void }) => e.preventDefault();
  const back = () => {
    editor.getContainer().focus({ preventScroll: true });
    editor.focus();
  };
  const step = (dir: -1 | 1) => {
    stepBy?.(dir);
    back();
  };
  return (
    <InLayer>
      <div ref={bar} className="gs-slate-bar" data-testid="slate-date-bar" onPointerDown={keepFocus}>
        {stepBy && <button type="button" aria-label={`Previous ${unit}`} title={`Previous ${unit} (←)`} data-testid="slate-prev" onClick={() => step(-1)}>
          ‹
        </button>}
        <span data-testid="slate-date">{slateDateLabel(date)}</span>
        {stepBy && <button type="button" aria-label={`Next ${unit}`} title={`Next ${unit} (→)`} data-testid="slate-next" onClick={() => step(1)}>
          ›
        </button>}
        {children}
        {scores && <button
          type="button"
          className="gs-slate-scores"
          aria-pressed={noScores}
          title={noScores ? "Show every score again" : "Hide every score on this Slate"}
          data-testid="slate-scores"
          onClick={() => {
            scores();
            back();
          }}
        >
          {noScores ? "Show scores" : "Hide scores"}
        </button>}
        {notes && <button
          type="button"
          className="gs-slate-notes"
          aria-pressed={hidden}
          title={hidden ? "Show the notes" : "Hide the notes (they are kept)"}
          data-testid="slate-notes"
          onClick={() => {
            notes();
            back();
          }}
        >
          {hidden ? "Show notes" : "Hide notes"}
        </button>}
        {columns && (
          <span className="gs-slate-choice" role="group" aria-label="Columns" data-testid="slate-cols">
            Columns:
            {COLUMN_CHOICES.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={cols === n}
                title={`The cards in ${n} column${n > 1 ? "s" : ""}`}
                data-testid={`slate-cols-${n}`}
                onClick={() => {
                  setSlateLayout(editor, id, { cols: n });
                  back();
                }}
              >
                {n}
              </button>
            ))}
          </span>
        )}
        {betsLayout && (
          <span className="gs-slate-choice" role="group" aria-label="Show as" data-testid="bets-layout">
            Show as:
            {(["rows", "cards"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={betsLayout.value === v}
                title={v === "rows" ? "One line per bet, in one list" : "One card per bet, side by side"}
                data-testid={`bets-layout-${v}`}
                onClick={() => {
                  betsLayout.set(v);
                  back();
                }}
              >
                {v === "rows" ? "Rows" : "Cards"}
              </button>
            ))}
          </span>
        )}
        {columns?.lastRowOpen && (
          <span className="gs-slate-choice" role="group" aria-label="Last row" data-testid="slate-last-row">
            Last row:
            {LAST_ROW_CHOICES.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={lastRow === p}
                title={p === "left" ? "The last cards start at the left" : p === "middle" ? "The last cards sit in the middle" : "The last cards sit at the right"}
                data-testid={`slate-last-${p}`}
                onClick={() => {
                  setSlateLayout(editor, id, { lastRow: p });
                  back();
                }}
              >
                {p}
              </button>
            ))}
          </span>
        )}
      </div>
    </InLayer>
  );
}
