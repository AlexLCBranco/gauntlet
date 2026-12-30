import { backupFolder, locked, permission, picturesDir, writeFile, type Folder } from "../backup/folder";
import { LIBRARY_DIR, libraryProblem, type LibraryFile } from "./format";
import type { ListedBoard } from "./list";
import { MARKS_DIR, marksProblem, type MarksFile } from "./marks";
import { drawThumb, plainText, thumbName, thumbOf } from "./thumb";
import { boardWords } from "./words";
import { madeFrom } from "../pages/extras";
import { widgetDays } from "../pages/pageDay";
import { DAY_WISHES } from "../pages/pageDayLive";

// GT-32 step 2: reads the library (step 1 writes it, library.ts) from the
// picked save folder, for the "Saved boards" page. Reads only, but for a
// board's marks (step 3, "Add changes"): those are written beside the copy,
// never into it, the whiteboard or the apps' data.

export type Shelf =
  | { readonly state: "no-folder" }
  | { readonly state: "needs-permission" }
  | { readonly state: "ready"; readonly folder: string; readonly boards: readonly ListedBoard[]; readonly unreadable: number };

async function libraryDir(folder: Folder): Promise<Folder | null> {
  try {
    return (await folder.getDirectoryHandle(LIBRARY_DIR)) as Folder;
  } catch {
    return null;
  }
}

async function readyFolder(): Promise<Folder | "no-folder" | "needs-permission"> {
  const folder = await backupFolder();
  if (!folder) return "no-folder";
  return (await permission(folder)) === "granted" ? folder : "needs-permission";
}

/** Every saved board in the library (not sorted). */
export async function readShelf(): Promise<Shelf> {
  const folder = await readyFolder();
  if (typeof folder === "string") return { state: folder };
  const dir = await libraryDir(folder);
  const boards: ListedBoard[] = [];
  let unreadable = 0;
  if (dir) {
    const names = new Set<string>();
    for await (const entry of dir.values()) if (entry.kind === "file") names.add(entry.name);
    // GT-44: a copy deleted (by hand, in the folder) takes its picture with it.
    for (const n of names) {
      const copy = thumbOf(n);
      if (copy && !names.has(copy)) await dir.removeEntry(n).catch(() => {});
    }
    for await (const entry of dir.values()) {
      if (entry.kind !== "file" || !entry.name.endsWith(".json")) continue;
      try {
        const v = JSON.parse(await (await (entry as FileSystemFileHandle).getFile()).text()) as LibraryFile;
        if (libraryProblem(v)) throw new Error(libraryProblem(v)!);
        const from = madeFrom((v.content.pageRecord as { meta?: { extras?: unknown; sportOf?: unknown } }).meta);
        boards.push({
          file: entry.name,
          page: v.page,
          day: v.day,
          savedAt: v.savedAt,
          things: v.content.shapes.length,
          picture: names.has(thumbName(entry.name)),
          pageId: v.pageId,
          ...(from !== null ? { with: from } : {}),
          order: String((v.content.pageRecord as { index?: unknown }).index ?? ""),
          words: boardWords(v),
          ...(onlySaved(v) ? { fix: fixClues(v) } : {}),
        });
      } catch {
        unreadable += 1;
      }
    }
  }
  return { state: "ready", folder: folder.name, boards, unreadable };
}

/** GT-45: its day is only the day it was saved (a copy made before GT-43 with no day in its name, or one GT-43 could not tell). */
export const onlySaved = (v: Pick<LibraryFile, "day" | "dayFrom">): boolean => v.dayFrom === "saved" || (v.dayFrom === undefined && v.day === null);

/** GT-45: what a copy says about its day: its Slates' and Bets' days, and the words on it. */
function fixClues(v: LibraryFile): { widgets: string[]; texts: string[] } {
  const shapes = v.content.shapes as { type: string; props?: Record<string, unknown> }[];
  const texts: string[] = [];
  for (const s of shapes) {
    const t = plainText(s.props?.richText);
    if (t.trim()) texts.push(t);
    if (s.type === "frame" && typeof s.props?.name === "string" && s.props.name.trim()) texts.push(s.props.name);
  }
  return { widgets: widgetDays(shapes), texts };
}

/**
 * GT-45: sets a copy's day by hand ("Fix days"): in the copy (its day, and its page's meta, as "Change day" on the
 * whiteboard does), read back; and left for the whiteboard (DAY_WISHES), which sets it on the page if it is still
 * there. Returns the problem, or null.
 */
