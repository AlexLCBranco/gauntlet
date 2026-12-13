import { type Editor, type TLPageId, type TLRecord, type TLStoreSnapshot } from "tldraw";

import { SCHEDULE_URL } from "../archive/archive";
import { newBundleKey, putBundle } from "../archive/store";
import { readWhiteboardBoard, writeWhiteboardBoard } from "../boards/boardkit";
import { registryChanged } from "../boards/registry";
import { readWhiteboardMap, writeWhiteboardMap } from "../maps/linkkit";
import { mapListChanged } from "../maps/mapList";
import { tellPageNote } from "../pages/dayLink";
import { SLATE_TYPE } from "../slate/SlateShape";
import { placingLive } from "../widgets/copies";
import type { LibraryFile } from "./format";
import { withMarks, type MarksFile } from "./marks";
import { withSlateFallback } from "./open";
import { readCopy, readMarks, readPicture } from "./shelf";

// GT-32 step 4: "Put back in the whiteboard". The "Saved boards" page sends
// the whiteboard to "/?putback=<file>"; the whiteboard (this tab, the only
// place its pages live) adds the saved board as a page again, alive: the
// last page of the list, with the copy's own ids (so the library goes on
// writing the same copy), its marks as ordinary drawings, and what its
// widgets need that the browser no longer has: a board or map deleted since
// (the copy's own, same id), a picture (from gauntlet-images), an NBA
// night the live schedule no longer has (drawn from the copy). A page still
// in the whiteboard is only shown: nothing is added twice.

export const PUT_BACK_PARAM = "putback";

const done = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

/** Writes the copy's pictures tldraw's own store lacks (its "assets" store, by asset id). */
async function putPictures(docDb: string, pictures: Readonly<Record<string, string>>): Promise<number> {
  const wanted = Object.entries(pictures);
  if (!wanted.length) return 0;
  const db = await done(indexedDB.open(docDb));
  let missing = 0;
  try {
    if (!db.objectStoreNames.contains("assets")) return wanted.length;
    for (const [assetId, name] of wanted) {
      const have = await done(db.transaction("assets").objectStore("assets").get(assetId));
      if (have instanceof Blob) continue;
      const blob = await readPicture(name);
      if (!blob) {
        missing += 1;
        continue;
      }
      const tx = db.transaction("assets", "readwrite");
      tx.objectStore("assets").put(blob, assetId);
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }
  } finally {
    db.close();
  }
  return missing;
}

/** The boards and maps of the copy that Boardkit and Linkkit no longer have, written back with their own ids. */
function putWidgetData(copy: LibraryFile): void {
  let boards = 0;
  for (const [id, { name, board }] of Object.entries(copy.boards)) {
    if (readWhiteboardBoard(id as never)) continue;
    if (!writeWhiteboardBoard(name, board as never, id as never)) throw new Error("BoardKit couldn't store this board's boards (the browser's storage may be full).");
    boards += 1;
  }
  if (boards) registryChanged();
  let maps = 0;
  for (const [id, map] of Object.entries(copy.maps)) {
    if (readWhiteboardMap(id)) continue;
    if (!writeWhiteboardMap(map as never)) throw new Error("LinkKit couldn't store this board's maps (the browser's storage may be full).");
    maps += 1;
  }
  if (maps) mapListChanged();
}

/** The copy's NBA Slates, those whose night the live schedule no longer has drawn from the copy (kept in this browser). */
async function slatesFromCopy(copy: LibraryFile, shapes: readonly { type: string; props: unknown; meta: unknown }[]) {
  if (!copy.slate || !shapes.some((s) => s.type === SLATE_TYPE)) return [...shapes];
  let live: unknown = null;
  try {
    const r = await fetch(SCHEDULE_URL);
    if (r.ok) live = await r.json();
  } catch {
    // Can't be read: those Slates draw from the copy.
  }
  const key = newBundleKey();
  const out = withSlateFallback(shapes, SLATE_TYPE, copy.slate, live, key, copy.savedAt);
  if (out.some((s, i) => s !== shapes[i])) await putBundle(key, copy.slate);
  return out;
}

/** Adds the saved board to the whiteboard as its last page and shows it. Returns what to tell the owner. */
export async function putBack(editor: Editor, docDb: string, copy: LibraryFile, marks: MarksFile | null): Promise<string> {
  const pageId = copy.pageId as TLPageId;
  if (editor.getPage(pageId)) {
    editor.setCurrentPage(pageId);
    return `"${copy.page}" is already in the whiteboard: here it is.`;
  }
  putWidgetData(copy);
  const missing = await putPictures(docDb, copy.pictures);
  const c = copy.content;
  const shapes = await slatesFromCopy(copy, c.shapes as { type: string; props: unknown; meta: unknown }[]);
  // A picture's record the whiteboard still has stays as it is.
  const assets = (c.assets as TLRecord[]).filter((a) => !editor.store.has(a.id));
  const records = withMarks([c.pageRecord, ...shapes, ...c.bindings, ...assets], marks) as TLRecord[];
  // Saved by an older gauntlet: brought up to today's records first.
  const migrated = editor.store.schema.migrateStoreSnapshot({ store: Object.fromEntries(records.map((r) => [r.id, r])), schema: c.schema } as unknown as TLStoreSnapshot);
  if (migrated.type !== "success") throw new Error("This saved board was made by a gauntlet this one can't read.");
  const all = Object.values(migrated.value) as TLRecord[];
  const pageRecord = all.find((r) => r.id === pageId) as unknown as { name: string; meta: Record<string, never> };
  editor.markHistoryStoppingPoint("put back");
  editor.run(() => {
    // The last page of the list (the newest): never one of the oldest that leave the whiteboard (step 5).
    // Its own meta (its day set by hand, the day it was made): never "made today" (GT-43, pageDayLive.ts keepMadeDays).
    editor.createPage({ id: pageId, name: pageRecord.name, meta: { made: null, ...pageRecord.meta } });
    placingLive(() => editor.store.put(all.filter((r) => r.typeName !== "page")));
  });
  editor.setCurrentPage(pageId);
  editor.zoomToFit({ animation: { duration: 0 } });
  return missing ? `"${copy.page}" is back in the whiteboard, but ${missing} of its pictures ${missing === 1 ? "is" : "are"} missing from the save folder.` : `"${copy.page}" is back in the whiteboard.`;
}

/**
 * Read once when the whiteboard has loaded: "/?putback=<file>" puts that
 * saved board back (the address loses it at once, so a reload doesn't do it
 * again). The outcome is a short note at the top.
 */
export function openPutBack(editor: Editor, docDb: string): void {
  let url: URL;
  try {
    url = new URL(location.href);
  } catch {
    return;
  }
  const file = url.searchParams.get(PUT_BACK_PARAM);
  if (file === null) return;
  url.searchParams.delete(PUT_BACK_PARAM);
  try {
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
  } catch {
    // The address stays; the put back still happens.
  }
  void (async () => {
    try {
      const copy = await readCopy(file);
      if (copy === "needs-permission") throw new Error("The browser needs your OK to read your save folder: open Saved boards and click \"Let this page read the folder\", then try again.");
      if (typeof copy === "string") throw new Error(copy);
      const marks = await readMarks(file, copy.pageId);
      tellPageNote(await putBack(editor, docDb, copy, typeof marks === "string" ? null : marks));
    } catch (error) {
      tellPageNote(`The board could not be put back. ${error instanceof Error ? error.message : ""}`.trim());
    }
    (window as unknown as { gauntletPutBackDone?: boolean }).gauntletPutBackDone = true;
  })();
}
