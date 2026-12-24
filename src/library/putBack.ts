import { type Editor, type TLPageId, type TLRecord, type TLStoreSnapshot } from "tldraw";

import { SCHEDULE_URL } from "../archive/archive";
import { newBundleKey, putBundle } from "../archive/store";
import { readWhiteboardBoard, writeWhiteboardBoard } from "../boards/boardkit";
import { registryChanged } from "../boards/registry";
import { readWhiteboardMap, writeWhiteboardMap } from "../maps/linkkit";
import { mapListChanged } from "../maps/mapList";
import { SLATE_TYPE } from "../slate/SlateShape";
import { placingLive } from "../widgets/copies";
import type { LibraryFile } from "./format";
import { withMarks, type MarksFile } from "./marks";
import { withSlateFallback } from "./open";
import { readPicture } from "./shelf";

// GT-32 step 4, GT-50: "Send to whiteboard". Saved boards leaves a request
// (sends.ts) and stays where it is; the whiteboard (the only place its pages
// live) takes it in (sendsLive.ts) and adds the saved board as a page again, alive: the
// last page of the list, with the copy's own ids (so the library goes on
// writing the same copy), its marks as ordinary drawings, and what its
// widgets need that the browser no longer has: a board or map deleted since
// (the copy's own, same id), a picture (from gauntlet-images), an NBA
// night the live schedule no longer has (drawn from the copy). A page still
// in the whiteboard is only shown: nothing is added twice.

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

/**
 * Adds the saved board to the whiteboard as its last page (shown when `show`). Returns what to tell the owner, and
 * whether it was added (false: it was there already).
 */
export async function putBack(editor: Editor, docDb: string, copy: LibraryFile, marks: MarksFile | null, show = true): Promise<{ text: string; added: boolean }> {
  const pageId = copy.pageId as TLPageId;
  if (editor.getPage(pageId)) {
    if (show) editor.setCurrentPage(pageId);
    return { text: `"${copy.page}" is already in the whiteboard.`, added: false };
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
    // Its place among the pages is a new one (GT-107, `came`: src/pages/movePages.ts).
    const { came: _came, ...meta } = pageRecord.meta;
    editor.createPage({ id: pageId, name: pageRecord.name, meta: { made: null, ...meta } });
    placingLive(() => editor.store.put(all.filter((r) => r.typeName !== "page")));
  });
  if (show) {
    editor.setCurrentPage(pageId);
    editor.zoomToFit({ animation: { duration: 0 } });
  }
  const text = missing ? `"${copy.page}" is back in the whiteboard, but ${missing} of its pictures ${missing === 1 ? "is" : "are"} missing from the save folder.` : `"${copy.page}" is back in the whiteboard.`;
  return { text, added: true };
}

