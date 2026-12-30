import type { Editor, TLAsset, TLBinding, TLPageId, TLRecord, TLShape } from "tldraw";

import { liveBundle } from "../archive/archive";
import { frozenMark, type SlateBundle } from "../archive/format";
import { BETS_TYPE } from "../bets/BetsShape";
import { dayNow } from "../bets/betsData";
import { keptDay } from "../bets/betsDay";
import { keptLadder } from "../bets/ladder";
import { ladderNow } from "../bets/ladderData";
import { LADDER_TYPE } from "../bets/LadderShape";
import { readWhiteboardBoard } from "../boards/boardkit";
import { BOARD_TYPE } from "../boards/BoardShape";
import { backupFolder, FOLDER_CHANGED, locked, permission, picturesDir, writeFile, type Folder } from "../backup/folder";
import { fingerprint } from "../backup/policy";
import { onSiteChange } from "../backup/save";
import { pictureName } from "../backup/snapshot";
import { linkedMaps, readWhiteboardMap } from "../maps/linkkit";
import { MAP_TYPE } from "../maps/MapShape";
import { SLATE_TYPE } from "../slate/SlateShape";
import { tellPageNote } from "../pages/dayLink";
import { madeFrom } from "../pages/extras";
import { localDay, type DayFrom } from "../pages/pageDay";
import { pageDayOf } from "../pages/pageDayLive";
import { byArrival } from "../pages/pageOrder";
import { drawThumb, thumbName } from "./thumb";
import { KEEP_CHANGED, KEEP_KEY, MOVE_PAGE_EVENT, pagesToLeave, readKeep, together } from "./keep";
import { listedDay } from "./list";
import { copyProblem, copyUpToDate, LIBRARY_DIR, LIBRARY_FORMAT, LIBRARY_NOTE, LIBRARY_VERSION, libraryFileName, printText, type LibraryEntry, type LibraryFile, type LibraryNote } from "./format";

// GT-32 step 1: every page saves itself to the library (format.ts says what
// a copy holds and why). A page is written again when it changed: its own
// records (any tab), or a board, map, Bets day or ladder shown on it. Each copy is
// read back from the folder at once and checked whole; this browser keeps
// the outcome (localStorage LIBRARY_NOTE). Nothing is written without a
// picked save folder the browser lets this page write to: the save status
// already says so, and the pages stay marked as changed until it can.

/** How long after the last change the library is written. */
export const LIBRARY_DELAY_MS = 20_000;
/** The first look after the whiteboard opens (every page without a checked copy is written then). */
const FIRST_MS = 8_000;
/** The NBA Slates' nights are fetched again at most this often (Vercel requests are a budget). */
const BUNDLE_TTL_MS = 30 * 60_000;

const isPageId = (id: unknown): id is TLPageId => typeof id === "string" && id.startsWith("page:");

export function readNote(): LibraryNote | null {
  try {
    return JSON.parse(localStorage.getItem(LIBRARY_NOTE) ?? "null") as LibraryNote | null;
  } catch {
    return null;
  }
}

export function keepEntry(folder: string, pageId: string, entry: LibraryEntry): void {
  const before = readNote();
  const pages = before?.folder === folder ? before.pages : {};
  try {
    localStorage.setItem(LIBRARY_NOTE, JSON.stringify({ folder, pages: { ...pages, [pageId]: entry } } satisfies LibraryNote));
  } catch {
    // Storage full: the copy is in the folder all the same; it is checked again next time.
  }
  window.dispatchEvent(new Event(LIBRARY_CHANGED));
}

/** Waits until the browser is free (between two pages moving: drawing goes first). */
const idle = () =>
  new Promise<void>((resolve) => {
    if (typeof requestIdleCallback === "function") requestIdleCallback(() => resolve(), { timeout: 500 });
    else setTimeout(resolve, 16);
  });

/** Sent on this page when a copy was written (or failed). */
export const LIBRARY_CHANGED = "gauntlet:library-changed";

