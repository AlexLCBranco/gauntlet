// Pure, no tldraw; tested in toolbarLayout.test.ts.

/** The toolbar along the top (owner, 2026-10-22): drawing tools, a
    separator, then the Board, Map and Slate widgets; the ⋮ "More tools" menu at
    the right holds the rest. Always exactly these on the bar, at every
    window size: there is no overflow. */
export const SEPARATOR = "|";
export const BAR: readonly string[] = ["select", "rectangle", "arrow", "line", SEPARATOR, "widgets", "board", "map", "slate", "bets", "ladder", "planned", "injuries", "rosters", "lines", "plays", "angle", "stats", "rotations", "stamps"];
export const MORE: readonly string[] = ["asset", "embed", "lasso", "markup", "text", "draw"];

/** GT-111: the tools a game's board alone has: elsewhere they are in the arrangement, unseen. They have no key. */
export const GAME_ONLY: ReadonlySet<string> = new Set(["angle"]);

/** GT-145: the NBA's tools: a football match's board does not have them (no button, no key). */
export const NBA_ONLY: ReadonlySet<string> = new Set(["injuries", "rosters", "lines", "plays", "stats", "rotations"]);
/** The tools this page has no button for: the whiteboard (and a ladder's board), an NBA game's board, a football match's. */
export const unseenTools = (board: "none" | "nba" | "football"): ReadonlySet<string> => (board === "nba" ? new Set() : board === "football" ? NBA_ONLY : GAME_ONLY);

/** Each tool's name on the toolbar and in the ⋮ menu, as the owner named
    them (not tldraw's translations, which follow the browser's language). */
export const LABELS: Readonly<Record<string, string>> = {
  select: "Select",
  rectangle: "Rectangle",
  arrow: "Arrow",
  line: "Line",
  widgets: "Add widget",
  board: "Board",
  map: "Map",
  slate: "Slate",
  bets: "Bets",
  ladder: "Ladder",
  planned: "Planned",
  injuries: "Injuries",
  rosters: "Rosters",
  lines: "Lines",
  plays: "Play check",
  angle: "Angle",
  stats: "Stats",
  rotations: "Rotations",
  stamps: "Stamps",
  asset: "Insert image",
  embed: "Web embed",
  lasso: "Lasso selection",
  markup: "Markup",
  text: "Text",
  draw: "Draw",
};

/**
 * Each tool's keys, as tldraw's `kbd` (the whiteboard's tools use exactly
 * these, so a hint never shows a key that doesn't work), and the hint the
 * toolbar shows: as Excalidraw (components/Tools.tsx), the letter, else the
 * number, in the button's corner and on the right of the ⋮ menu's entry.
 * Excalidraw's keys where it has them; ours, picked so nothing clashes:
 * B board (it was a second key for Draw), M map, S slate, G bets, I web embed, W lasso,
 * K markup (Excalidraw's laser key; Markup replaces the laser).
 */
