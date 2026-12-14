// Pure but for localStorage; tested in slateMemory.test.ts. What the Slate
// button remembers on this PC (owner, 2026-12-06): the kind of Slate placed
// last (lit in the button's list, placed by Enter), and for each kind the
// size the owner last gave one (a new Slate of that kind arrives at it, so
// a Football Slate shrunk once keeps arriving small beside a big NBA one).
// Kept in this browser, so backups carry it.

/** The kinds of Slate, in the order of the button's list (keys 1 to 5). GT-33: "my-football" is footykit's
    "My Slate", only the football matches the owner starred there; GT-54: "nba+my-football", the NBA with them. */
export const SLATE_KINDS = ["nba", "football", "nba+football", "my-football", "nba+my-football"] as const;
export type SlateKind = (typeof SLATE_KINDS)[number];
export const SLATE_KIND_NAMES: Record<SlateKind, string> = { nba: "NBA", football: "Football", "nba+football": "NBA + Football", "my-football": "My Slate (starred football)", "nba+my-football": "NBA + My Slate" };

const LAST_KEY = "gauntlet:slate-kind";
const SIZE_KEY = "gauntlet:slate-size";
/** A remembered size outside these is not used (a Slate too small to find, or bigger than any page). */
export const MIN_SCALE = 0.05;
export const MAX_SCALE = 8;

const isKind = (v: unknown): v is SlateKind => (SLATE_KINDS as readonly unknown[]).includes(v);

/** The kind placed last; NBA until one was. */
export function lastSlateKind(): SlateKind {
  try {
    const v = localStorage.getItem(LAST_KEY);
    return isKind(v) ? v : "nba";
  } catch {
    return "nba";
  }
}
export function rememberSlateKind(kind: SlateKind): void {
  try {
    localStorage.setItem(LAST_KEY, kind);
  } catch {
    // Storage full: the kind just isn't remembered.
  }
}

function sizes(): Partial<Record<SlateKind, number>> {
  try {
    const v = JSON.parse(localStorage.getItem(SIZE_KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}
const usable = (s: unknown): s is number => typeof s === "number" && Number.isFinite(s) && s >= MIN_SCALE && s <= MAX_SCALE;

/** The size (how much its cards are scaled) the owner last gave a Slate of this kind, if any. */
export function slateSizeOf(kind: string): number | undefined {
  const s = isKind(kind) ? sizes()[kind] : undefined;
  return usable(s) ? s : undefined;
}
/** The owner resized a Slate of this kind to `scale`. */
export function rememberSlateSize(kind: string, scale: number): void {
  if (!isKind(kind) || !usable(scale)) return;
  try {
    localStorage.setItem(SIZE_KEY, JSON.stringify({ ...sizes(), [kind]: scale }));
  } catch {
    // Storage full: the size just isn't remembered.
  }
}