/** The page a record is on (a removed shape: through its parent), or null. */
function pageOf(editor: Editor, rec: TLRecord): TLPageId | null {
  if (rec.typeName === "page") return rec.id;
  if (rec.typeName === "shape") {
    if (isPageId(rec.parentId)) return rec.parentId;
    const parent = editor.getShape(rec.parentId as TLShape["id"]);
    return parent ? (editor.getAncestorPageId(parent) ?? null) : null;
  }
  if (rec.typeName === "binding") {
    const from = editor.getShape((rec as TLBinding).fromId);
    return from ? (editor.getAncestorPageId(from) ?? null) : null;
  }
  return null;
}

interface Gathered {
  readonly print: string;
  readonly page: string;
  readonly pageRecord: TLRecord;
  readonly shapes: TLShape[];
  readonly bindings: TLBinding[];
  readonly assets: TLAsset[];
  readonly boards: Record<string, { name: string; board: unknown }>;
  readonly maps: Record<string, unknown>;
  readonly bets: Record<string, unknown>;
  readonly slateDates: string[];
  /** The page's day (GT-43); "saved": the day it is saved on. */
  readonly day: { readonly day: string; readonly from: DayFrom };
}

/** A page's records and its widgets' data as they are now (no fetch, no picture read). */
export function gather(editor: Editor, pageId: TLPageId): Gathered | null {
  const pageRecord = editor.getPage(pageId);
  if (!pageRecord) return null;
  const ids = editor.getPageShapeIds(pageId);
  const shapes = [...ids].map((id) => editor.getShape(id)).filter((s): s is TLShape => !!s);
  const bindings = (editor.store.allRecords().filter((r) => r.typeName === "binding") as TLBinding[]).filter((b) => ids.has(b.fromId) || ids.has(b.toId));
  const assetIds = new Set(shapes.map((s) => (s.props as { assetId?: string | null }).assetId).filter((a): a is string => !!a));
  const assets = [...assetIds].map((id) => editor.getAsset(id as TLAsset["id"])).filter((a): a is TLAsset => !!a);
  const boards: Record<string, { name: string; board: unknown }> = {};
  const maps: Record<string, unknown> = {};
  const bets: Record<string, unknown> = {};
  const slateDates = new Set<string>();
  const links = linkedMaps();
  const keepMap = (id: string) => {
    if (maps[id]) return;
    const m = readWhiteboardMap(id);
    if (m) maps[id] = m;
  };
  for (const s of shapes) {
    if (s.type === BOARD_TYPE) {
      const id = (s.props as { boardId: string }).boardId;
      if (!boards[id]) {
        const rec = readWhiteboardBoard(id as never);
        if (rec) boards[id] = { name: rec.name, board: rec.board };
      }
      if (links[id]) keepMap(links[id]);
    } else if (s.type === MAP_TYPE) keepMap((s.props as { mapId: string }).mapId);
    else if (s.type === SLATE_TYPE && !frozenMark(s.meta)?.bundle) slateDates.add((s.props as { date: string }).date);
    else if (s.type === BETS_TYPE) {
      const date = (s.props as { date: string }).date;
      const answer = bets[date] ?? dayNow(date) ?? keptDay(date);
      if (answer && typeof answer === "object") bets[date] = answer;
    } else if (s.type === LADDER_TYPE) {
      // GT-79: a ladder's rungs, beside the days
      const id = (s.props as { ladder: string }).ladder;
      const answer = ladderNow(id) ?? keptLadder(id);
      if (answer && typeof answer === "object") bets[`ladder:${id}`] = answer;
    }
  }
  const day = pageDayOf(editor, pageId) ?? { day: localDay(new Date()), from: "saved" as const };
  const print = fingerprint(printText({ page: pageRecord.name, shapes, bindings, assets, boards, maps, bets, day: day.from === "saved" ? null : `${day.from}:${day.day}` }));
  return { print, page: pageRecord.name, pageRecord, shapes, bindings, assets, boards, maps, bets, slateDates: [...slateDates].sort(), day };
}

/** GT-44: what a page looks like (its shapes and pictures), to tell when its picture must be made again. */
function shotPrint(g: Gathered): string {
  return fingerprint(printText({ page: "", shapes: g.shapes, bindings: [], assets: g.assets, boards: null, maps: null, bets: null }));
}