export const KEYS: Readonly<Record<string, { kbd: string; hint: string }>> = {
  select: { kbd: "v,1", hint: "V" },
  rectangle: { kbd: "r,2", hint: "R" },
  arrow: { kbd: "a,5", hint: "A" },
  line: { kbd: "l,6", hint: "L" },
  // E: Excalidraw's eraser key; the eraser is gone here (2026-10-22).
  widgets: { kbd: "e", hint: "E" },
  board: { kbd: "b", hint: "B" },
  map: { kbd: "m", hint: "M" },
  slate: { kbd: "s", hint: "S" },
  // G: no tldraw or Excalidraw key (B is Board's).
  bets: { kbd: "g", hint: "G" },
  // J: no tldraw or Excalidraw key (L is Line's).
  ladder: { kbd: "j", hint: "J" },
  // H: tldraw's hand key; the hand tool is gone here (REMOVED). (P is Draw's.)
  planned: { kbd: "h", hint: "H" },
  // U: no tldraw or Excalidraw key alone (Ctrl+U is Insert image).
  injuries: { kbd: "u", hint: "U" },
  // O: tldraw's ellipse key; the ellipse tool is gone here (REMOVED). O for rOsters (R is Rectangle's).
  rosters: { kbd: "o", hint: "O" },
  // D: tldraw's draw key (Draw is P here). To jot Down (L is Line's).
  lines: { kbd: "d", hint: "D" },
  // F: tldraw's frame key; the frame tool is gone here (REMOVED). F to Find each play (P is Draw's, C is held for a box).
  plays: { kbd: "f", hint: "F" },
  // N: tldraw's note key; the note tool is gone here (REMOVED). N for numbers.
  stats: { kbd: "n", hint: "N" },
  // Q: tldraw's tool lock key; the lock is gone here. Q for the four Quarters (R is Rectangle's, O is Rosters').
  rotations: { kbd: "q", hint: "Q" },
  // Y: no tldraw or Excalidraw key.
  stamps: { kbd: "y", hint: "Y" },
  asset: { kbd: "cmd+u,ctrl+u,9", hint: "9" },
  embed: { kbd: "i", hint: "I" },
  lasso: { kbd: "w", hint: "W" },
  markup: { kbd: "k", hint: "K" },
  text: { kbd: "t,8", hint: "T" },
  draw: { kbd: "p,7,x", hint: "P" },
};

/** The tooltip, as Excalidraw's: "Rectangle — R or 2". */
export function tooltip(id: string): string {
  const label = LABELS[id] ?? id;
  const k = KEYS[id];
  if (!k) return label;
  const keys = k.kbd.split(",").filter((x) => !x.includes("+") && x.toUpperCase() !== k.hint).map((x) => x.toUpperCase());
  const line = `${label} — ${[k.hint, ...keys].join(" or ")}`;
  // The held box key (pages/edges.ts), shown where Select is explained.
  return id === "select" ? `${line}
Hold C and drag to draw a selection box, even over items` : line;
}

/** Tools tldraw (or this app, earlier) offered that are not on this
    whiteboard: no button, no menu item, no key. Shapes of these kinds
    already on a page stay as they are. */
export const REMOVED: readonly string[] = [
  "hand",
  "diamond",
  "ellipse",
  "eraser",
  "highlight",
  "laser",
  "note",
  "frame",
  // tldraw's other geo tools (never shown here, but they had tool entries).
  "triangle",
  "trapezoid",
  "rhombus",
  "pentagon",
  "hexagon",
  "octagon",
  "star",
  "oval",
  "cloud",
  "heart",
  "x-box",
  "check-box",
  "arrow-left",
  "arrow-up",
  "arrow-down",
  "arrow-right",
];

/**
 * The toolbar as the owner arranged it (step 3): the bar's order, with the
 * separator, and the ⋮ menu's. Tools move between the two, and within
 * each, by dragging (Toolbar.tsx); it's kept in this browser
 * (toolbarStore.ts) and "Reset toolbar to default" brings back BAR and
 * MORE.
 */
export interface Layout {
  readonly bar: readonly string[];
  readonly more: readonly string[];
}
export type Place = "bar" | "more";
export const DEFAULT_LAYOUT: Layout = { bar: BAR, more: MORE };

/** Never leave the bar: Select (owner) and the separator (not dragged). */
export const FIXED_ON_BAR: ReadonlySet<string> = new Set(["select", SEPARATOR]);

/** `id` moved to `to`, at `index` among that list's other items. The same
    layout when the move isn't allowed (Select or the separator into the
    menu, an unknown id) or changes nothing. `unseen`: tools not drawn now
    (unseenTools), so `index` does not count them. */
