import { atom, type Editor, type TLAsset, type TLContent, type TLShapeId } from "tldraw";

import { markChanged } from "../backup/save";
import { EMPTY_SHELF, putNextTo, readShelf, withoutStamp, withUse, type Shelf } from "./shelf";

// The stamps tray (owner, Edges round item 6, v0): the owner's own stickers
// (team logos, a "tv" tag, icons), the same on every page, kept apart from
// the pages in this browser's IndexedDB (`STAMPS_DB`), so the backup file,
// a restore and the folder save carry it like everything else. A sticker is
// tldraw content (shapes and their pictures) and a small picture of it for
// the tray.
//
// Its pictures are kept as pictures (Blobs, beside the content), not as
// data: addresses inside it (speed session, Part 2): as text they were part
// of every save file, rewritten with every change; as Blobs the folder save
// keeps each once, as a file of its own. A tray kept the old way is
// converted when it is read (`modern`), and saved back once.
//
// GT-120: names, categories and pins are a small record of their own beside
// the stamps (`SHELF_KEY`, shelf.ts), so changing one writes no picture. The
// backup copies whole databases, so it is carried like the rest. Every change
// is made on what is stored at that moment, and other tabs (a game board) are
// told: two open tabs never write over each other's stamps.

export interface Stamp {
  readonly id: string;
  /** Its shapes; an asset whose picture is in `pictures` has no `src`. */
  readonly content: TLContent;
  /** Its pictures, by asset id. */
  readonly pictures: Readonly<Record<string, Blob>>;
  /** A picture of it, for the tray. */
  readonly thumb: Blob | null;
  /** An address for `thumb`, to show it (made here, never stored). */
  readonly thumbUrl: string;
}

/** As stored: the same without the address; `thumb` and a picture's `src`
    may still be data: text in a tray stored before 2026-11-12. */
interface StoredStamp {
  readonly id: string;
  readonly content: TLContent;
  readonly pictures?: Readonly<Record<string, Blob>>;
  readonly thumb: Blob | string | null;
}

export const STAMPS_DB = "gauntlet-stamps";
const STORE = "tray";
const KEY = "stamps";
const SHELF_KEY = "shelf";

const done = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

function openDb(): Promise<IDBDatabase> {
  const r = indexedDB.open(STAMPS_DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE);
  return done(r);
}

/** The tray, in its order (newest added last). Empty until loaded. */
export const stamps = atom<readonly Stamp[]>("stamps", []);
/** Their names, categories and pins. */
export const shelf = atom<Shelf>("stamps shelf", EMPTY_SHELF);
let loaded: Promise<void> | null = null;

const dataToBlob = async (data: string): Promise<Blob> => (await fetch(data)).blob();
const srcOf = (a: TLAsset) => (a.props as { src?: string | null }).src ?? null;
const withSrc = (a: TLAsset, src: string | null) => ({ ...a, props: { ...a.props, src } }) as TLAsset;

/** A stored sticker as this code keeps one: data: text turned into Blobs.
    `changed`: it was stored the old way. */
async function modern(s: StoredStamp): Promise<{ stamp: Stamp; changed: boolean }> {
  let changed = false;
  const pictures: Record<string, Blob> = { ...s.pictures };
  const assets: TLAsset[] = [];
  for (const a of s.content.assets ?? []) {
    const src = srcOf(a);
    if (src?.startsWith("data:")) {
      try {
        pictures[a.id] = await dataToBlob(src);
        assets.push(withSrc(a, null));
        changed = true;
        continue;
      } catch {
        // Unreadable: kept as it is.
      }
    }
    assets.push(a);
  }
  let thumb: Blob | null = null;
  if (typeof s.thumb === "string") {
    changed = true;
    try {
      thumb = s.thumb ? await dataToBlob(s.thumb) : null;
    } catch {
      thumb = null;
    }
  } else thumb = s.thumb ?? null;
  return { stamp: toStamp({ id: s.id, content: { ...s.content, assets }, pictures, thumb }), changed };
}

/** The pictures' addresses, by stamp: made once each. */
const urls = new Map<string, { thumb: Blob; url: string }>();
function toStamp({ id, content, pictures, thumb }: Omit<Stamp, "thumbUrl">): Stamp {
  const had = urls.get(id);
  if (!thumb) return { id, content, pictures, thumb, thumbUrl: "" };
  if (had && had.thumb.size === thumb.size && had.thumb.type === thumb.type) return { id, content, pictures, thumb: had.thumb, thumbUrl: had.url };
  const url = URL.createObjectURL(thumb);
  urls.set(id, { thumb, url });
  return { id, content, pictures, thumb, thumbUrl: url };
}

