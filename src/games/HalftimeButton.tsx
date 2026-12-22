import type { PointerEvent as ReactPointerEvent } from "react";
import { createShapeId, PageRecordType, useEditor, useValue, type Editor, type TLRichText, type TLShapeId, type TLShapePartial } from "tldraw";

import { BETS_TYPE } from "../bets/BetsShape";
import { LINES_TYPE, typeFirstLine } from "../lines/LinesShape";
import { barGame, boardGame } from "./barGame";
import { COLUMN_GAP } from "./column";
import { CURRENT_GAME } from "./gameBoards";
import { boxScoreUrl, nbaGameUrl, type LinkGame } from "./gameLinks";

// GT-91: "Halftime page" on a game's board, next to "+ Add a page": a page laid out for the 15 minutes of halftime.

/** Where the column starts: at the page's left, clear of the menu, the style panel (212 px wide: a click on a link picks its
    text, and the panel must not cover the other link) and the toolbar. */
const LEFT = 228;
const TOP = 60;
/** The place of each link's line until tldraw has measured it (its text is one line high). */
const LINK_H = 32;

/** The board's halftime page, known by its `meta` (it may have been renamed). */
export const halftimePage = (editor: Editor) => editor.getPages().find((p) => p.meta.halftime === true);

const linkText = (text: string, href: string): TLRichText => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text, marks: [{ type: "link", attrs: { href, target: "_blank", rel: "noopener noreferrer nofollow", class: null } }] }] }],
});

/** One undo step: the page, with the lines, this game's bets and the two links under each other, and on to it. */
export function addHalftimePage(editor: Editor, game: LinkGame, go: (id: ReturnType<typeof PageRecordType.createId>) => void) {
  const page = PageRecordType.createId();
  editor.markHistoryStoppingPoint("halftime page");
  editor.createPage({ id: page, name: "Halftime", meta: { halftime: true } });
  if (!editor.getPage(page)) return;
  go(page);
  const lines = createShapeId();
  const bets = boardGame();
  const things: { id: TLShapeId; type: string; props: object; h: number }[] = [
    { id: lines, type: LINES_TYPE, props: { title: "Halftime lines" }, h: editor.getShapeUtil(LINES_TYPE).getDefaultProps().h },
    ...(bets ? [{ id: createShapeId(), type: BETS_TYPE, props: { date: bets.day, only: bets.game }, h: editor.getShapeUtil(BETS_TYPE).getDefaultProps().h }] : []),
    ...([["Box score on Hoops Junkie", boxScoreUrl(game)], ["Game on NBA.com", nbaGameUrl(game)]] as const).map(([text, href]) => ({ id: createShapeId(), type: "text", props: { richText: linkText(text, href), size: "s", font: "sans" }, h: LINK_H })),
  ];
  let y = TOP;
  things.forEach(({ id, type, props, h }, column) => {
    editor.createShape({ id, type, x: LEFT, y, props, meta: { column } } as TLShapePartial & { type: "text" });
    y += (type === "text" ? editor.getShapeGeometry(id).bounds.h : h) + COLUMN_GAP;
  });
  typeFirstLine.add(lines);
}

export function HalftimeButton({ go, keepFocus }: { go: (id: ReturnType<typeof PageRecordType.createId>) => void; keepFocus: (e: ReactPointerEvent) => void }) {
  const editor = useEditor();
  const made = useValue("halftime page", () => halftimePage(editor)?.id, [editor]);
  const g = barGame.use();
  const ready = !!CURRENT_GAME && !!g?.away && !!g.home;
  const press = () => {
    if (made) {
      go(made);
      editor.focus();
    } else if (ready) {
      addHalftimePage(editor, { id: CURRENT_GAME!, day: g.day, away: g.away, home: g.home }, go);
      // the keys are the first line's once it is drawn (LinesWidget.tsx)
      editor.focus();
    }
  };
  const title = made ? "Go to this game's halftime page" : ready ? "Make a page for halftime: a list for the lines, your bets on this game and links to the box score" : "This works once the game shows in the bar on top";
  return (
    <button type="button" className="gauntlet-pages__add" data-testid="halftime-page" title={title} disabled={!made && !ready} onPointerDown={keepFocus} onClick={press}>
      Halftime page
    </button>
  );
}