export async function setCopyDay(file: string, day: string): Promise<string | null> {
  const copy = await readCopy(file);
  if (copy === "needs-permission") return "The browser needs your OK to write to your save folder.";
  if (typeof copy === "string") return copy;
  const folder = await readyFolder();
  if (typeof folder === "string") return "The save folder can't be written to.";
  const dir = await libraryDir(folder);
  if (!dir) return "There is no library in the save folder yet.";
  const page = copy.content.pageRecord as { meta?: Record<string, unknown> };
  const next: LibraryFile = { ...copy, day, dayFrom: "hand", content: { ...copy.content, pageRecord: { ...page, meta: { ...page.meta, day } } } };
  try {
    const text = JSON.stringify(next);
    const back = await locked(async () => {
      await writeFile(dir, file, text);
      return (await (await dir.getFileHandle(file)).getFile()).text();
    });
    if (back !== text) return "The day was not saved whole.";
  } catch {
    return "The day could not be saved.";
  }
  try {
    const wishes = JSON.parse(localStorage.getItem(DAY_WISHES) ?? "{}") as Record<string, string>;
    localStorage.setItem(DAY_WISHES, JSON.stringify({ ...wishes, [copy.pageId]: day }));
  } catch {
    // The copy has it; a page still on the whiteboard keeps its old day until it is changed there.
  }
  return null;
}

/** One copy, read whole, or a plain reason it can't be opened. */
export async function readCopy(file: string): Promise<LibraryFile | string> {
  const folder = await readyFolder();
  if (folder === "no-folder") return "No save folder is picked in this browser.";
  if (folder === "needs-permission") return "needs-permission";
  const dir = await libraryDir(folder);
  if (!dir) return "There is no library in the save folder yet.";
  try {
    const v = JSON.parse(await (await (await dir.getFileHandle(file)).getFile()).text()) as unknown;
    return libraryProblem(v) ?? (v as LibraryFile);
  } catch {
    return "This saved board is not in the library (it may have been moved or deleted).";
  }
}

/** GT-44: a saved board's picture, or null when it has none yet. */
export async function readThumb(file: string): Promise<Blob | null> {
  const folder = await readyFolder();
  if (typeof folder === "string") return null;
  const dir = await libraryDir(folder);
  try {
    return dir ? await (await dir.getFileHandle(thumbName(file))).getFile() : null;
  } catch {
    return null;
  }
}

/** GT-44: makes the picture of a copy that has none (from the copy and its pictures in the folder), writes it beside the copy, and gives it. */
export async function makeThumb(file: string): Promise<Blob | null> {
  const copy = await readCopy(file);
  if (typeof copy === "string") return null;
  const pics = new Map<string, Blob>();
  for (const [assetId, name] of Object.entries(copy.pictures)) {
    const blob = await readPicture(name);
    if (blob) pics.set(assetId, blob);
  }
  const blob = await drawThumb(copy.content.shapes, pics);
  const folder = await readyFolder();
  if (typeof folder === "string") return blob;
  const dir = await libraryDir(folder);
  if (!dir) return blob;
  try {
    await locked(() => writeFile(dir, thumbName(file), blob));
  } catch {
    // Shown all the same; made again next time.
  }
  return blob;
}

/** A picture file of `gauntlet-images` as a blob, or null. */
export async function readPicture(name: string): Promise<Blob | null> {
  const folder = await readyFolder();
  if (typeof folder === "string") return null;
  const pics = await picturesDir(folder, false);
  try {
    return pics ? await (await pics.getFileHandle(name)).getFile() : null;
  } catch {
    return null;
  }
}

/** The library's marks folder (step 3), or null. */
async function marksDir(create: boolean): Promise<Folder | null> {
  const folder = await readyFolder();
  if (typeof folder === "string") return null;
  try {
    const lib = (await folder.getDirectoryHandle(LIBRARY_DIR, { create })) as Folder;
    return (await lib.getDirectoryHandle(MARKS_DIR, { create })) as Folder;
  } catch {
    return null;
  }
}

/** The marks of the copy `file` (page `pageId`): null when it has none; a reason when they can't be read. */
export async function readMarks(file: string, pageId: string): Promise<MarksFile | null | string> {
  const dir = await marksDir(false);
  if (!dir) return null;
  let text: string;
  try {
    text = await (await (await dir.getFileHandle(file)).getFile()).text();
  } catch {
    return null;
  }
  try {
    const v = JSON.parse(text) as unknown;
    return marksProblem(v, pageId) ?? (v as MarksFile);
  } catch {
    return "These marks are damaged.";
  }
}

/** Writes the marks of the copy `file` (the same name, in the marks folder), then reads them back. Returns the problem, or null. */
export async function writeMarks(file: string, marks: MarksFile): Promise<string | null> {
  try {
    const dir = await marksDir(true);
    if (!dir) return "The save folder can't be written to.";
    return await locked(async () => {
      const text = JSON.stringify(marks);
      await writeFile(dir, file, text);
      const back = await (await (await dir.getFileHandle(file)).getFile()).text();
      return back === text ? null : "The marks were not saved whole.";
    });
  } catch {
    return "The marks could not be saved.";
  }
}
