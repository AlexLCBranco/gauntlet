import type { Editor, TLShapeId } from "tldraw";

// GT-34 (owner, 2026-12-10): a Slate's cards in 1, 2 or 3 columns ("Columns: 1 · 2 · 3" in its date bar; 3 a new
// Slate's since GT-109, 2 before), and where the cards of a last row that is not full sit ("Last row: left · middle · right"; left a new
// Slate's). Both saved on the Slate, each press one undo step. The cards keep their own width: only the number of
// columns changes, and the widget's box follows.

export const COLUMN_CHOICES = [1, 2, 3] as const;
export const START_COLS = 2;
/** GT-109: the columns of a Slate the owner adds. */
export const WIDE_COLS = 3;
/** GT-109: how much a Slate is scaled so that 3 columns are `room` wide, when it is `natural` wide with `drawn` columns
    (a day of 1 or 2 games: its cards are as big as on any other day, never one card over the whole page). */
export const wideScale = (room: number, natural: number, drawn: number) => room / Math.max(1, (natural * WIDE_COLS) / Math.max(1, drawn));
export type LastRow = "left" | "middle" | "right";
export const LAST_ROW_CHOICES: readonly LastRow[] = ["left", "middle", "right"];
export const START_LAST_ROW: LastRow = "left";

/** The columns drawn for `n` cards when `want` are asked for: never more than there are cards (no empty column). */
export const colsFor = (want: number, n: number) => Math.max(1, Math.min(COLUMN_CHOICES.includes(want as 1) ? want : START_COLS, n));

/** How many cards the last row has when it is not full; 0 when it is full (or there are no cards). */
export const lastRowCount = (n: number, want: number) => (n > 0 ? n % colsFor(want, n) : 0);

/** How far right the last row's cards move (CSS px) so they sit `place`: from the left (0), centred under the rows
    above, or against the right edge. `track` is one column's width. */
export function lastRowShift(n: number, want: number, place: string, track: number) {
  const r = lastRowCount(n, want);
  if (!r || place === "left") return 0;
  const empty = colsFor(want, n) - r;
  return place === "middle" ? (empty * track) / 2 : place === "right" ? empty * track : 0;
}

export const asLastRow = (v: unknown): LastRow => (LAST_ROW_CHOICES.includes(v as LastRow) ? (v as LastRow) : START_LAST_ROW);

/** Sets a Slate's columns or last row: one undo step; nothing when it is already so. */
export function setSlateLayout(editor: Editor, id: TLShapeId, patch: { cols?: number; lastRow?: LastRow }) {
  const cur = editor.getShape(id);
  if (!cur) return;
  const p = cur.props as { cols?: number; lastRow?: string };
  if ((patch.cols === undefined || patch.cols === p.cols) && (patch.lastRow === undefined || patch.lastRow === p.lastRow)) return;
  editor.markHistoryStoppingPoint("slate columns");
  editor.updateShape({ id, type: cur.type, props: patch } as Parameters<Editor["updateShape"]>[0]);
}
