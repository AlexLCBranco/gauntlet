import { backupFolder, permission, type Folder } from "../backup/folder";
import { LIBRARY_DIR, LIBRARY_NOTE, type LibraryFile, type LibraryNote } from "./format";
import { listedDay } from "./list";

// GT-49 (owner, 2026-12-11): the whiteboard's own day link ("/?date=", GT-23,
// used by bettracker) finds no page for that day. If that day's page has left
// the whiteboard (it is in Saved boards now), Saved boards opens that day
// instead of doing nothing. Told by this browser's note of each page's copy
// (its `day`); a page that left before the note kept days is looked up in its
// copy in the save folder (only those, only if the folder may be read
// without asking).

/** Whether a page no longer in the whiteboard (`here`: its pages' ids) is about day `iso`. */
export async function dayLeft(here: ReadonlySet<string>, iso: string): Promise<boolean> {
  let note: LibraryNote | null = null;
  try {
    note = JSON.parse(localStorage.getItem(LIBRARY_NOTE) ?? "null") as LibraryNote | null;
  } catch {
    return false;
  }
  const gone = Object.entries(note?.pages ?? {}).filter(([id, e]) => !here.has(id) && e.checked);
  if (gone.some(([, e]) => e.day === iso)) return true;
  const unknown = gone.filter(([, e]) => e.day === undefined);
  if (!unknown.length) return false;
  const folder = await backupFolder();
  if (!folder || (await permission(folder)) !== "granted") return false;
  let dir: Folder;
  try {
    dir = (await folder.getDirectoryHandle(LIBRARY_DIR)) as Folder;
  } catch {
    return false;
  }
  for (const [, e] of unknown) {
    try {
      const copy = JSON.parse(await (await (await dir.getFileHandle(e.file)).getFile()).text()) as LibraryFile;
      if (listedDay(copy) === iso) return true;
    } catch {
      // Gone from the folder, or damaged: not that day.
    }
  }
  return false;
}
