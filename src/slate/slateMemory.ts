// Pure but for localStorage; tested in slateMemory.test.ts. What the Slate
// button remembers on this PC (owner, 2026-12-06): the kind of Slate placed
// last (lit in the button's list, placed by Enter). Kept in this browser, so
// backups carry it. (The size last given to each kind was remembered too
// until GT-109: a new Slate is as wide as the page.)

/** The kinds of Slate, in the order of the button's list (keys 1 to 6). GT-33: "my-football" is footykit's
    "My Slate", only the football matches the owner starred there; GT-54: "nba+my-football", the NBA with them; GT-156: "tennis", live from TennisKit on
    this PC. */
export const SLATE_KINDS = ["nba", "football", "nba+football", "my-football", "nba+my-football", "tennis"] as const;
export type SlateKind = (typeof SLATE_KINDS)[number];
export const SLATE_KIND_NAMES: Record<SlateKind, string> = { nba: "NBA", football: "Football", "nba+football": "NBA + Football", "my-football": "My Slate (starred football)", "nba+my-football": "NBA + My Slate", tennis: "Tennis" };

const LAST_KEY = "gauntlet:slate-kind";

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
