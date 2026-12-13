// Pure, no DOM, no tldraw; tested in format.test.ts.
//
// GT-32 (owner, 2026-12-08): saved boards stay alive. Step 1: every page of
// the whiteboard saves itself, on its own, to a library in the picked save
// folder: one file per page in `LIBRARY_DIR`, rewritten when the page (or a
// board, map or Bets day on it) changes. Unlike GT-10's archive file
// (src/archive/format.ts), nothing in it is frozen: the page's records are
// kept as they are (its widgets still point at the live boards, maps and
// nights), and beside them, what each widget showed when it was saved, for
// when the live data is gone:
// - a board widget: its Boardkit board (and the Linkkit map linked to it);
// - a map widget: its Linkkit map;
// - the NBA Slates: the schedule snapshot, each night's odds and finals, and
//   that night's notes (one bundle for the page);
// - a Bets widget: its day's cards as bettracker last gave them.
// Pictures are not inside: each is a file of the folder's `gauntlet-images`
// (src/backup/format.ts), the same files the whole-site saves use, named the
// same way, and listed in `images` so the folder never deletes one a library
// copy needs.
//
// A copy is "checked" once it has been read back from the folder and found
// whole (`copyProblem`): its text is a library file of this page and this
// save, it holds every shape, and every picture it names is in the folder
// at its size. Step 5 (pages past the newest 30 leave the whiteboard) only
// ever moves a page whose copy is checked.

import type { SlateBundle } from "../archive/format";
import type { DayFrom } from "../pages/pageDay";

export const LIBRARY_FORMAT = "gauntlet-library";
export const LIBRARY_VERSION = 1;
/** The library's folder inside the save folder. */
export const LIBRARY_DIR = "gauntlet-library";

export interface LibraryFile {
  readonly format: typeof LIBRARY_FORMAT;
  readonly version: typeof LIBRARY_VERSION;
  /** When it was saved (ISO). */
  readonly savedAt: string;
  /** The address it was saved on. */
  readonly site: string;
  /** The whiteboard page's id ("page:…"): the same page always has the same file. */
  readonly pageId: string;
  /** The page's name when saved. */
  readonly page: string;
  /**
   * The day the page is about ("2026-12-08"; GT-43, src/pages/pageDay.ts): set by hand, its Slates and Bets, the
   * day it was made, its name, else the day it was saved. Copies made before GT-43: the day its name says, or null.
   */
  readonly day: string | null;
  /** Where `day` came from (GT-43); missing in copies made before. "saved" is only a guess (GT-45 "Fix days"). */
  readonly dayFrom?: DayFrom;
  /** Tells a changed page from the same one (`fingerprint` of `printText`). */
  readonly print: string;
  /** The page's tldraw records as they are: the page itself, every shape on it, its bindings and its pictures' records. */
  readonly content: {
    readonly pageRecord: unknown;
    readonly shapes: readonly unknown[];
    readonly bindings: readonly unknown[];
    readonly assets: readonly unknown[];
    readonly schema: unknown;
  };
  /** Each stored picture's file in `gauntlet-images`, by asset id. */
  readonly pictures: Readonly<Record<string, string>>;
  /** Every picture file it needs (names in `gauntlet-images`), sorted. */
  readonly images: readonly string[];
  /** Boardkit boards shown on the page, by id: their name and BoardState. */
  readonly boards: Readonly<Record<string, { readonly name: string; readonly board: unknown }>>;
  /** Linkkit maps shown on the page (or linked to its boards), by id. */
  readonly maps: Readonly<Record<string, unknown>>;
  /** The NBA Slates' nights, or null when the page has none (or they could not be read). */
  readonly slate: SlateBundle | null;
  /** The Bets widgets' days, by date: bettracker's answer as last kept. */
  readonly bets: Readonly<Record<string, unknown>>;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Why a value is not a library file this code can read, or null when it is. */
export function libraryProblem(v: unknown): string | null {
  if (!isObj(v) || v.format !== LIBRARY_FORMAT) return "This is not a saved board of the gauntlet's library.";
  if (v.version !== LIBRARY_VERSION) return "This saved board was made by a newer gauntlet.";
  if (typeof v.pageId !== "string" || typeof v.page !== "string" || typeof v.savedAt !== "string" || typeof v.print !== "string") return "This saved board is damaged (no name or day).";
  const c = v.content;
  if (!isObj(c) || !isObj(c.pageRecord) || !Array.isArray(c.shapes) || !Array.isArray(c.bindings) || !Array.isArray(c.assets) || !isObj(c.schema)) return "This saved board is damaged (no page content).";
  if (!isObj(v.pictures) || !Array.isArray(v.images) || !v.images.every((n) => typeof n === "string")) return "This saved board is damaged (its pictures list).";
  if (!isObj(v.boards) || !isObj(v.maps) || !isObj(v.bets) || !(v.slate === null || isObj(v.slate))) return "This saved board is damaged (no widget data).";
  for (const b of Object.values(v.boards)) if (!isObj(b) || typeof b.name !== "string" || !isObj(b.board)) return "This saved board is damaged (a board).";
  return null;
}

/** What a copy written just now must be when read back. */
export interface Expected {
  readonly pageId: string;
  readonly savedAt: string;
  readonly print: string;
  readonly shapes: number;
  /** Each picture file's size in bytes, by name. */
  readonly pictures: ReadonlyMap<string, number>;
}

/**
 * Why a copy read back from the folder is not whole, in plain words, or
 * null when it is. `text` is the file as read; `folderPictures` the sizes
 * of the files in `gauntlet-images` (by name).
 */
export function copyProblem(text: string, expected: Expected, folderPictures: ReadonlyMap<string, number>): string | null {
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return "The copy in the folder can't be read (it is cut short or damaged).";
  }
  const problem = libraryProblem(v);
  if (problem) return problem;
  const f = v as LibraryFile;
  if (f.pageId !== expected.pageId || f.savedAt !== expected.savedAt || f.print !== expected.print) return "The copy in the folder is not the one just saved.";
  if (f.content.shapes.length !== expected.shapes) return `The copy in the folder has ${f.content.shapes.length} of the page's ${expected.shapes} things.`;
  const missing = f.images.filter((n) => !folderPictures.has(n) || (expected.pictures.has(n) && folderPictures.get(n) !== expected.pictures.get(n)));
  if (missing.length) return `${missing.length} of the copy's ${f.images.length} picture${f.images.length === 1 ? " is" : "s are"} missing from the folder.`;
  return null;
}

