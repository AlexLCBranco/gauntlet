import type { Editor, TLShape, TLShapeId, TLShapePartial } from "tldraw";

import { sizePage } from "../pages/keepFilled";

// GT-91: the things a halftime page starts with stand under each other, and the widgets among them grow (a line typed,
// the bets arriving). `meta.column` is a thing's place in that column, 0 on top. While a thing still stands where it was
// put, right under the one above it, it moves along with that one's bottom edge; once the owner has moved it, it stays.

/** The space between two things of the column. */
export const COLUMN_GAP = 16;

export const columnPlace = (s: Pick<TLShape, "meta">): number | null => (typeof s.meta.column === "number" ? s.meta.column : null);

type Placed = { id: string; place: number; x: number; y: number; h: number };

/** Which of `others` stand in the column under `top`, whose bottom edge was `bottom`. Pure. */
export function standingUnder(top: Omit<Placed, "id" | "y" | "h">, bottom: number, others: readonly Placed[]): string[] {
  const out: string[] = [];
  for (const o of [...others].sort((a, b) => a.place - b.place)) {
    if (o.place <= top.place) continue;
    if (Math.abs(o.x - top.x) > 1 || Math.abs(o.y - bottom - COLUMN_GAP) > 1) break;
    out.push(o.id);
    bottom = o.y + o.h;
  }
  return out;
}

/** GT-138: a thing with meta `beside` stands right of this one, this far: while it does, it moves along when this one gets
    wider or narrower (how wide a ladder is depends on its words). Never an undo step (as its size). */
export const BESIDE_GAP = 24;
export function followBeside(editor: Editor, id: TLShapeId, was: number, now: number) {
  const left = editor.getShape(id);
  if (!left || Math.abs(now - was) < 0.01) return;
  for (const o of editor.getSortedChildIdsForParent(left.parentId)) {
    const s = editor.getShape(o)!;
    if (s.meta.beside !== id || Math.abs(s.x - left.x - was - BESIDE_GAP) > 1) continue;
    editor.updateShape({ id: s.id, type: s.type, x: s.x + now - was } as TLShapePartial);
  }
}

/** A widget of the column was `was` tall and is `now`: what stands under it follows. Never an undo step (as its size). */
export function followColumn(editor: Editor, id: TLShapeId, was: number, now: number) {
  const top = editor.getShape(id);
  const place = top ? columnPlace(top) : null;
  if (!top || place === null || Math.abs(now - was) < 0.01) return;
  const others = editor.getSortedChildIdsForParent(top.parentId).flatMap((o): (Placed & { shape: TLShape })[] => {
    const shape = editor.getShape(o)!;
    const at = columnPlace(shape);
    const h = editor.getShapeGeometry(shape).bounds.h;
    return at === null || o === id ? [] : [{ id: o, place: at, x: shape.x, y: shape.y, h, shape }];
  });
  const under = new Set(standingUnder({ place, x: top.x }, top.y + was, others));
  if (!under.size) return;
  editor.updateShapes(others.filter((o) => under.has(o.id)).map(({ shape }) => ({ id: shape.id, type: shape.type, y: shape.y + now - was }) as TLShapePartial));
  // taller than the window: the page grows, so nothing is pushed back up over the rest (keepInside.ts)
  sizePage(editor);
}