const bundles = new Map<string, { at: number; bundle: Promise<SlateBundle | null> }>();
/** The NBA Slates' nights (schedule, odds and finals, notes), fetched at most every 30 min per set of nights. */
function slateBundle(dates: readonly string[]): Promise<SlateBundle | null> {
  if (!dates.length) return Promise.resolve(null);
  const key = dates.join(",");
  const had = bundles.get(key);
  if (had && Date.now() - had.at < BUNDLE_TTL_MS) return had.bundle;
  const bundle = liveBundle(new Set(dates)).catch((error) => {
    console.warn("Gauntlet: a Slate's night could not be read for the library", error);
    bundles.delete(key);
    return null;
  });
  bundles.set(key, { at: Date.now(), bundle });
  return bundle;
}

const done = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

/** The pictures tldraw keeps for these assets (its "assets" store), by asset id. */
async function storedPictures(docDb: string, assetIds: readonly string[]): Promise<Map<string, Blob>> {
  const out = new Map<string, Blob>();
  if (!assetIds.length) return out;
  const db = await done(indexedDB.open(docDb));
  try {
    if (!db.objectStoreNames.contains("assets")) return out;
    const store = db.transaction("assets").objectStore("assets");
    for (const id of assetIds) {
      const blob = (await done(store.get(id))) as Blob | undefined;
      if (blob instanceof Blob) out.set(id, blob);
    }
  } finally {
    db.close();
  }
  return out;
}

/** A page's copy, ready to write: the file, and each picture file it names (by name). */
export async function buildCopy(g: Gathered, pageId: string, docDb: string, now: Date, editorSchema: unknown): Promise<{ file: LibraryFile; blobs: Map<string, Blob> }> {
  const stored = storedPictures(
    docDb,
    g.assets.filter((a) => String((a.props as { src?: string | null }).src ?? "").startsWith("asset:")).map((a) => a.id),
  );
  const [blobsById, slate] = await Promise.all([stored, slateBundle(g.slateDates)]);
  const pictures: Record<string, string> = {};
  const blobs = new Map<string, Blob>();
  for (const [assetId, blob] of blobsById) {
    // Named as the whole-site saves name it (src/backup/snapshot.ts), so the folder holds each picture once.
    const { name } = await pictureName(blob, `${docDb}\0assets\0${JSON.stringify(assetId)}`);
    pictures[assetId] = name;
    blobs.set(name, blob);
  }
  const file: LibraryFile = {
    format: LIBRARY_FORMAT,
    version: LIBRARY_VERSION,
    savedAt: now.toISOString(),
    site: location.origin,
    pageId,
    page: g.page,
    day: g.day.from === "saved" ? localDay(now) : g.day.day,
    dayFrom: g.day.from,
    print: g.print,
    content: { pageRecord: g.pageRecord, shapes: g.shapes, bindings: g.bindings, assets: g.assets, schema: editorSchema },
    pictures,
    images: [...blobs.keys()].sort(),
    boards: g.boards,
    maps: g.maps,
    slate,
    bets: g.bets,
  };
  return { file, blobs };
}

async function libraryDir(folder: Folder): Promise<Folder> {
  return (await folder.getDirectoryHandle(LIBRARY_DIR, { create: true })) as Folder;
}

/** Writes a copy (its new pictures first), reads it back and checks it is whole. Returns the problem, or null. */
async function writeAndCheck(folder: Folder, file: LibraryFile, blobs: ReadonlyMap<string, Blob>): Promise<string | null> {
  return locked(async () => {
    const pics = (await picturesDir(folder, true))!;
    for (const [name, blob] of blobs) {
      try {
        if ((await (await pics.getFileHandle(name)).getFile()).size === blob.size) continue;
      } catch {
        // Not there yet: written below.
      }
      await writeFile(pics, name, blob);
    }
    const dir = await libraryDir(folder);
    const name = libraryFileName(file.pageId);
    await writeFile(dir, name, JSON.stringify(file));
    // Read back from the folder, never from memory.
    const text = await (await (await dir.getFileHandle(name)).getFile()).text();
    const sizes = new Map<string, number>();
    for (const n of file.images) {
      try {
        sizes.set(n, (await (await pics.getFileHandle(n)).getFile()).size);
      } catch {
        // Missing: copyProblem says so.
      }
    }
    return copyProblem(text, { pageId: file.pageId, savedAt: file.savedAt, print: file.print, shapes: file.content.shapes.length, pictures: new Map([...blobs].map(([n, b]) => [n, b.size])) }, sizes);
  });
}

