import { getIndexBetween, type Editor, type IndexKey, type TLPage } from "tldraw";

import { undoingOrRedoing } from "../whiteboard/pageUndo";
import { orderByDay } from "./dayOrder";
import { daysOfPages } from "./pageDayLive";
import { byArrival, namesAfterMove, nextCame } from "./pageOrder";

/**
 * GT-139: the whiteboard's pages stay in order by day (dayOrder.ts). Looked at after every change, so a page whose day
 * changes (its Slate shows another day, "Change day") moves to that day's pages in the same undo step, and a page moved
 * by hand only changes its place inside its day.
 * The pages remember the order they came in (meta `came`), so none of this changes which ones leave for Saved boards
 * (GT-107, src/library/library.ts).
 */
export function keepPagesByDay(editor: Editor): () => void {
  const cameOf = () => editor.getPages().map((p) => ({ id: p.id, came: p.meta?.came }));
  if (cameOf().some((p) => p.came === undefined))
    editor.run(() => byArrival(cameOf()).forEach((p, i) => editor.updatePage({ id: p.id, meta: { ...editor.getPage(p.id)!.meta, came: i + 1 } })), { history: "ignore" });

  let seen: unknown;
  const settle = () => {
    const days = daysOfPages(editor);
    if (days === seen) return;
    seen = days;
    const { order, moved } = orderByDay(days);
    let below: IndexKey | undefined;
    order.forEach(({ id }, i) => {
      const page = editor.getPage(id as TLPage["id"])!;
      if (!moved.has(id)) return void (below = page.index);
      const next = order.slice(i + 1).find((p) => !moved.has(p.id));
      below = getIndexBetween(below, next && editor.getPage(next.id as TLPage["id"])!.index);
      editor.updatePage({ id: page.id, index: below });
    });
  };
  editor.run(settle, { history: "ignore" });
  // What another tab sends is in order already: that tab saw to it.
  const stopSettle = editor.sideEffects.registerOperationCompleteHandler((source) => {
    if (source === "user") settle();
  });
  // a page made later came last, wherever it is put
  const stopNew = editor.sideEffects.registerBeforeCreateHandler("page", (page, source) => {
    if (source !== "user" || page.meta?.came !== undefined) return page;
    const n = nextCame(cameOf());
    return n === undefined ? page : { ...page, meta: { ...page.meta, came: n } };
  });
  return () => {
    stopSettle();
    stopNew();
  };
}

/**
 * GT-107, now only on a game's or a ladder's board, whose pages have no days: a page called "Page 2" by the whiteboard
 * is called by its new place when it is moved in the page list (pageOrder.ts), in the move's one undo step.
 */
export function keepPageNames(editor: Editor): () => void {
  return editor.sideEffects.registerAfterChangeHandler("page", (prev, next, source) => {
    if (prev.index === next.index || source !== "user" || undoingOrRedoing()) return;
    const now = editor.getPages();
    const before = now.map((p) => (p.id === prev.id ? prev : p)).sort((a, b) => (a.index < b.index ? -1 : 1));
    for (const [id, name] of namesAfterMove(before, now)) editor.updatePage({ id: id as TLPage["id"], name });
  });
}
