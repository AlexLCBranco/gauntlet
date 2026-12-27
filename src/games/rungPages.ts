import { createShapeId, PageRecordType, type Editor, type JsonObject, type TLPageId } from "tldraw";

import type { LadderAnswer } from "../bets/ladder";
import { planPages, rungsOf, type RungPage } from "../bets/ladderRungs";
import { LADDER_PART_TYPE, type LadderPartShape } from "../bets/LadderPartShape";
import { LADDER_TYPE, type LadderShape } from "../bets/LadderShape";
import { BESIDE_GAP, COLUMN_GAP } from "./column";
import { PAGE_START } from "./halftime";
import { evenLooking } from "./ownBoard";

// GT-138: what a ladder's board has by itself: page 1 with the ladder and what comes next, and a page for every rung.
// Nothing here is an undo step. What was made once is written in the board's own document (its settings' `meta`), so
// what the owner deletes stays deleted, in every tab and after a backup.

type Meta = { ladderPage?: boolean; rungBets?: string[] };
const metaOf = (editor: Editor) => editor.getDocumentSettings().meta as Meta;
const quietly = (editor: Editor, fn: () => void) => evenLooking(editor, () => editor.run(fn, { history: "ignore" }));

/** About how wide bettracker draws a ladder: is there room for both side by side? */
const LADDER_W = 720;

/** The board's first page, once: the ladder, and beside it (under it in a narrow window) what comes next. */
export function putLadderPage(editor: Editor, ladder: string, name: string): void {
  const page = editor.getPages()[0];
  if (!page || metaOf(editor).ladderPage) return;
  const { w: partW } = editor.getShapeUtil<LadderPartShape>(LADDER_PART_TYPE).getDefaultProps();
  const { w: ladderW, h: ladderH } = editor.getShapeUtil<LadderShape>(LADDER_TYPE).getDefaultProps();
  const beside = editor.getViewportScreenBounds().w >= PAGE_START.x + LADDER_W + BESIDE_GAP + partW + BESIDE_GAP;
  const id = createShapeId("ladder");
  quietly(editor, () => {
    // the same ids in every tab: two tabs that open a new board at once make one of each
    editor.createShape<LadderShape>({ id, type: LADDER_TYPE, parentId: page.id, ...PAGE_START, props: { ladder, name }, meta: { corner: true, rungsOnly: true, ...(beside ? {} : { column: 0 }) } });
    // it moves along once the ladder has its real size (column.ts)
    const at = beside ? { x: PAGE_START.x + ladderW + BESIDE_GAP, y: PAGE_START.y } : { x: PAGE_START.x, y: PAGE_START.y + ladderH + COLUMN_GAP };
    editor.createShape<LadderPartShape>({ id: createShapeId("ladder-next"), type: LADDER_PART_TYPE, parentId: page.id, ...at, props: { ladder }, meta: { corner: true, ...(beside ? { beside: id } : { column: 1 }) } });
    editor.updateDocumentSettings({ meta: { ...metaOf(editor), ladderPage: true } });
  });
}

/** Every rung of the answer has its page: made in order after the last page, its name following the rung. */
export function keepRungPages(editor: Editor, answer: LadderAnswer): void {
  const rungs = rungsOf(answer);
  const pages = editor.getPages().flatMap((p): RungPage[] => (Array.isArray(p.meta.rungBets) ? [{ id: p.id, name: p.name, bets: p.meta.rungBets as string[], given: String(p.meta.rungName ?? "") }] : []));
  const had = metaOf(editor).rungBets ?? [];
  const plan = planPages(rungs, pages, had);
  if (!plan.make.length && !plan.change.length && plan.had.length === had.length) return;
  const ladder = answer.ladder.id;
  quietly(editor, () => {
    for (const { name, bets } of plan.make) {
      const id = PageRecordType.createId(`rung-${bets[0]}`);
      if (editor.getPage(id)) continue;
      editor.createPage({ id, name, meta: { rungBets: [...bets], rungName: name } });
      // no room for one more page: it is tried again the next time
      if (!editor.getPage(id)) return;
      editor.createShape<LadderPartShape>({ id: createShapeId(`rung-${bets[0]}`), type: LADDER_PART_TYPE, parentId: id, ...PAGE_START, props: { ladder, bets: [...bets], name }, meta: { corner: true } });
    }
    for (const p of plan.change) {
      const id = p.id as TLPageId;
      const meta: JsonObject = { ...editor.getPage(id)!.meta, rungBets: [...p.bets], rungName: p.given };
      editor.updatePage({ id, name: p.name, meta });
      for (const s of editor.getPageShapeIds(id)) {
        const shape = editor.getShape(s);
        if (shape?.type === LADDER_PART_TYPE && (shape as LadderPartShape).props.bets.some((b) => p.bets.includes(b))) editor.updateShape<LadderPartShape>({ id: s as LadderPartShape["id"], type: LADDER_PART_TYPE, props: { bets: [...p.bets], name: p.given } });
      }
    }
    editor.updateDocumentSettings({ meta: { ...metaOf(editor), rungBets: [...plan.had] } });
  });
}
