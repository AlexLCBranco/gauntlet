import type { Editor, TLPage } from "tldraw";

import { undoingOrRedoing } from "../whiteboard/pageUndo";
import { byArrival, namesAfterMove, nextCame } from "./pageOrder";

/**
 * GT-107: what else changes when a page gets another place in the Pages list (tldraw's own list moves it: a drag, or
 * "Move up" / "Move down" in its menu). All of it is in the move's one undo step.
 * - A page called "Page 2" by the whiteboard is called by its new place (pageOrder.ts).
 * - On the main whiteboard (`arrivals`) the pages remember the order they came in (meta `came`), so moving one never
 *   changes which pages leave for Saved boards (src/library/library.ts).
 */
export function keepPageOrder(editor: Editor, arrivals: boolean): () => void {
  const stopMoves = editor.sideEffects.registerAfterChangeHandler("page", (prev, next, source) => {
    if (prev.index === next.index || source !== "user" || undoingOrRedoing()) return;
    const listed = (p: TLPage) => ({ id: p.id, name: p.name, came: p.meta?.came });
    const now = editor.getPages();
    const before = now.map((p) => (p.id === prev.id ? prev : p)).sort((a, b) => (a.index < b.index ? -1 : 1));
    const names = namesAfterMove(before.map(listed), now.map(listed));
    const came = new Map<string, number>();
    if (arrivals && before.some((p) => p.meta?.came === undefined)) byArrival(before.map(listed)).forEach((p, i) => came.set(p.id, i + 1));
    for (const p of now) {
      const [name, n] = [names.get(p.id), came.get(p.id)];
      if (name !== undefined || n !== undefined) editor.updatePage({ id: p.id, name: name ?? p.name, meta: n === undefined ? p.meta : { ...p.meta, came: n } });
    }
  });
  // a page made later came last, wherever it is put
  const stopNew = arrivals
    ? editor.sideEffects.registerBeforeCreateHandler("page", (page, source) => {
        if (source !== "user" || page.meta?.came !== undefined) return page;
        const n = nextCame(editor.getPages().map((p) => ({ came: p.meta?.came })));
        return n === undefined ? page : { ...page, meta: { ...page.meta, came: n } };
      })
    : () => {};
  return () => {
    stopMoves();
    stopNew();
  };
}
