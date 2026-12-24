// Pure, no tldraw; tested in shelf.test.ts.
//
// GT-120: how the stamps are sorted: each one's name, category and pin, kept
// beside the stamps themselves (store.ts). A stamp nothing is written about
// (every one made before GT-120) has no name, is in "Unsorted" and not pinned.

export interface StampInfo {
  readonly name?: string;
  /** Not there: "Unsorted". */
  readonly category?: string;
  /** When it was last put on a page, or added (ms). */
  readonly used?: number;
}

export interface Shelf {
  /** The categories, in the order they were made. */
  readonly categories: readonly string[];
  /** The one picked last; "" is Unsorted. */
  readonly last: string;
  /** The pinned stamps, in the owner's order. */
  readonly pins: readonly string[];
  readonly of: Readonly<Record<string, StampInfo>>;
}

export const EMPTY_SHELF: Shelf = { categories: [], last: "", pins: [], of: {} };
export const PINNED = "Pinned";
export const UNSORTED = "Unsorted";
export const NAME_MAX = 40;

const texts = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && x !== ""))] : []);

/** What is stored, read with care: anything unreadable counts as not there. */
export function readShelf(v: unknown): Shelf {
  if (!v || typeof v !== "object") return EMPTY_SHELF;
  const s = v as Partial<Record<keyof Shelf, unknown>>;
  const categories = texts(s.categories);
  return {
    categories,
    last: typeof s.last === "string" && categories.includes(s.last) ? s.last : "",
    pins: texts(s.pins),
    of: s.of && typeof s.of === "object" ? (s.of as Shelf["of"]) : {},
  };
}

/** Lower case, no accents: how names are compared and searched. */
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const cleanName = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, NAME_MAX).trim();

/** The category a typed word means: one that is there already (big or small letters), or a new one. "" is Unsorted. */
export function typedCategory(shelf: Shelf, typed: string): string {
  const name = cleanName(typed);
  if (plain(name) === plain(UNSORTED)) return "";
  return shelf.categories.find((c) => plain(c) === plain(name)) ?? name;
}

/** "Pinned" is the app's own word: no category can have it. */
export const isTaken = (typed: string) => plain(cleanName(typed)) === plain(PINNED);

/** "" is Unsorted, also for a category that is gone. */
export const categoryOf = (shelf: Shelf, id: string): string => {
  const c = shelf.of[id]?.category;
  return c && shelf.categories.includes(c) ? c : "";
};

const withInfo = (shelf: Shelf, id: string, change: Partial<StampInfo>): Shelf => {
  const next: { -readonly [K in keyof StampInfo]: StampInfo[K] } = { ...shelf.of[id], ...change };
  if (!next.name) delete next.name;
  if (!next.category) delete next.category;
  return { ...shelf, of: { ...shelf.of, [id]: next } };
};

/** Puts the stamps in a category ("" is Unsorted; a new name makes it). */
export function toCategory(shelf: Shelf, ids: readonly string[], category: string): Shelf {
  const categories = category && !shelf.categories.includes(category) ? [...shelf.categories, category] : shelf.categories;
  return ids.reduce((s, id) => withInfo(s, id, { category }), { ...shelf, categories, last: category });
}

export const withName = (shelf: Shelf, id: string, name: string): Shelf => withInfo(shelf, id, { name: cleanName(name) });
export const withUse = (shelf: Shelf, ids: readonly string[], now: number): Shelf => ids.reduce((s, id) => withInfo(s, id, { used: now }), shelf);

/** `id` out of the list, then back in next to `target` (before it, or after it); at the end without one. */
export function putNextTo(ids: readonly string[], id: string, target: string | null, after = false): string[] {
  if (target === id) return [...ids];
  const rest = ids.filter((x) => x !== id);
  const at = target === null ? -1 : rest.indexOf(target);
  rest.splice(at < 0 ? rest.length : at + (after ? 1 : 0), 0, id);
  return rest;
}