/** Reads the tray from the browser (once per page; again when another tab changed it). */
export function loadStamps(): Promise<void> {
  loaded ??= (async () => {
    try {
      const { stored, info } = await inStore("readonly", async (store) => ({ stored: await done(store.get(KEY)), info: await done(store.get(SHELF_KEY)) }));
      const read = await Promise.all((Array.isArray(stored) ? (stored as StoredStamp[]) : []).map(modern));
      stamps.set(read.map((r) => r.stamp));
      shelf.set(readShelf(info));
      // Stored the old way: written back the new way, once.
      const news = new Map(read.filter((r) => r.changed).map((r) => [r.stamp.id, r.stamp]));
      if (news.size) await change((list) => list.map((s) => news.get(s.id) ?? s));
      void shrinkOld();
    } catch (error) {
      console.error("Gauntlet: the stamps tray could not be read", error);
    }
  })();
  return loaded;
}

const others = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("gauntlet-stamps");
others?.addEventListener("message", () => {
  if (!loaded) return;
  loaded = null;
  void loadStamps();
});

async function inStore<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => Promise<T>): Promise<T> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, mode);
    const ended = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
    const [value] = await Promise.all([work(tx.objectStore(STORE)), ended]);
    return value;
  } finally {
    db.close();
  }
}

type StampList = readonly Omit<Stamp, "thumbUrl">[];

/** Changes what is stored: the stamps (null: only how they are sorted), and their names, categories and pins. */
async function change(list: ((now: StampList) => StampList) | null, info?: (now: Shelf) => Shelf): Promise<void> {
  await inStore("readwrite", async (store) => {
    if (list) {
      const now = (await done(store.get(KEY))) as StampList | undefined;
      const next = list(Array.isArray(now) ? now : []).map(({ id, content, pictures, thumb }) => ({ id, content, pictures, thumb }));
      store.put(next, KEY);
      stamps.set(next.map(toStamp));
    }
    if (info) {
      const next = info(readShelf(await done(store.get(SHELF_KEY))));
      store.put(next, SHELF_KEY);
      shelf.set(next);
    }
  });
  others?.postMessage("changed");
  // The folder save (src/backup/save.ts) watches localStorage; this is in
  // IndexedDB, so it is told.
  markChanged();
}

/** Names, categories and pins (shelf.ts). */
export const changeShelf = (info: (now: Shelf) => Shelf): Promise<void> => change(null, info);

