import type { Editor, TLPageId } from "tldraw";

import { backupFolder, FOLDER_CHANGED } from "../backup/folder";
import { tellPageNote } from "../pages/dayLink";
import { copyUpToDate, libraryFileName } from "./format";
import { gather, keepEntry, readNote } from "./library";
import { listedDay } from "./list";
import { putBack } from "./putBack";
import { readSends, SEND_NOTE, SENDS_KEY, WHITEBOARD_PAGES, WHITEBOARD_TAB, withSendsLock, writeSends, type SendNote, type SendRequest } from "./sends";
import { readCopy, readMarks } from "./shelf";

// GT-50 on the whiteboard: takes in what Saved boards sends (sends.ts), now
// and whenever a new request arrives, and tells every tab which pages it has.

function writePages(editor: Editor): void {
  try {
    localStorage.setItem(WHITEBOARD_PAGES, JSON.stringify(editor.getPages().map((p) => p.id)));
  } catch {
    // Storage full: Saved boards goes by what it asked for.
  }
}

function writeNote(note: SendNote): void {
  try {
    localStorage.setItem(SEND_NOTE, JSON.stringify(note));
  } catch {
    // Storage full: the whiteboard's own note says it.
  }
}

/** "wait": the save folder can't be read yet; the request stays for later. */
async function take(editor: Editor, docDb: string, r: SendRequest): Promise<SendNote | "wait"> {
  const pageId = r.pageId as TLPageId;
  const base = { file: r.file, want: r.want, at: Date.now() };
  if (r.want === "out") {
    const page = editor.getPage(pageId);
    if (!page) return { ...base, state: "done", text: "It is not in the whiteboard." };
    const note = readNote();
    if (!copyUpToDate(note?.pages[pageId], gather(editor, pageId)?.print)) {
      return { ...base, state: "failed", text: `"${page.name}" was changed in the whiteboard, so it stays there.` };
    }
    // Not an undo step of the whiteboard: Saved boards' Undo put it there.
    editor.run(() => editor.deletePage(pageId), { history: "ignore", ignoreShapeLock: true });
    return { ...base, state: "done", text: `"${page.name}" is out of the whiteboard again.` };
  }
  const copy = await readCopy(r.file);
  if (copy === "needs-permission") return "wait";
  if (typeof copy === "string") return { ...base, state: "failed", text: copy };
  const marks = await readMarks(r.file, copy.pageId);
  // A tab in the back shows it, ready for "Go to whiteboard"; the one you are looking at stays as it is.
  const { text, added } = await putBack(editor, docDb, copy, typeof marks === "string" ? null : marks, document.hidden && !r.along);
  if (added) {
    // Its copy stays its copy until the page is changed (format.ts `arrived`).
    const folder = await backupFolder();
    const g = gather(editor, pageId);
    if (folder && g) {
      const had = readNote();
      const entry = had?.folder === folder.name ? had.pages[pageId] : undefined;
      keepEntry(folder.name, pageId, { ...(entry ?? { file: libraryFileName(pageId), savedAt: copy.savedAt, print: copy.print, checked: true, day: listedDay(copy) }), arrived: g.print });
    }
  }
  if (!r.along) tellPageNote(text);
  return { ...base, state: "done", text };
}

/** Takes in the waiting requests now and whenever new ones arrive. Returns a stop function. */
export function keepSends(editor: Editor, docDb: string): () => void {
  try {
    window.name = WHITEBOARD_TAB;
  } catch {
    // "Go to whiteboard" opens a new tab instead.
  }
  let stopped = false;
  let busy: Promise<void> | null = null;
  let again = false;

  const run = async () => {
    do {
      again = false;
      await withSendsLock(async () => {
        while (!stopped) {
          const r = readSends()[0];
          if (!r) break;
          let note: SendNote | "wait";
          try {
            note = await take(editor, docDb, r);
          } catch (error) {
            note = { file: r.file, want: r.want, at: Date.now(), state: "failed", text: `It could not be sent to the whiteboard. ${error instanceof Error ? error.message : ""}`.trim() };
          }
          if (note === "wait") break;
          writeSends(readSends().filter((x) => !(x.pageId === r.pageId && x.at === r.at)));
          writeNote(note);
        }
      });
    } while (again && !stopped);
  };
  const takeNow = (): Promise<void> => {
    if (busy) {
      again = true;
      return busy;
    }
    busy = run().finally(() => {
      busy = null;
    });
    return busy;
  };

  writePages(editor);
  const stopPages = editor.store.listen(
    ({ changes }) => {
      const touched = [...Object.values(changes.added), ...Object.values(changes.removed)].some((r) => r.typeName === "page");
      if (touched) writePages(editor);
    },
    { scope: "document" },
  );
  const onStorage = (e: StorageEvent) => {
    if (e.key === SENDS_KEY && e.newValue) void takeNow();
  };
  // The save folder may be read now: a request that waited for it is taken in.
  const onFolder = () => void takeNow();
  window.addEventListener("storage", onStorage);
  window.addEventListener(FOLDER_CHANGED, onFolder);
  void takeNow();
  (window as unknown as { gauntletSends?: unknown }).gauntletSends = { takeNow };
  return () => {
    stopped = true;
    stopPages();
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(FOLDER_CHANGED, onFolder);
  };
}