/** Pins a stamp (a new pin goes last, or next to `target`), or moves its pin. */
export const withPin = (shelf: Shelf, id: string, target: string | null = null, after = false): Shelf => ({ ...shelf, pins: putNextTo(shelf.pins, id, target, after) });
export const withoutPin = (shelf: Shelf, id: string): Shelf => ({ ...shelf, pins: shelf.pins.filter((p) => p !== id) });

export function withoutStamp(shelf: Shelf, id: string): Shelf {
  const { [id]: _gone, ...of } = shelf.of;
  return { ...withoutPin(shelf, id), of };
}

/** Another name for a category; nothing changes when the name is empty or in use. */
export function renameCategory(shelf: Shelf, from: string, typed: string): Shelf {
  const to = cleanName(typed);
  if (!canRename(shelf, from, typed) || !shelf.categories.includes(from)) return shelf;
  const of = Object.fromEntries(Object.entries(shelf.of).map(([id, i]) => [id, i.category === from ? { ...i, category: to } : i]));
  return { ...shelf, categories: shelf.categories.map((c) => (c === from ? to : c)), last: shelf.last === from ? to : shelf.last, of };
}
export function canRename(shelf: Shelf, from: string, typed: string): boolean {
  const to = cleanName(typed);
  if (!to || isTaken(to) || plain(to) === plain(UNSORTED)) return false;
  return !shelf.categories.some((c) => c !== from && plain(c) === plain(to));
}

/** Its stamps go to Unsorted; none is deleted. */
export function deleteCategory(shelf: Shelf, category: string): Shelf {
  const of = Object.fromEntries(
    Object.entries(shelf.of).map(([id, i]) => {
      if (i.category !== category) return [id, i];
      const { category: _gone, ...rest } = i;
      return [id, rest];
    }),
  );
  return { ...shelf, categories: shelf.categories.filter((c) => c !== category), last: shelf.last === category ? "" : shelf.last, of };
}

/** GT-121: the quick tray's row: the pinned ones in the owner's order, then the last ones used (one never used: the
    newest first). `used`: when each was last used, as it was when the tray opened, so no tile moves under the mouse. */
export function quickRow(ids: readonly string[], shelf: Shelf, used: Shelf["of"], max: number): string[] {
  const there = new Set(ids);
  const pins = shelf.pins.filter((id) => there.has(id));
  const when = (id: string) => (used[id] ?? shelf.of[id])?.used ?? 0;
  const rest = ids.filter((id) => !pins.includes(id)).reverse().sort((a, b) => when(b) - when(a));
  return [...pins, ...rest].slice(0, max);
}

/** A part of the library: the pinned ones, a category's, or the unsorted. */
export interface Section {
  /** "pinned", "unsorted", or "in:" and the category. */
  readonly key: string;
  readonly title: string;
  readonly ids: readonly string[];
}
export const keyOf = (category: string) => (category ? `in:${category}` : "unsorted");
/** The category a section's key stands for ("" is Unsorted); null for the pinned ones. */
export const categoryAt = (key: string): string | null => (key === "pinned" ? null : key.startsWith("in:") ? key.slice(3) : "");

/** The library, top to bottom: Pinned, the categories, Unsorted. `ids`: every stamp, in order. With a search, only the
    stamps whose name or category has the words. */
export function sections(ids: readonly string[], shelf: Shelf, search = ""): Section[] {
  const q = plain(cleanName(search));
  const there = new Set(ids);
  const found = (id: string) => !q || plain(shelf.of[id]?.name ?? "").includes(q) || plain(categoryOf(shelf, id) || UNSORTED).includes(q);
  const groups = new Map<string, string[]>([...shelf.categories, ""].map((c) => [c, []]));
  for (const id of ids) if (found(id)) groups.get(categoryOf(shelf, id))!.push(id);
  return [
    { key: "pinned", title: PINNED, ids: shelf.pins.filter((id) => there.has(id) && found(id)) },
    ...[...groups].map(([c, list]) => ({ key: keyOf(c), title: c || UNSORTED, ids: list })),
  ];
}