const newId = () => `stamp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

/** The biggest side of a stamp's small picture: twice a library tile, for sharp screens. */
const THUMB_PX = 256;
/** A picture to show in the tray and the library, never bigger than it is shown: hundreds are drawn at once. */
async function smallPicture(blob: Blob): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(blob);
    try {
      const k = THUMB_PX / Math.max(bitmap.width, bitmap.height);
      if (k >= 1) return blob;
      const canvas = new OffscreenCanvas(Math.max(1, Math.round(bitmap.width * k)), Math.max(1, Math.round(bitmap.height * k)));
      const ctx = canvas.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return await canvas.convertToBlob({ type: "image/png" });
    } finally {
      bitmap.close();
    }
  } catch {
    // A kind it can't draw (an SVG): shown as it is.
    return blob;
  }
}

/** Bigger than any picture `smallPicture` makes. */
const BIG_THUMB = 300_000;
/** Before GT-120 a dropped photo was shown in the tray in full size: made small once, quietly, after the tray is read. */
async function shrinkOld(): Promise<void> {
  const small = new Map<string, Blob>();
  for (const s of stamps.get()) {
    if (!s.thumb || s.thumb.size <= BIG_THUMB) continue;
    const thumb = await smallPicture(s.thumb);
    if (thumb !== s.thumb) small.set(s.id, thumb);
  }
  if (small.size) await change((list) => list.map((s) => (small.has(s.id) ? { ...s, thumb: small.get(s.id)! } : s))).catch(() => {});
}

/** A new stamp, at the end; its id. */
async function keep(content: TLContent, pictures: Record<string, Blob>, picture: Blob | null): Promise<string> {
  const id = newId();
  const thumb = picture && (await smallPicture(picture));
  await loadStamps();
  await change(
    (list) => [...list, { id, content, pictures, thumb }],
    (info) => withUse(info, [id], Date.now()),
  );
  return id;
}

/** `content` standing on its own: every picture the page stores (or holds
    as data: text) taken along as a Blob, since the page's own storage would
    not follow the sticker. A picture on the web keeps its address. */
async function standAlone(editor: Editor, content: TLContent): Promise<{ content: TLContent; pictures: Record<string, Blob> }> {
  const pictures: Record<string, Blob> = {};
  const assets = await Promise.all(
    (content.assets ?? []).map(async (a) => {
      const src = srcOf(a);
      if (!src || /^https?:/.test(src)) return a;
      try {
        const url = src.startsWith("data:") ? src : ((await editor.resolveAssetUrl(a.id, { shouldResolveToOriginal: true })) ?? src);
        pictures[a.id] = await (await fetch(url)).blob();
        return withSrc(a, null);
      } catch {
        return a;
      }
    }),
  );
  return { content: { ...content, assets }, pictures };
}

/** The selected items as a new sticker, at the end of the tray: its id. */
export async function addSelection(editor: Editor): Promise<string | null> {
  const ids = editor.getSelectedShapeIds();
  if (ids.length === 0) return null;
  const content = editor.getContentFromCurrentPage(ids);
  if (!content) return null;
  const image = await editor.toImage(ids, { format: "png", background: false, scale: 1, padding: 4 }).catch(() => null);
  const alone = await standAlone(editor, content);
  return keep(alone.content, alone.pictures, image?.blob ?? null);
}

/** A picture file (pasted or dropped into the tray) as a new sticker: put
    on the page for a moment to become tldraw content, then taken off again
    (neither is an undo step). The picture itself never enters a record. */
export async function addImageFile(editor: Editor, file: File): Promise<string | null> {
  if (!file.type.startsWith("image/")) return null;
  const url = URL.createObjectURL(file);
  const size = await new Promise<{ w: number; h: number }>((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth || 100, h: img.naturalHeight || 100 });
    img.onerror = () => resolve({ w: 100, h: 100 });
    img.src = url;
  });
  URL.revokeObjectURL(url);
  const scale = Math.min(1, 200 / Math.max(size.w, size.h));
  const w = size.w * scale;
  const h = size.h * scale;
  const assetId = `asset:stamp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` as never;
  const shapeId = `shape:stamp-${Date.now()}` as TLShapeId;
  let content: TLContent | undefined;
  editor.run(
    () => {
      editor.createAssets([{ id: assetId, type: "image", typeName: "asset", props: { name: file.name || "sticker", src: null, w: size.w, h: size.h, mimeType: file.type, isAnimated: file.type === "image/gif" }, meta: {} }]);
      editor.createShape({ id: shapeId, type: "image", x: 0, y: 0, props: { assetId, w, h } });
      content = editor.getContentFromCurrentPage([shapeId]);
      editor.deleteShape(shapeId);
      editor.deleteAssets([assetId]);
    },
    { history: "ignore" },
  );
  if (!content) return null;
  return keep(content, { [assetId as string]: file }, file);
}

/**
 * A normal, independent copy of the sticker on the current page, its
 * middle at `point` (page space), selected. One undo step. Its pictures
 * are stored the way a pasted file is (tldraw's own upload) before the
 * sticker is drawn, so the page's records only ever point at them.
 */
export async function placeStamp(editor: Editor, stamp: Stamp, point: { x: number; y: number }): Promise<void> {
  const assets: TLAsset[] = [];
  for (const a of stamp.content.assets ?? []) {
    const picture = stamp.pictures[a.id];
    // On the page already (an earlier copy of this sticker): shared.
    if (!picture || editor.getAsset(a.id)) {
      assets.push(a);
      continue;
    }
    try {
      const name = (a.props as { name?: string }).name || "sticker";
      const { src } = await editor.uploadAsset(a, new File([picture], name, { type: picture.type }));
      assets.push(withSrc(a, src));
    } catch (error) {
      console.error("Gauntlet: a sticker's picture could not be stored", error);
      assets.push(a);
    }
  }
  editor.markHistoryStoppingPoint("place sticker");
  editor.putContentOntoCurrentPage({ ...stamp.content, assets }, { point, select: true });
  editor.setCurrentTool("select");
}

export async function deleteStamp(id: string): Promise<void> {
  await change((list) => list.filter((s) => s.id !== id), (info) => withoutStamp(info, id));
  const had = urls.get(id);
  if (had) URL.revokeObjectURL(had.url);
  urls.delete(id);
}

/** Moves sticker `id` next to another (before it, or after it); at the end without one. */
export async function moveStamp(id: string, target: string | null, after = false): Promise<void> {
  await change((list) => {
    const byId = new Map(list.map((s) => [s.id, s]));
    return byId.has(id) ? putNextTo([...byId.keys()], id, target, after).map((x) => byId.get(x)!) : list;
  });
}
