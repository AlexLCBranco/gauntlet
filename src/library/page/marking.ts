import { type Editor, type TLRecord, type TLShape, type TLShapeId, type TLShapePartial } from "tldraw";

import { MARK_TYPES, marksFile, marksOf, type MarksFile } from "../marks";

// GT-32 step 3: "Add changes" on an opened saved board. While it is on, the
// board is not read-only, but only marks (pen, red marker, arrows, text) can
// be made, changed and deleted: the copy's own things can't be picked,
// edited, moved or deleted (store guards below, whatever the key or tool).
// A widget may still update its own look (its props and meta), as it does
// when only looked at. While marking, the copy's things are locked (tldraw's
// own "can't be picked, typed in or erased"), outside undo, and unlocked
// again on "Done"; the guards below hold whatever a key or tool tries.

export interface Marking {
  /** Turns marking on or off (off: read-only again, as when opened). */
  set(on: boolean): void;
  stop(): void;
}

/** Guards the copy (`copyIds`: its shapes and bindings) and calls `onMarks` with the marks after each change to them (by a person). */
export function startMarking(editor: Editor, pageId: string, copyIds: ReadonlySet<string>, onMarks: (marks: MarksFile) => void): Marking {
  let on = false;
  let locking = false;
  const isCopy = (id: string | null | undefined) => !!id && copyIds.has(id);
  const stops = [
    // The copy's things never move, turn, change place in the stack, lock or unlock, or fade.
    editor.sideEffects.registerBeforeChangeHandler("shape", (prev, next) => {
      if (!isCopy(prev.id)) return next;
      const { x, y, rotation, parentId, index, opacity } = prev;
      return { ...next, x, y, rotation, parentId, index, opacity, isLocked: locking ? next.isLocked : prev.isLocked } as TLShape;
    }),
    editor.sideEffects.registerBeforeDeleteHandler("shape", (shape) => (isCopy(shape.id) ? false : undefined)),
    editor.sideEffects.registerBeforeDeleteHandler("binding", (b) => (isCopy(b.id) ? false : undefined)),
    // While marking, nothing of the copy is picked or erased (they are locked; this holds for code too).
    editor.sideEffects.registerBeforeChangeHandler("instance_page_state", (_prev, next) => {
      if (!on) return next;
      const keep = (ids: TLShapeId[]) => ids.filter((id) => !isCopy(id));
      return { ...next, selectedShapeIds: keep(next.selectedShapeIds), erasingShapeIds: keep(next.erasingShapeIds) };
    }),
    // Only marks can be made (a pasted picture or widget is taken away again).
    editor.sideEffects.registerAfterCreateHandler("shape", (shape) => {
      const parentOk = shape.parentId === pageId || (!isCopy(shape.parentId) && editor.getShape(shape.parentId as TLShapeId));
      if (!MARK_TYPES.has(shape.type) || !parentOk) queueMicrotask(() => editor.getShape(shape.id) && editor.deleteShape(shape.id));
    }),
  ];

  // The copy's own lock, as it was saved (a thing locked on the whiteboard stays locked).
  const ownLock = new Map<string, boolean>();
  for (const id of copyIds) {
    const s = editor.getShape(id as TLShapeId);
    if (s) ownLock.set(id, s.isLocked);
  }
  const lockCopy = (lock: boolean) => {
    locking = true;
    try {
      editor.run(
        () => {
          const changes = [...ownLock].flatMap(([id, own]) => {
            const s = editor.getShape(id as TLShapeId);
            return s ? [{ id: s.id, type: s.type, isLocked: lock || own }] : [];
          });
          editor.updateShapes(changes as TLShapePartial[]);
        },
        { history: "ignore", ignoreShapeLock: true },
      );
    } finally {
      locking = false;
    }
  };

  let last = JSON.stringify(marksOf(editor.store.allRecords(), pageId, copyIds));
  const stopListen = editor.store.listen(
    () => {
      const marks = marksOf(editor.store.allRecords() as TLRecord[], pageId, copyIds);
      const text = JSON.stringify(marks);
      if (text === last) return;
      last = text;
      onMarks(marksFile(pageId, new Date().toISOString(), marks));
    },
    { scope: "document" },
  );

  return {
    set(next) {
      on = next;
      editor.selectNone();
      // tldraw changes nothing while read-only: lock after leaving it, unlock before going back.
      if (next) editor.updateInstanceState({ isReadonly: false });
      lockCopy(next);
      if (!next) editor.updateInstanceState({ isReadonly: true });
      editor.setCurrentTool("select");
    },
    stop() {
      stopListen();
      for (const s of stops) s();
    },
  };
}
