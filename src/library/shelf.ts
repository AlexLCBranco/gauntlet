import { backupFolder, permission, picturesDir, type Folder } from "../backup/folder";
import { LIBRARY_DIR, libraryProblem, type LibraryFile } from "./format";
import type { ListedBoard } from "./list";

// GT-32 step 2: reads the library (step 1 writes it, library.ts) from the
// picked save folder, for the "Saved boards" page. Reads only: nothing here
// writes to the folder, the whiteboard or the apps' data.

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