/** The copy's file name: the page's id without "page:", safe on Windows ("page:abc_1" → "abc_1.json"). */
export function libraryFileName(pageId: string): string {
  const id = pageId.replace(/^page:/, "");
  return `${[...id].map((c) => (/[A-Za-z0-9_-]/.test(c) ? c : "-")).join("") || "page"}.json`;
}

/** The part of a copy that tells a changed page from the same one (not when it was saved, not the Slates' data, which changes as games end). */
export function printText(parts: {
  readonly page: string;
  readonly shapes: readonly { readonly id: string }[];
  readonly bindings: readonly { readonly id: string }[];
  readonly assets: readonly { readonly id: string }[];
  readonly boards: unknown;
  readonly maps: unknown;
  readonly bets: unknown;
  /** The page's day and where it came from (GT-43), or null when it is only the day it was saved (that changes daily). */
  readonly day?: string | null;
}): string {
  const byId = <T extends { readonly id: string }>(xs: readonly T[]) => [...xs].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return JSON.stringify([parts.page, byId(parts.shapes), byId(parts.bindings), byId(parts.assets), parts.boards, parts.maps, parts.bets, ...(parts.day ? [parts.day] : [])]);
}

/** What this browser remembers of each page's copy (localStorage `LIBRARY_NOTE`). */
export interface LibraryEntry {
  /** The file's name in `LIBRARY_DIR`. */
  readonly file: string;
  readonly savedAt: string;
  readonly print: string;
  /** Read back from the folder and found whole. */
  readonly checked: boolean;
  /** Why not (checked false). */
  readonly problem?: string;
  /** GT-44: what the page looked like when its picture was last made (`fingerprint`); none: no picture yet. */
  readonly shot?: string;
  /** GT-49: the day it is listed under in Saved boards ("2026-11-14"), so the whiteboard's "/?date=" can tell a day that left it. Missing in entries written before. */
  readonly day?: string;
  /**
   * GT-50: the page's print right after it arrived from Saved boards. While the page still has it, the copy it came
   * from is its copy (marks and all): it is not written again, so sending (and Undo) never touch the copy.
   */
  readonly arrived?: string;
}

/** The copy is checked and holds the page as it is now (written from it, or the copy it arrived from, GT-50). */
export const copyUpToDate = (entry: LibraryEntry | undefined, print: string | undefined): boolean => !!entry?.checked && print !== undefined && (entry.print === print || entry.arrived === print);

export interface LibraryNote {
  /** The folder the copies are in (its name). */
  readonly folder: string;
  readonly pages: Readonly<Record<string, LibraryEntry>>;
}

export const LIBRARY_NOTE = "gauntlet:library";
