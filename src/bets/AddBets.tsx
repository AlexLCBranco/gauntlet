import { createShapeId, type Editor, type TLUiToolItem } from "tldraw";

import { boardGame } from "../games/barGame";
import { dayInName, isoDay } from "../pages/dayLink";
import { pageBox } from "../pages/keepFilled";
import { insideDelta, SHEET } from "../pages/sheet";
import { placed } from "../slate/AddSlate";
import { slateDayOf } from "../slate/today";
import { BETS_TYPE, type BetsShape } from "./BetsShape";

/** GT-27: the toolbar's "Bets" button, next to Slate: a click puts a Bets widget on the current page. Wired in the
    whiteboard's `overrides.tools`. */
export function betsToolItem(editor: Editor): TLUiToolItem {
  return {
    id: "bets",
    label: "tool.bets" as never,
    icon: <div />,
    onSelect: () => insertBets(editor),
  };
}

/** The day a new Bets widget is pinned to: the day in the page's name when it has one ("24/11/2026", "24/11",
    "2026-11-24": ../pages/dayLink.ts), otherwise today, where a day runs until 5:00 (bettracker's rule, BT-43). */
export function betsDayFor(editor: Editor, now: number = Date.now()): string {
  const today = slateDayOf(now);
  const named = dayInName(editor.getCurrentPage().name, today);
  return named ? isoDay(named) : today;
}

/** One undo step: a Bets widget pinned to `date` in the middle of the view, inside the page, selected. It sizes
    itself once its cards are drawn (BetsWidget.tsx), to fit the window. GT-89: on a game's board, that game's bets. */
export function insertBets(editor: Editor) {
  const on = boardGame();
  const props = on ? { date: on.day, only: on.game } : { date: betsDayFor(editor) };
  const { w, h } = editor.getShapeUtil<BetsShape>(BETS_TYPE).getDefaultProps();
  const view = editor.getViewportPageBounds();
  const at = { x: view.midX - w / 2, y: view.midY - h / 2, w, h };
  const d = insideDelta(at, pageBox.get() ?? SHEET);
  const id = createShapeId();
  editor.markHistoryStoppingPoint("add bets");
  editor.createShape<BetsShape>({ id, type: BETS_TYPE, x: at.x + d.x, y: at.y + d.y, props });
  return placed(editor, id);
}
