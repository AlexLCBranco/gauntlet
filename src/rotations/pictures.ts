import { useSyncExternalStore } from "react";

// GT-124: the last picture each Rotations widget drew: the HTML the kit made, kept in this browser (IndexedDB, so the
// backup carries it) under what it shows (rotations.ts `pictureKey`). It is drawn when Hoop Rotations cannot be
// reached, while it is asked, and in every picture (PNG) of the page.

export const PICTURES_DB = "gauntlet-rotations";
const STORE = "pictures";
/** The pictures kept at most; the ones kept longest ago go. */
export const KEPT_PICTURES = 60;
interface Picture {
  readonly at: number;
  readonly html: string;
}

const done = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
async function inStore<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => Promise<T>): Promise<T> {
  const open = indexedDB.open(PICTURES_DB, 1);
  open.onupgradeneeded = () => open.result.createObjectStore(STORE);
  const db = await done(open);
  try {
    return await run(db.transaction(STORE, mode).objectStore(STORE));
  } finally {
    db.close();
  }
}

/** By key: the HTML, or null: none kept. A key not in it was not looked up yet. */
const known = new Map<string, string | null>();
const subs = new Set<() => void>();
const put = (key: string, html: string | null) => {
  known.set(key, html);
  subs.forEach((f) => f());
};

const reading = new Map<string, Promise<void>>();
/** Looks the picture up, once. */
export function readPicture(key: string): Promise<void> {
  if (known.has(key)) return Promise.resolve();
  let p = reading.get(key);
  if (!p) {
    p = inStore("readonly", (s) => done(s.get(key) as IDBRequest<Picture | undefined>))
      .then(
        (v) => v?.html ?? null,
        () => null,
      )
      .then((html) => {
        reading.delete(key);
        if (!known.has(key)) put(key, html);
      });
    reading.set(key, p);
  }
  return p;
}

export function keepPicture(key: string, html: string): void {
  if (known.get(key) === html) return;
  put(key, html);
  void inStore("readwrite", async (s) => {
    await done(s.put({ at: Date.now(), html } satisfies Picture, key));
    if ((await done(s.count())) <= KEPT_PICTURES) return;
    const keys = await done(s.getAllKeys());
    const all = (await done(s.getAll())) as Picture[];
    const oldest = keys.map((k, i) => ({ k, at: all[i]!.at })).sort((a, b) => a.at - b.at);
    for (const { k } of oldest.slice(0, keys.length - KEPT_PICTURES)) await done(s.delete(k));
  }).catch((error) => console.warn("Gauntlet: a Rotations widget's picture could not be kept", error));
}

/** The picture kept under `key`; null: none; undefined: not looked up yet. */
export const usePicture = (key: string): string | null | undefined =>
  useSyncExternalStore(
    (fn) => {
      subs.add(fn);
      return () => void subs.delete(fn);
    },
    () => known.get(key),
  );

/** What the kit drew in `root`, as HTML, without what only the mouse brings up. */
export function pictureOf(root: Element): string {
  const copy = root.cloneNode(true) as Element;
  copy.querySelectorAll('[data-testid="cursor-line"]').forEach((el) => el.remove());
  // not live: the tests, and the widget, must never take it for the kit's own drawing
  copy.removeAttribute("data-testid");
  return copy.outerHTML;
}
