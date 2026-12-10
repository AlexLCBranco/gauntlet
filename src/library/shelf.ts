import { backupFolder, locked, permission, picturesDir, writeFile, type Folder } from "../backup/folder";
import { LIBRARY_DIR, libraryProblem, type LibraryFile } from "./format";
import type { ListedBoard } from "./list";
import { MARKS_DIR, marksProblem, type MarksFile } from "./marks";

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
    for await (const entry of dir.values()) {
      if (entry.kind !== "file" || !entry.name.endsWith(".json")) continue;
      try {
        const v = JSON.parse(await (await (entry as FileSystemFileHandle).getFile()).text()) as LibraryFile;
        if (libraryProblem(v)) throw new Error(libraryProblem(v)!);
        boards.push({ file: entry.name, page: v.page, day: v.day, savedAt: v.savedAt, things: v.content.shapes.length });
      } catch {
        unreadable += 1;
      }
    }
  }
  return { state: "ready", folder: folder.name, boards, unreadable };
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
