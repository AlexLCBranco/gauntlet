import { getIndexBetween, PageRecordType, type Editor, type TLPageId, type TLShapePartial } from "tldraw";

import { wideCorner } from "../slate/wide";
import { newStandingsSize } from "../standings/AddStandings";
import { STANDINGS_TYPE, type StandingsShape } from "../standings/StandingsShape";
import { tellPageNote } from "./dayLink";
import { dayPageOf, extrasName, extrasOf, isExtras, type PageOfDay } from "./extras";
import { showPageStart } from "./keepFilled";
import { realDayOf } from "./pageDay";
import { daysOfPages } from "./pageDayLive";

// GT-153: the "Extras" button of a day's board (PageArrows.tsx).

/** What a new Extras starts with, from its top left corner on. More ready-made widgets go in this list. */
const STARTERS: readonly ((editor: Editor, day: string, at: { x: number; y: number }) => TLShapePartial)[] = [
  // the standings before that day's games, for good
  (editor, day, at) => ({ type: STANDINGS_TYPE, ...at, props: { ...newStandingsSize(editor), pin: day, day } }) as TLShapePartial<StandingsShape>,
];

const pagesNow = (editor: Editor): PageOfDay[] => daysOfPages(editor).map((p) => ({ id: p.id, day: p.day, extras: editor.getPage(p.id as TLPageId)?.meta?.extras }));

/** What the button is on the page shown: "extras:<day>", "back:<page id>", or null (a page with no day). */
export function extrasButton(editor: Editor): string | null {
  const id = editor.getCurrentPageId();
  if (isExtras({ extras: editor.getPage(id)?.meta?.extras })) {
    const to = dayPageOf(pagesNow(editor), id);
    return to && `back:${to}`;
  }
  const day = realDayOf(daysOfPages(editor), id);
  return day && `extras:${day}`;
}

const go = (editor: Editor, id: string) => {
  editor.setCurrentPage(id as TLPageId);
  showPageStart(editor);
};
export const goBackToDay = (editor: Editor, id: string) => go(editor, id);

/** Goes to the Extras of the day of the page shown; the first time it is made, right after that page (one undo step). */
export function goToExtras(editor: Editor, day: string) {
  const from = editor.getCurrentPage();
  const there = extrasOf(pagesNow(editor), from.id);
  if (there) return go(editor, there);
  if (editor.getIsReadonly()) return;
  const id = PageRecordType.createId();
  const next = editor.getPages().find((p) => p.index > from.index);
  editor.markHistoryStoppingPoint("extras of a day");
  editor.createPage({ id, name: extrasName(day), index: getIndexBetween(from.index, next?.index), meta: { day, extras: from.id } });
  if (!editor.getPage(id)) return tellPageNote("There are too many pages. Move one to the Library first.");
  go(editor, id);
  const at = wideCorner(editor);
  editor.createShapes(STARTERS.map((make) => make(editor, day, at)));
}
