// Pure, no DOM, no tldraw; tested in rotations.test.ts. GT-124: what a Rotations widget can show, and its words.

export const VIEWS = ["player", "game", "first"] as const;
/** A player's rotation bars; one game's chart; when players first sit and come back. */
export type RotationsView = (typeof VIEWS)[number];
export const RANGES = ["5", "10", "season"] as const;
/** The last 5 or 10 games, or the whole season. */
export type Range = (typeof RANGES)[number];

export interface Choice {
  readonly view: RotationsView;
  /** The NBA's player id; 0 = none (a team's first changes, a game). */
  readonly player: number;
  /** The NBA's short name of the team ("NYK"): whose first changes, or whose rows come first in a game; "" = none. */
  readonly team: string;
  /** The NBA's game id; "" = none. */
  readonly game: string;
  /** Who or what it is about ("Jalen Brunson", "Knicks", "Knicks @ Cavaliers"), for the messages. */
  readonly name: string;
  readonly range: Range;
}

export const RANGE_WORDS: Readonly<Record<Range, string>> = { "5": "Last 5 games", "10": "Last 10 games", season: "Whole season" };
export const VIEW_WORDS: Readonly<Record<RotationsView, { name: string; what: string }>> = {
  player: { name: "A player's bars", what: "When he was on the court, game by game" },
  game: { name: "One game", what: "When each player of both teams was on the court" },
  first: { name: "First changes", what: "When players usually sit down first and come back" },
};

/** What the widget's last picture is kept under: one per thing shown. The end: the kit's look (GT-127); a picture of the
    look before cannot be drawn with today's styles, so it is not found any more. */
export function pictureKey(c: Choice): string {
  if (c.view === "game") return `game ${c.game} ${c.team} look2`;
  return `${c.view} ${c.player || c.team} ${c.range} look2`;
}

/** The widget's title line. */
export function titleOf(c: Choice): string {
  if (c.view === "game") return "Rotations of one game";
  return `${c.view === "player" ? "Rotation bars" : "First changes"} · ${RANGE_WORDS[c.range].toLowerCase()}`;
}

/** What the kit's widget says of itself (its `data-state`); null: not drawn yet. */
export type KitState = "loading" | "ready" | "old" | "missing" | "failed" | null;
/** What our widget shows. "kept": the last picture, while Hoop Rotations is asked; "old": the last picture or numbers, it did not answer. */
export type Shown = { readonly state: "loading" | "ready" | "kept" | "old" | "failed"; readonly draw: "kit" | "picture" | null };

/** `picture`: whether one is kept (undefined: not looked up yet). */
export function shownOf(kit: "loading" | "failed" | "ready", state: KitState, picture: boolean | undefined): Shown {
  // without the kit there are no styles to draw the picture with
  if (kit !== "ready") return { state: kit, draw: null };
  if (state === "ready" || state === "missing") return { state: "ready", draw: "kit" };
  if (state === "old") return { state: "old", draw: "kit" };
  if (state === "failed") return picture ? { state: "old", draw: "picture" } : { state: picture === undefined ? "loading" : "failed", draw: null };
  return picture ? { state: "kept", draw: "picture" } : { state: "loading", draw: null };
}

export interface Team {
  readonly tricode: string;
  readonly city: string;
  readonly name: string;
}
/** The teams with every typed word in their name ("kni", "new york", "NYK"), by name; all of them for no words. */
export function findTeams<T extends Team>(teams: readonly T[], words: string): T[] {
  const want = words.toLowerCase().split(/\s+/).filter(Boolean);
  return teams.filter((t) => want.every((w) => ` ${t.city} ${t.name} ${t.tricode}`.toLowerCase().includes(` ${w}`))).sort((a, b) => a.name.localeCompare(b.name));
}
