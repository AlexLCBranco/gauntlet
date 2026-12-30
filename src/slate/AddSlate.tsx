import { createShapeId, type Editor, type TLShapeId, type TLShapePartial, type TLUiToolItem } from "tldraw";

import { SLATE_TYPE, type SlateShape } from "./SlateShape";
import { notesHiddenAtFirst, SPORT_SLATE_TYPE, type SlateSports, type SportSlateShape } from "./sport/SportSlateShape";
import { TENNIS_SLATE_TYPE, type TennisSlateShape } from "./tennis/TennisSlateShape";
import { slateDayOf, slateToday } from "./today";
import type { SlateKind } from "./slateMemory";
import { showWide, WIDE_START, wideCorner } from "./wide";

/** A new Slate of `kind` pinned to `date`, its top left corner at `at`; its first cards make it as wide as the page (wide.ts). */
export function slateStart(kind: SlateKind, date: string, at: { x: number; y: number }): TLShapePartial {
  const { props, meta } = WIDE_START;
  if (kind === "nba") return { id: createShapeId(), type: SLATE_TYPE, ...at, props: { date, ...props }, meta } as TLShapePartial<SlateShape>;
  if (kind === "tennis") return { id: createShapeId(), type: TENNIS_SLATE_TYPE, ...at, props: { date }, meta } as TLShapePartial<TennisSlateShape>;
  return { id: createShapeId(), type: SPORT_SLATE_TYPE, ...at, props: { date, sports: kind, hideNotes: notesHiddenAtFirst(kind), ...props }, meta } as TLShapePartial<SportSlateShape>;
}

/** Puts it at the page's top left, selected: one undo step. */
function insert(editor: Editor, kind: SlateKind, date: string) {
  editor.markHistoryStoppingPoint("add slate");
  showWide(editor);
  const slate = slateStart(kind, date, wideCorner(editor));
  editor.createShapes([slate]);
  return placed(editor, slate.id);
}

/** The toolbar's "Slate" button, next to Board and Map: a click puts a
    Slate widget for today (São Paulo's date) on the current page. Wired in
    the whiteboard's `overrides.tools`. */
export function slateToolItem(editor: Editor): TLUiToolItem {
  return {
    id: "slate",
    label: "tool.slate" as never,
    icon: <div />,
    onSelect: () => insertSlate(editor),
  };
}

/** One undo step: a Slate widget pinned to `date`, in 3 columns, as wide as
    the page and right under the toolbar (GT-109, wide.ts), selected. It
    sizes itself once its cards are drawn (SlateWidget.tsx). */
export function insertSlate(editor: Editor, date = slateToday()) {
  return insert(editor, "nba", date);
}

/** GT-14: the same for a Football Slate, pinned to the Slate day `date`
    (today's: São Paulo's day, which starts at 05:00). */
export function insertSportSlate(editor: Editor, sports: SlateSports, date = slateDayOf()) {
  return insert(editor, sports, date);
}

/** GT-156: the same for a Tennis Slate, with all of the day's tournaments. */
export function insertTennisSlate(editor: Editor, date = slateToday()) {
  return insert(editor, "tennis", date);
}

/** Selected, the keys back on the whiteboard (also the Bets widget's: ../bets/AddBets.tsx). */
export function placed<T extends TLShapeId>(editor: Editor, id: T): T {
  editor.setCurrentTool("select");
  editor.select(id);
  // The keys go to the whiteboard (← / → step the night, Shift+arrows
  // nudge, Delete): a click on the toolbar's button would otherwise keep
  // the focus, and tldraw ignores keys while a button has it (its
  // editor.focus() alone does nothing while it counts itself focused).
  editor.getContainer().focus({ preventScroll: true });
  editor.focus();
  return id;
}
