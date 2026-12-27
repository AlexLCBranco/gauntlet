// GT-141: undo steps for things that are kept outside the whiteboard (the owner's statuses of players, in this browser's
// storage). A file of its own, so that what makes such a step does not load the undo of boards and maps (pageUndo.ts).

export interface OwnStep {
  /** False: there was nothing left to put back. */
  readonly undo: () => boolean;
  readonly redo: () => boolean;
}
export interface OwnStepKeeper {
  readonly add: (step: OwnStep) => void;
  readonly undo: (step: OwnStep) => void;
}
let keeper: OwnStepKeeper | null = null;

/** pageUndo.ts takes the steps while a whiteboard is open. Returns its stop. */
export function keepOwnSteps(k: OwnStepKeeper): () => void {
  keeper = k;
  return () => {
    if (keeper === k) keeper = null;
  };
}
/** Tells the page's undo about something just done. */
export const addOwnStep = (step: OwnStep) => keeper?.add(step);
/** Undoes this step, also when other things were done after it; nothing if it is undone already. */
export const undoOwnStep = (step: OwnStep) => keeper?.undo(step);