export function moveTool(layout: Layout, id: string, to: Place, index: number, unseen: ReadonlySet<string> = new Set()): Layout {
  const from: Place | null = layout.bar.includes(id) ? "bar" : layout.more.includes(id) ? "more" : null;
  if (!from || id === SEPARATOR || (to === "more" && FIXED_ON_BAR.has(id))) return layout;
  const without = { bar: layout.bar.filter((x) => x !== id), more: layout.more.filter((x) => x !== id) };
  const list = [...without[to]];
  const before = list.filter((x) => !unseen.has(x))[Math.max(0, index)];
  list.splice(before === undefined ? list.length : list.indexOf(before), 0, id);
  const next = { ...without, [to]: list };
  return sameLayout(next, layout) ? layout : next;
}

export function sameLayout(a: Layout, b: Layout): boolean {
  return a.bar.join() === b.bar.join() && a.more.join() === b.more.join();
}

/** A stored layout made whole: unknown and repeated ids dropped, Select and
    the separator back on the bar, any tool missing put back where the
    default has it (end of that list). Anything unreadable: the default. */
export function normalizeLayout(raw: unknown): Layout {
  const r = raw as { bar?: unknown; more?: unknown } | null;
  if (!r || !Array.isArray(r.bar) || !Array.isArray(r.more)) return DEFAULT_LAYOUT;
  const known = new Set([...BAR, ...MORE]);
  const seen = new Set<string>();
  const keep = (list: unknown[]) =>
    list.filter((x): x is string => typeof x === "string" && known.has(x) && !seen.has(x) && (seen.add(x), true));
  const bar = keep(r.bar);
  const more = keep(r.more).filter((x) => !FIXED_ON_BAR.has(x) || (bar.push(x), false));
  // A tool the stored layout never knew (a new one, as Bets): right after the tool it follows in the default, when
  // that one is on the bar; otherwise at the end.
  for (const [i, id] of BAR.entries()) {
    if (seen.has(id) || bar.includes(id)) continue;
    const after = i > 0 && seen.has(BAR[i - 1]!) ? bar.indexOf(BAR[i - 1]!) : -1;
    if (after >= 0) bar.splice(after + 1, 0, id);
    else bar.push(id);
    seen.add(id);
  }
  for (const id of MORE) if (!seen.has(id)) more.push(id);
  return { bar, more };
}

/** The bar's measures (toolbar.css): a button (and ⋮), the gap between
    items, the padding at each end, a separator with its margin. */
export interface BarSizes {
  readonly button: number;
  readonly gap: number;
  readonly padding: number;
  readonly separator: number;
}
export const BAR_SIZES: BarSizes = { button: 36, gap: 4, padding: 4, separator: 5 };

/** The bar as shown: the separator only between two tools. */
export function visibleBar(bar: readonly string[]): string[] {
  return bar.filter((id, i) => id !== SEPARATOR || (i > 0 && i < bar.length - 1));
}

/** The bar's width with these items shown, and ⋮ after them. */
export function barWidth(shown: readonly string[], s: BarSizes = BAR_SIZES): number {
  const items = [...shown.map((id) => (id === SEPARATOR ? s.separator : s.button)), s.button];
  return 2 * s.padding + items.reduce((a, b) => a + b, 0) + (items.length - 1) * s.gap;
}

/**
 * Never wider than `room` (owner, 2026-10-22: the bar never overflows):
 * what the bar shows, and the pinned tools that don't fit now, from its
 * end (Select always stays). Those show in the ⋮ menu while the window is
 * this narrow; the layout itself doesn't change, so a wider window brings
 * them back.
 */
export function fitBar(bar: readonly string[], room: number, s: BarSizes = BAR_SIZES): { shown: string[]; spilled: string[] } {
  let shown = visibleBar(bar);
  const spilled: string[] = [];
  while (barWidth(shown, s) > room) {
    const i = shown.findLastIndex((id) => !FIXED_ON_BAR.has(id));
    if (i < 0) break;
    spilled.unshift(shown[i]);
    shown = visibleBar(shown.filter((_, j) => j !== i));
  }
  return { shown, spilled };
}
