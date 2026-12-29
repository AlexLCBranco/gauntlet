import { createShapeId, type Editor, type TLShapeId, type TLUiToolItem } from "tldraw";

import { SLATE_TYPE, type SlateShape } from "./SlateShape";
import { notesHiddenAtFirst, SPORT_SLATE_TYPE, type SlateSports, type SportSlateShape } from "./sport/SportSlateShape";
import { TENNIS_SLATE_TYPE, type TennisSlateShape } from "./tennis/TennisSlateShape";
import { slateDayOf, slateToday } from "./today";
import { showWide, WIDE_START, wideCorner } from "./wide";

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
  const id = createShapeId();
  editor.markHistoryStoppingPoint("add slate");
  showWide(editor);
  editor.createShape<SlateShape>({ id, type: SLATE_TYPE, ...wideCorner(editor), props: { date, ...WIDE_START.props }, meta: WIDE_START.meta });
  return placed(editor, id);
}

/** GT-14: the same for a Football Slate, pinned to the Slate day `date`
    (today's: São Paulo's day, which starts at 05:00). */
export function insertSportSlate(editor: Editor, sports: SlateSports, date = slateDayOf()) {
  const id = createShapeId();
  editor.markHistoryStoppingPoint("add slate");
  showWide(editor);
  editor.createShape<SportSlateShape>({ id, type: SPORT_SLATE_TYPE, ...wideCorner(editor), props: { date, sports, hideNotes: notesHiddenAtFirst(sports), ...WIDE_START.props }, meta: WIDE_START.meta });
  return placed(editor, id);
}

/** GT-156: the same for a Tennis Slate, with all of the day's tournaments. */
export function insertTennisSlate(editor: Editor, date = slateToday()) {
  const id = createShapeId();
  editor.markHistoryStoppingPoint("add slate");
  showWide(editor);
  editor.createShape<TennisSlateShape>({ id, type: TENNIS_SLATE_TYPE, ...wideCorner(editor), props: { date }, meta: WIDE_START.meta });
  return placed(editor, id);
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
