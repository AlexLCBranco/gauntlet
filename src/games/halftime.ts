import { createShapeId, PageRecordType, type Editor, type TLPageId, type TLRichText, type TLShapeId, type TLShapePartial } from "tldraw";

import { BETS_TYPE } from "../bets/BetsShape";
import { LINES_TYPE, typeFirstLine } from "../lines/LinesShape";
import { freeSpot } from "../pages/freeSpot";
import { pageBox } from "../pages/keepFilled";
import { SHEET } from "../pages/sheet";
import { barGame, boardGame } from "./barGame";
import { COLUMN_GAP, columnPlace } from "./column";
import { CURRENT_GAME, CURRENT_MATCH } from "./gameBoards";
import { boxScoreUrl, nbaGameUrl, type LinkGame } from "./gameLinks";
import { HALFTIME } from "./pageNames";

// GT-91: a game board's page laid out for the 15 minutes of halftime.

/** Where what a page starts with goes: at the page's left, clear of the menu, the style panel (212 px wide: a click on a
    link picks its text, and the panel must not cover the other link) and the toolbar. */
export const PAGE_START = { x: 228, y: 60 };
/** The place of each link's line until tldraw has measured it (its text is one line high). */
const LINK_H = 32;

const linkText = (text: string, href: string): TLRichText => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text, marks: [{ type: "link", attrs: { href, target: "_blank", rel: "noopener noreferrer nofollow", class: null } }] }] }],
});

/** An NBA game, or a football match: its page has only the bets on it (the rest is the NBA's). */
export type HalftimeGame = LinkGame | "match";

/** This board's game, once the bar on top knows it: the links need its teams. GT-145: a football match has no such links. */
export function halftimeGame(): HalftimeGame | null {
  if (CURRENT_MATCH) return boardGame() && "match";
  const g = barGame.get();
  return CURRENT_GAME && g?.away && g.home ? { id: CURRENT_GAME, day: g.day, away: g.away, home: g.home } : null;
}

/** The lines, this game's bets and the two links under each other, on the page on screen, clear of what is there. */
function putWidgets(editor: Editor, game: HalftimeGame) {
  const lines = createShapeId();
  const bets = boardGame();
  const size = (type: typeof LINES_TYPE | typeof BETS_TYPE) => editor.getShapeUtil(type).getDefaultProps() as { w: number; h: number };
  const things: { id: TLShapeId; type: string; props: object; w: number; h: number }[] = [
    ...(game === "match" ? [] : [{ id: lines, type: LINES_TYPE, props: { title: "Halftime lines" }, ...size(LINES_TYPE) }]),
    ...(bets ? [{ id: createShapeId(), type: BETS_TYPE, props: { date: bets.day, only: bets.game }, ...size(BETS_TYPE) }] : []),
    ...(game === "match" ? [] : ([["Box score on Hoops Junkie", boxScoreUrl(game)], ["Game on NBA.com", nbaGameUrl(game)]] as const).map(([text, href]) => ({ id: createShapeId(), type: "text", props: { richText: linkText(text, href), size: "s", font: "sans" }, w: 0, h: LINK_H }))),
  ];
  const taken = editor.getCurrentPageShapes().flatMap((s) => editor.getShapePageBounds(s.id) ?? []);
  const all = { w: Math.max(...things.map((t) => t.w)), h: things.reduce((sum, t) => sum + t.h + COLUMN_GAP, -COLUMN_GAP) };
  const at = freeSpot(all, PAGE_START, taken, pageBox.get() ?? SHEET);
  let y = at.y;
  things.forEach(({ id, type, props, h }, column) => {
    editor.createShape({ id, type, x: at.x, y, props, meta: { column } } as TLShapePartial & { type: "text" });
    y += (type === "text" ? editor.getShapeGeometry(id).bounds.h : h) + COLUMN_GAP;
  });
  if (game !== "match") typeFirstLine.add(lines);
}

/** One undo step: the page with its widgets, and on to it. The keys are the first line's once it is drawn (LinesWidget.tsx). */
export function addHalftimePage(editor: Editor, game: HalftimeGame, go: (id: TLPageId) => void) {
  const page = PageRecordType.createId();
  editor.markHistoryStoppingPoint("halftime page");
  editor.createPage({ id: page, name: HALFTIME, meta: { halftime: true } });
  if (!editor.getPage(page)) return;
  go(page);
  putWidgets(editor, game);
}

/** GT-130: the page has its halftime widgets (or some of them). */
export const hasHalftimeWidgets = (editor: Editor, page: TLPageId) => [...editor.getPageShapeIds(page)].some((id) => columnPlace(editor.getShape(id)!) !== null);

/** GT-130: the same widgets on a page that was only given the name. One undo step. */
export function addHalftimeWidgets(editor: Editor, page: TLPageId, game: HalftimeGame, go: (id: TLPageId) => void) {
  editor.markHistoryStoppingPoint("halftime widgets");
  if (editor.getCurrentPageId() !== page) go(page);
  putWidgets(editor, game);
}
