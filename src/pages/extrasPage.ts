import { getIndexBetween, PageRecordType, type Editor, type TLPageId, type TLShapePartial } from "tldraw";

import { wideCorner } from "../slate/wide";
import { newStandingsSize } from "../standings/AddStandings";
import { STANDINGS_TYPE, type StandingsShape } from "../standings/StandingsShape";
import { tellPageNote } from "./dayLink";
import { slateStart } from "../slate/AddSlate";
import type { Sport } from "./daySports";
import { dayPageOf, extrasName, extrasOf, madeFrom, pageOfDay, sportPageName, sportPageOf, type PageOfDay } from "./extras";
import { showPageStart } from "./keepFilled";
import { realDayOf } from "./pageDay";
import { daysOfPages } from "./pageDayLive";

// GT-153: the "Extras" button of a day's board (PageArrows.tsx); GT-162: and its sports' buttons.

/** What a new Extras starts with, from its top left corner on. More ready-made widgets go in this list. */
const STARTERS: readonly ((editor: Editor, day: string, at: { x: number; y: number }) => TLShapePartial)[] = [
  // the standings before that day's games, for good
  (editor, day, at) => ({ type: STANDINGS_TYPE, ...at, props: { ...newStandingsSize(editor), pin: day, day } }) as TLShapePartial<StandingsShape>,
];

export const pagesNow = (editor: Editor): PageOfDay[] => daysOfPages(editor).map((p) => pageOfDay(p.id, p.day, editor.getPage(p.id as TLPageId)?.meta));

/** What the button is on the page shown: "extras:<day>", "back:<page id>", or null (a page with no day). */
export function extrasButton(editor: Editor): string | null {
  const id = editor.getCurrentPageId();
  if (madeFrom(editor.getPage(id)?.meta) !== null) {
    const to = dayPageOf(pagesNow(editor), id);
    return to && `back:${to}`;
  }
  const day = realDayOf(daysOfPages(editor), id);
  return day && `extras:${day}`;
}

export const goToPage = (editor: Editor, id: string) => {
  editor.setCurrentPage(id as TLPageId);
  showPageStart(editor);
};

/** Makes a page for `day` right after the page shown, with what `start` puts at its top left, and goes there (one undo step). */
function makeAfter(editor: Editor, step: string, day: string, page: { name: string; meta: Record<string, string> }, start: (at: { x: number; y: number }) => TLShapePartial[]) {
  if (editor.getIsReadonly()) return;
  const from = editor.getCurrentPage();
  const id = PageRecordType.createId();
  const next = editor.getPages().find((p) => p.index > from.index);
  editor.markHistoryStoppingPoint(step);
  editor.createPage({ id, name: page.name, index: getIndexBetween(from.index, next?.index), meta: { day, ...page.meta } });
  if (!editor.getPage(id)) return tellPageNote("There are too many pages. Move one to the Library first.");
  goToPage(editor, id);
  editor.createShapes(start(wideCorner(editor)));
}

/** Goes to the Extras of the day of the page shown; the first time it is made. */
export function goToExtras(editor: Editor, day: string) {
  const from = editor.getCurrentPageId();
  const there = extrasOf(pagesNow(editor), from);
  if (there) return goToPage(editor, there);
  makeAfter(editor, "extras of a day", day, { name: extrasName(day), meta: { extras: from } }, (at) => STARTERS.map((make) => make(editor, day, at)));
}

/** GT-162: goes to the sport's board of the day; the first time it is made, with that sport's Slate on top. */
export function goToSport(editor: Editor, day: string, sport: Sport) {
  const there = sportPageOf(pagesNow(editor), day, sport);
  if (there) return goToPage(editor, there);
  makeAfter(editor, "sport board of a day", day, { name: sportPageName(day, sport), meta: { sport, sportOf: editor.getCurrentPageId() } }, (at) => [slateStart(sport, day, at)]);
}
