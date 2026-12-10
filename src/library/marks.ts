// Pure, no DOM, no tldraw; tested in marks.test.ts.
//
// GT-32 step 3 (owner, 2026-12-08: "look only at first but hoverable and
// slightly editable through an add changes button but subtle changes like
// writing stuff on top"): on an opened saved board, "Add changes" lets you
// write and draw ON TOP: text, pen, red marker, arrows. Nothing of the copy
// itself can be moved, edited or deleted there.
//
// The marks are kept beside the copy, in `MARKS_DIR` inside the library
// (one file per page, named as the copy is). Never inside the copy's own
// file: the whiteboard rewrites that file whenever the page changes (step 1),
// and a mark must never be lost to that, nor ever reach today's whiteboard.

export const MARKS_FORMAT = "gauntlet-library-marks";
export const MARKS_VERSION = 1;
/** The marks' folder, inside the library's folder. */
export const MARKS_DIR = "marks";

/** The kinds of things "Add changes" can put on a saved board. */
export const MARK_TYPES: ReadonlySet<string> = new Set(["draw", "highlight", "arrow", "line", "text"]);

export interface MarksFile {
  readonly format: typeof MARKS_FORMAT;
  readonly version: typeof MARKS_VERSION;
  /** The saved board's page id ("page:…"). */
  readonly pageId: string;
  /** When the marks were last saved (ISO). */
  readonly savedAt: string;
  /** The marks: tldraw shape records on that page. */
  readonly shapes: readonly unknown[];
  /** Bindings from a mark (an arrow's ends). */
  readonly bindings: readonly unknown[];
}

interface Rec {
  readonly id: string;
  readonly typeName: string;
  readonly type?: string;
  readonly parentId?: string;
  readonly fromId?: string;
}

/** The marks among a store's records: shapes on `pageId` (or inside a mark) that are not the copy's, and the bindings from them. */
export function marksOf(records: readonly unknown[], pageId: string, copyIds: ReadonlySet<string>): { shapes: Rec[]; bindings: Rec[] } {
  const all = records as Rec[];
  const shapes = all.filter((r) => r.typeName === "shape" && !copyIds.has(r.id) && MARK_TYPES.has(r.type ?? ""));
  const ids = new Set(shapes.map((s) => s.id));
  // A mark sits on the page, or in another mark (never inside a copy's frame or group).
  const kept = shapes.filter((s) => s.parentId === pageId || ids.has(s.parentId ?? ""));
  const keptIds = new Set(kept.map((s) => s.id));
  const bindings = all.filter((r) => r.typeName === "binding" && keptIds.has(r.fromId ?? ""));
  return { shapes: kept, bindings };
}

export function marksFile(pageId: string, savedAt: string, marks: { shapes: readonly unknown[]; bindings: readonly unknown[] }): MarksFile {
  return { format: MARKS_FORMAT, version: MARKS_VERSION, pageId, savedAt, shapes: marks.shapes, bindings: marks.bindings };
}

/** Why `v` is not the marks of `pageId`, or null. */
export function marksProblem(v: unknown, pageId: string): string | null {
  const m = v as Partial<MarksFile> | null;
  if (!m || m.format !== MARKS_FORMAT) return "This is not a saved board's marks.";
  if (m.version !== MARKS_VERSION) return "These marks were saved by a newer gauntlet.";
  if (m.pageId !== pageId) return "These marks belong to another saved board.";
  if (!Array.isArray(m.shapes) || !Array.isArray(m.bindings)) return "These marks are damaged.";
  return null;
}

/**
 * The records an opened saved board starts with: the copy's, then the marks
 * (a mark whose id the copy now has, or that isn't a mark kind, is dropped:
 * the copy always wins).
 */
export function withMarks(copyRecords: readonly unknown[], marks: MarksFile | null): unknown[] {
  if (!marks) return [...copyRecords];
  const ids = new Set((copyRecords as Rec[]).map((r) => r.id));
  const shapes = (marks.shapes as Rec[]).filter((s) => !ids.has(s.id) && MARK_TYPES.has(s.type ?? ""));
  const keptIds = new Set(shapes.map((s) => s.id));
  // An arrow's end on a thing the copy no longer has comes loose (the arrow stays).
  const bindings = (marks.bindings as (Rec & { toId?: string })[]).filter((b) => !ids.has(b.id) && keptIds.has(b.fromId ?? "") && (ids.has(b.toId ?? "") || keptIds.has(b.toId ?? "")));
  return [...copyRecords, ...shapes, ...bindings];
}
