import { dropCopiesOf } from "../images/smaller";
import { gameDocKey, removeGameBoard } from "./gameBoards";
import { ladderDocKey, removeLadderBoard } from "./ladderBoards";

// GT-61: what the list of game boards reads from, and how one is deleted. A game board is a tldraw document of its own
// (IndexedDB `TLDRAW_DOCUMENT_v2gauntlet-game-<id>`: its pages, drawings and pictures); the list of game boards is in
// localStorage (gameBoards.ts). Both go into every backup as they are (src/backup/snapshot.ts takes every database
// and localStorage), so nothing here is about backups. GT-137: a ladder's board is kept the same way, under its own key.

/** The database of a board of its own, from its document's key. */
const dbName = (key: string) => `TLDRAW_DOCUMENT_v2${key}`;

const done = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

/** The databases there are now (opening one that is not there would make it, empty). */
const databaseNames = async () => new Set((await indexedDB.databases()).map((d) => d.name));

/** How many pages each of these boards (their documents' keys) has (0: nothing saved yet). Reads only the records' keys. */
export async function pageCounts(keys: readonly string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  const there = await databaseNames().catch(() => new Set<string | undefined>());
  for (const id of keys) {
    if (!there.has(dbName(id))) {
      out.set(id, 0);
      continue;
    }
    try {
      const db = await done(indexedDB.open(dbName(id)));
      try {
        if (!db.objectStoreNames.contains("records")) out.set(id, 0);
        else {
          const range = IDBKeyRange.bound("page:", "page:￿");
          out.set(id, await done(db.transaction("records").objectStore("records").count(range)));
        }
      } finally {
        db.close();
      }
    } catch {
      out.set(id, 0);
    }
  }
  return out;
}

export type DeleteOutcome = "deleted" | "open-elsewhere";

/** tldraw's own list of its databases (localStorage). */
const TLDRAW_DB_INDEX = "TLDRAW_DB_NAME_INDEX_v2";

/**
 * Deletes a game board for good: its pages, drawings and pictures, its line in the list (so its card's mark goes),
 * its smaller picture copies and its note of unsaved changes. A tab that shows the board is asked to let go (tldraw
 * closes its copy when another tab deletes it); while it holds on, nothing is deleted and the answer says so.
 */
export const deleteGameBoard = (id: string) => deleteBoard(gameDocKey(id), () => removeGameBoard(id));
/** GT-137: the same for a ladder's board. */
export const deleteLadderBoard = (id: string) => deleteBoard(ladderDocKey(id), () => removeLadderBoard(id));

async function deleteBoard(key: string, unlist: () => void, waitMs = 3000): Promise<DeleteOutcome> {
  const name = dbName(key);
  if (!(await databaseNames()).has(name)) {
    await tidy(key, unlist);
    return "deleted";
  }
  return new Promise<DeleteOutcome>((resolve) => {
    const r = indexedDB.deleteDatabase(name);
    let late: ReturnType<typeof setTimeout> | undefined;
    // Done, now or once the other tab lets go (the request waits for it): the rest goes too.
    r.onsuccess = () => {
      clearTimeout(late);
      void tidy(key, unlist).then(() => resolve("deleted"));
    };
    r.onerror = () => {
      clearTimeout(late);
      resolve("open-elsewhere");
    };
    // Another tab has it open: tldraw there closes it at once; if it does not, say so.
    r.onblocked = () => {
      late = setTimeout(() => resolve("open-elsewhere"), waitMs);
    };
  });
}

async function tidy(key: string, unlist: () => void) {
  unlist();
  try {
    localStorage.removeItem(`gauntlet:whiteboard:unsaved:${key}`);
    const index = JSON.parse(localStorage.getItem(TLDRAW_DB_INDEX) ?? "[]") as unknown;
    const name = dbName(key);
    if (Array.isArray(index) && index.includes(name)) localStorage.setItem(TLDRAW_DB_INDEX, JSON.stringify(index.filter((n) => n !== name)));
  } catch {
    // No localStorage: nothing kept there either.
  }
  await dropCopiesOf(key);
}
