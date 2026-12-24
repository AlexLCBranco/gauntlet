import type { Editor, TLRecord, TLShapeId } from "tldraw";

import { undoingOrRedoing } from "../whiteboard/pageUndo";
import type { AnglePick } from "./angle";
import { ANGLE_TYPE, type AngleShape } from "./AngleShape";

const isAngle = (r: TLRecord): r is AngleShape => r.typeName === "shape" && r.type === ANGLE_TYPE;

/**
 * GT-111: an Angle card's bets are in bettracker whatever is undone here, so an undo or a redo (which puts the whole card
 * back as it was at some step) never changes its list of them. A copy of a card starts with none: they are the first
 * card's. One cut and pasted keeps its own. Returns a stop function.
 */
export function keepAngleBets(editor: Editor): () => void {
  /** The bets of the cards that left the page. */
  const left = new Map<TLShapeId, AnglePick[]>();
  const stops = [
    editor.sideEffects.registerBeforeChangeHandler("shape", (prev, next) =>
      undoingOrRedoing() && isAngle(prev) && isAngle(next) && prev.props.picks !== next.props.picks ? { ...next, props: { ...next.props, picks: prev.props.picks } } : next,
    ),
    editor.sideEffects.registerBeforeDeleteHandler("shape", (shape) => {
      if (isAngle(shape)) left.set(shape.id, shape.props.picks);
    }),
    editor.sideEffects.registerBeforeCreateHandler("shape", (shape, source) => {
      if (source !== "user" || !isAngle(shape)) return shape;
      let { picks } = shape.props;
      if (undoingOrRedoing()) picks = left.get(shape.id) ?? picks;
      else {
        const ids = new Set(picks.map((p) => p.id));
        if (ids.size && editor.store.allRecords().some((r) => isAngle(r) && r.id !== shape.id && r.props.picks.some((p) => ids.has(p.id)))) picks = [];
      }
      return picks === shape.props.picks ? shape : { ...shape, props: { ...shape.props, picks } };
    }),
  ];
  return () => stops.forEach((stop) => stop());
}