export interface PassResult {
  /** Pages written and found whole. */
  readonly written: string[];
  /** Pages written but not whole, or not written (an error): their problem. */
  readonly failed: Record<string, string>;
  /** "no-folder" / "needs-permission": nothing was written. */
  readonly skipped?: "no-folder" | "needs-permission";
}

/**
 * Keeps the library up to date while the whiteboard is open. `docDb` is
 * tldraw's database (where its pictures are). Returns a stop function.
 */
export function keepLibrary(editor: Editor, docDb: string): () => void {
  const changed = new Set<TLPageId>(editor.getPageStates().map((p) => p.pageId));
  let widgetsChanged = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<PassResult> | null = null;
  let stopped = false;
  let waitingForFolder = false;

  const schedule = (ms = LIBRARY_DELAY_MS) => {
    clearTimeout(timer);
    if (!stopped) timer = setTimeout(() => void pass(), ms);
  };

  const stopListen = editor.store.listen(
    ({ changes }) => {
      const recs = [...Object.values(changes.added), ...Object.values(changes.updated).map(([, to]) => to), ...Object.values(changes.removed)];
      let any = false;
      for (const r of recs) {
        if (r.typeName !== "shape" && r.typeName !== "page" && r.typeName !== "binding") continue;
        const p = pageOf(editor, r) ?? editor.getCurrentPageId();
        changed.add(p);
        any = true;
      }
      if (any) schedule();
    },
    { scope: "document" },
  );
  // Boards, maps and Bets days live in the apps' own storage: any change there may change a page that shows them.
  const stopSite = onSiteChange(() => {
    widgetsChanged = true;
    schedule();
  });

  async function run(): Promise<PassResult> {
    const written: string[] = [];
    const failed: Record<string, string> = {};
    const folder = await backupFolder();
    if (!folder) return { written, failed, skipped: "no-folder" };
    if ((await permission(folder)) !== "granted") return { written, failed, skipped: "needs-permission" };
    const pages = editor.getPages().map((p) => p.id);
    const todo = pages.filter((p) => changed.has(p));
    if (widgetsChanged) {
      for (const p of pages) {
        if (todo.includes(p)) continue;
        for (const id of editor.getPageShapeIds(p)) {
          const t = editor.getShape(id)?.type;
          if (t === BOARD_TYPE || t === MAP_TYPE || t === BETS_TYPE || t === LADDER_TYPE) {
            todo.push(p);
            break;
          }
        }
      }
    }
    widgetsChanged = false;
    for (const p of todo) changed.delete(p);
    for (const pageId of todo) {
      if (stopped) break;
      const g = gather(editor, pageId);
      if (!g) continue;
      const had = readNote();
      const entry = had?.folder === folder.name ? had.pages[pageId] : undefined;
      if (copyUpToDate(entry, g.print)) continue;
      try {
        const { file, blobs } = await buildCopy(g, pageId, docDb, new Date(), editor.store.schema.serialize());
        const problem = await writeAndCheck(folder, file, blobs);
        keepEntry(folder.name, pageId, { file: libraryFileName(pageId), savedAt: file.savedAt, print: file.print, checked: !problem, day: listedDay(file), ...(problem ? { problem } : {}), ...(entry?.shot ? { shot: entry.shot } : {}) });
        if (problem) failed[pageId] = problem;
        else {
          written.push(pageId);
          // GT-44: its picture, after the pass, only when the page looks different.
          const shot = shotPrint(g);
          if (shot !== entry?.shot) {
            const byName = new Map(blobs);
            const pics = new Map(Object.entries(file.pictures).flatMap(([id, name]) => (byName.has(name) ? [[id, byName.get(name)!] as const] : [])));
            pictureQueue.set(pageId, { folder: folder.name, shapes: g.shapes, pics, shot });
          }
        }
      } catch (error) {
        console.error("Gauntlet: a page could not be saved to the library", error);
        failed[pageId] = `The copy could not be written: ${error instanceof Error ? error.message : String(error)}`;
        keepEntry(folder.name, pageId, { file: libraryFileName(pageId), savedAt: entry?.savedAt ?? "", print: "", checked: false, problem: failed[pageId] });
      }
      // One page at a time, the whiteboard first.
      await new Promise((r) => setTimeout(r, 0));
    }
    // A page that failed is tried again on the next pass.
    for (const p of Object.keys(failed)) changed.add(p as TLPageId);
    if (!stopped) await moveOldPages(folder.name);
    if (pictureQueue.size) void makePictures(folder);
    return { written, failed };
  }

  const readyIn = (folderName: string, id: string) => {
    const note = readNote();
    const entry = note?.folder === folderName ? note.pages[id] : undefined;
    return copyUpToDate(entry, gather(editor, id as TLPageId)?.print);
  };
  /** Takes one page out (not an undo step: the page is in Saved boards, and "Send to whiteboard" brings it back). */
  const takeOut = (id: TLPageId) => editor.run(() => editor.deletePage(id), { history: "ignore", ignoreShapeLock: true });

  /**
   * Step 5, GT-51: pages past the newest N (7) leave the whiteboard, each only with a checked, up-to-date copy
   * (keep.ts). One page at a time, the whiteboard free between two (drawing never waits); one line at the end.
   */
  async function moveOldPages(folderName: string) {
    // the oldest are those that came first, wherever they are in the list now (GT-107)
    const pages = byArrival(editor.getPages().map((p) => ({ id: p.id, pinned: p.meta?.keep === true, came: p.meta?.came, with: madeFrom(p.meta) })));
    const { leave } = pagesToLeave(pages, readKeep(), editor.getCurrentPageId(), (id) => readyIn(folderName, id));
    const names: string[] = [];
    for (const id of leave as TLPageId[]) {
      if (stopped) break;
      // a day's board, its sport boards and its Extras in one go (GT-153, GT-163)
      const all = together(pages, id).flatMap((p) => editor.getPage(p.id) ?? []);
      // Changed, kept or shown since: it stays (looked at again on the next pass).
      if (!all.length || all.some((p) => p.meta?.keep === true || p.id === editor.getCurrentPageId() || !readyIn(folderName, p.id))) continue;
      for (const p of all) {
        takeOut(p.id);
        names.push(p.name);
      }
      await idle();
    }
    if (names.length) tellPageNote(names.length === 1 ? `"${names[0]}" moved to the Library.` : `${names.length} pages moved to the Library.`);
  }

  /**
   * GT-51: "Move to Saved boards" (the menu): the page leaves now, with Undo. A page whose copy is not checked and up
   * to date is saved and checked first; if that fails, it stays. GT-153, GT-163: a day's board, its sport boards and its Extras go together
   * (not one kept with "Keep this page").
   */
  async function moveNow(pageId: TLPageId): Promise<void> {
    const page = editor.getPage(pageId);
    if (!page) return;
    const ids = together(editor.getPages().map((p) => ({ id: p.id, with: madeFrom(p.meta), kept: p.meta?.keep === true })), pageId).flatMap((p) => (p.id === pageId || !p.kept ? [p.id] : []));
    const called = ids.map((id) => `"${editor.getPage(id)!.name}"`).join(", ").replace(/", "(?!.*", ")/, '" and "');
    const one = ids.length === 1;
    if (editor.getPages().length === ids.length) return tellPageNote(one ? "This is the only page, so it stays. Make another page first." : "There is no other page, so these stay. Make another page first.");
    const folder = await backupFolder();
    if (!folder) return tellPageNote("Pick a save folder first: click the save status, bottom right. Then try again.");
    if ((await permission(folder)) !== "granted") return tellPageNote("The browser needs your OK to use your save folder: click the save status, bottom right. Then try again.");
    const waiting = () => ids.find((id) => !readyIn(folder.name, id));
    if (waiting()) {
      tellPageNote(`Saving ${called} first…`);
      for (const id of ids) if (!readyIn(folder.name, id)) changed.add(id);
      await pass();
      if (ids.some((id) => !editor.getPage(id))) return;
      const bad = waiting();
      if (bad) {
        const problem = readNote()?.pages[bad]?.problem;
        return tellPageNote(`"${editor.getPage(bad)!.name}" could not be saved, so ${one ? "it stays" : "they all stay"} in the whiteboard.${problem ? ` ${problem}` : ""}`);
      }
    }
    const gathered = ids.flatMap((id) => gather(editor, id) ?? []);
    if (gathered.length !== ids.length) return;
    const records = gathered.flatMap((g) => {
      const pageRecord = g.pageRecord as typeof page;
      // As it was: its own meta (never "made today" when it comes back, pageDayLive.ts keepMadeDays).
      return [{ ...pageRecord, meta: { made: null, ...pageRecord.meta } }, ...g.shapes, ...g.bindings] as TLRecord[];
    });
    for (const id of ids) takeOut(id);
    tellPageNote(`${called} moved to the Library.`, {
      label: "Undo",
      run: () => {
        if (ids.some((id) => editor.getPage(id))) return;
        editor.run(() => editor.store.put(records), { history: "ignore", ignoreShapeLock: true });
        editor.setCurrentPage(pageId);
      },
    });
  }
  const onMove = (e: Event) => void moveNow((e as CustomEvent<string>).detail as TLPageId);
  window.addEventListener(MOVE_PAGE_EVENT, onMove);

  /** GT-44: pictures waiting to be made: one page at a time, after the save, never in its way. */
  const pictureQueue = new Map<string, { folder: string; shapes: readonly unknown[]; pics: Map<string, Blob>; shot: string }>();
  let picturing: Promise<void> | null = null;
  function makePictures(folder: Folder): Promise<void> {
    picturing ??= (async () => {
      try {
        while (pictureQueue.size && !stopped) {
          const [pageId, job] = pictureQueue.entries().next().value!;
          pictureQueue.delete(pageId);
          await new Promise((r) => setTimeout(r, 0));
          try {
            const blob = await drawThumb(job.shapes, job.pics);
            await locked(async () => writeFile(await libraryDir(folder), thumbName(libraryFileName(pageId)), blob));
            const note = readNote();
            const entry = note?.folder === job.folder ? note.pages[pageId] : undefined;
            if (entry) keepEntry(job.folder, pageId, { ...entry, shot: job.shot });
          } catch (error) {
            // No picture this time: Saved boards makes one when it shows the copy.
            console.warn("Gauntlet: a saved board's picture could not be made", error);
          }
        }
      } finally {
        picturing = null;
      }
    })();
    return picturing;
  }

  async function pass(): Promise<PassResult> {
    clearTimeout(timer);
    if (running) await running;
    running = run();
    try {
      const result = await running;
      waitingForFolder = !!result.skipped;
      return result;
    } finally {
      running = null;
    }
  }

  // A folder picked or reconnected: the pages waiting are written.
  // (Every folder write sends it too: only a pass that found no folder is redone.)
  const folderChanged = () => {
    if (waitingForFolder) schedule(2_000);
  };
  window.addEventListener(FOLDER_CHANGED, folderChanged);
  // The number of pages kept changed (here or in another tab): looked at soon.
  const keepChanged = (e: Event) => {
    if (e.type === KEEP_CHANGED || (e as StorageEvent).key === KEEP_KEY) schedule(2_000);
  };
  window.addEventListener(KEEP_CHANGED, keepChanged);
  window.addEventListener("storage", keepChanged);
  schedule(FIRST_MS);
  (window as unknown as { gauntletLibrary?: unknown }).gauntletLibrary = { saveNow: pass, moveNow, note: readNote, picturesDone: () => picturing ?? Promise.resolve() };
  return () => {
    stopped = true;
    clearTimeout(timer);
    stopListen();
    stopSite();
    window.removeEventListener(FOLDER_CHANGED, folderChanged);
    window.removeEventListener(KEEP_CHANGED, keepChanged);
    window.removeEventListener(MOVE_PAGE_EVENT, onMove);
    window.removeEventListener("storage", keepChanged);
  };
}
