import type { Editor, TLShape, TLShapeId, TLShapePartial } from "tldraw";
import { readGauntletDay } from "calendarkit/src/data/gauntletDay";

import { isIsoDay } from "./pageDay";

// GT-56 (owner, 2026-12-14, answer (a)): a picture keeps no day, so a page
// holding only an NBA Cup table pasted from CalendarKit was dated by the day
// it was saved. CalendarKit's "Copy as image" of the Cup table now also puts
// the table's day on the clipboard (CK-76, a format only the gauntlet reads).
// Here, the picture that paste makes keeps that day in its meta (`day`), and
// the page's day counts it like a Slate (pageDay.ts widgetDays; Slates and
// Bets still win). Copy / paste, duplicate and Saved boards keep it: it is
// part of the shape.

/** How long after a paste its picture may show up (tldraw reads the picture first, then makes it). */
const PASTE_WINDOW_MS = 10_000;

interface Paste {
  /** When the paste began. */
  readonly at: number;
  /** The day on the clipboard: undefined while it is still being read, null for none. */
  day: string | null | undefined;
  /** The picture the paste made, once it is made. */
  picture: TLShapeId | null;
}

const pastes = new WeakMap<Editor, Paste>();

const fresh = (p: Paste | undefined): p is Paste => !!p && Date.now() - p.at < PASTE_WINDOW_MS;

/** Puts the day on the paste's picture (part of the paste's undo step). */
function stamp(editor: Editor, paste: Paste): void {
  if (!paste.picture || !paste.day) return;
  const shape = editor.getShape(paste.picture);
  if (shape && shape.meta?.day !== paste.day) editor.updateShape({ id: shape.id, type: shape.type, meta: { ...shape.meta, day: paste.day } } as TLShapePartial);
}

/**
 * A paste began (tldraw's onClipboardPasteRaw): reads the clipboard's day, if any. `items`: what the menu's
 * Paste already read; a keyboard paste reads it here (the paste event's own data never carries this format).
 */
export function pictureDayPaste(editor: Editor, items?: readonly ClipboardItem[]): void {
  const paste: Paste = { at: Date.now(), day: undefined, picture: null };
  pastes.set(editor, paste);
  const read = items ? Promise.resolve(items) : (navigator.clipboard?.read?.() ?? Promise.resolve([]));
  read
    .then((list) => readGauntletDay(list))
    .then(
      (entry) => {
        paste.day = entry && isIsoDay(entry.day) ? entry.day : null;
      },
      () => {
        paste.day = null;
      },
    )
    .then(() => {
      if (pastes.get(editor) === paste && fresh(paste)) stamp(editor, paste);
    });
}

/** The first picture made after a paste gets the paste's day (now, or when the day is read). */
export function keepPictureDays(editor: Editor): () => void {
  const before = editor.sideEffects.registerBeforeCreateHandler("shape", (shape: TLShape, source) => {
    if (source !== "user" || shape.type !== "image") return shape;
    const paste = pastes.get(editor);
    if (!fresh(paste) || paste.picture) return shape;
    paste.picture = shape.id;
    if (!paste.day || isIsoDay(shape.meta?.day)) return shape;
    return { ...shape, meta: { ...shape.meta, day: paste.day } };
  });
  return () => {
    before();
    pastes.delete(editor);
  };
}
