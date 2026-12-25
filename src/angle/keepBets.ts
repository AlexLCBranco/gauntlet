import type { Editor, TLRecord, TLShapeId } from "tldraw";

import { undoingOrRedoing } from "../whiteboard/pageUndo";
import { ANGLE_TYPE, type AngleShape } from "./AngleShape";

type Props = AngleShape["props"];
const kept = ({ picks, held, final }: Props) => ({ picks, held, final });
const same = (a: Props, b: Props) => a.picks === b.picks && a.held === b.held && a.final === b.final;
const isAngle = (r: TLRecord): r is AngleShape => r.typeName === "shape" && r.type === ANGLE_TYPE;

/**
 * GT-111: an Angle card's bets are in bettracker whatever is undone here, so an undo or a redo (which puts the whole card
 * back as it was at some step) never changes its list of them. A copy of a card starts with none: they are the first
 * card's. One cut and pasted keeps its own. The same for the answer those bets were told, and the final score (GT-113).
 * Returns a stop function.
 */
export function keepAngleBets(editor: Editor): () => void {
  /** What the cards that left the page had. */
  const left = new Map<TLShapeId, ReturnType<typeof kept>>();
  const stops = [
    editor.sideEffects.registerBeforeChangeHandler("shape", (prev, next) =>
      undoingOrRedoing() && isAngle(prev) && isAngle(next) && !same(prev.props, next.props) ? { ...next, props: { ...next.props, ...kept(prev.props) } } : next,
    ),
    editor.sideEffects.registerBeforeDeleteHandler("shape", (shape) => {
      if (isAngle(shape)) left.set(shape.id, kept(shape.props));
    }),
    editor.sideEffects.registerBeforeCreateHandler("shape", (shape, source) => {
      if (source !== "user" || !isAngle(shape)) return shape;
      if (undoingOrRedoing()) {
        const had = left.get(shape.id);
        return had ? { ...shape, props: { ...shape.props, ...had } } : shape;
      }
      const ids = new Set(shape.props.picks.map((p) => p.id));
      const copy = ids.size && editor.store.allRecords().some((r) => isAngle(r) && r.id !== shape.id && r.props.picks.some((p) => ids.has(p.id)));
      return copy ? { ...shape, props: { ...shape.props, picks: [] } } : shape;
    }),
  ];
  return () => stops.forEach((stop) => stop());
}
