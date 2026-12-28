// GT-60: a board for every NBA game. A game board is a whiteboard document of its own (its own tldraw
// `persistenceKey`, made from the game's id), opened at `/?game=<id>`. It is never pages inside the main whiteboard,
// so the main whiteboard loads nothing of it: what the main whiteboard knows of game boards is only this small list
// in localStorage (which games have one, and what to call them), read when a Slate draws its cards.

// GT-145: a football match has a board too, made and kept the same way. In the list, and wherever a board is named by its
// id, a match goes by `matchKey` ("m-401876543": footykit's own match id behind "m-"; an NBA id is only digits); its
// address is `/?match=<footykit's match id>`.

/** The list of game boards: game id → what the board is about. */
export const GAME_BOARDS_KEY = "gauntlet:game-boards";
/** The address word that opens a game board: `/?game=0022600123`. */
export const GAME_PARAM = "game";
/** GT-145: the address word that opens a football match's board: `/?match=401876543`. */
export const MATCH_PARAM = "match";
const MATCH = "m-";
/** A football match's id in the list of boards, from footykit's match id. */
export const matchKey = (id: string) => `${MATCH}${id}`;
/** footykit's id of the match this board is of; null: an NBA game's board. */
export const matchIdOf = (key: string | null | undefined): string | null => (key?.startsWith(MATCH) ? key.slice(MATCH.length) : null);

export type GameBoard = {
  /** The away team ("Knicks"). */
  away: string;
  /** The home team ("Rockets"). */
  home: string;
  /** The game's day (the NBA's date, YYYY-MM-DD). */
  day: string;
  /** When the board was made (ms). */
  made: number;
  /** GT-72: the game's score is hidden in the bar on top of its board ("Hide score"). */
  hideScore?: boolean;
  /** GT-95: the season series' box is on the board. */
  series?: SeriesBox;
  /** GT-132: the rosters on page 1: "new" = to be put there at the first opening, "put" = done once (they may be gone
      since). A board from before has neither. */
  rosters?: "new" | "put";
  /** GT-145: a football match: its home team is named first ("Arsenal x Chelsea"). */
  football?: true;
  /** GT-145: every way footykit writes the match's two teams, to know the bets on it by. */
  names?: readonly string[];
};

/** GT-95: a player who is out, as the series' box names him. */
export type OutPlayer = { id: number; name: string; full: string; team: string };
/** GT-95: where the season series' box stands (window pixels), and who was out when last seen before the game's start. */
export type SeriesBox = { x: number; y: number; out?: OutPlayer[] };

function seriesBoxOf(v: unknown): SeriesBox | undefined {
  const b = v as Partial<SeriesBox> | null | undefined;
  if (!b || !Number.isFinite(b.x) || !Number.isFinite(b.y)) return undefined;
  const out = Array.isArray(b.out) ? b.out.filter((p) => p && typeof p.id === "number" && [p.name, p.full, p.team].every((x) => typeof x === "string")) : undefined;
  return { x: b.x!, y: b.y!, ...(out && { out }) };
}

/** An NBA game id as it may stand in an address and a database name (letters, digits, - and _). */
export const isGameId = (id: string | null | undefined): id is string => !!id && /^[\w-]{1,40}$/.test(id);

/** The game board's own tldraw document key (IndexedDB `TLDRAW_DOCUMENT_v2<key>`). */
export const gameDocKey = (id: string) => (matchIdOf(id) ? `gauntlet-match-${matchIdOf(id)}` : `gauntlet-game-${id}`);

/** Where a game's board opens. */
export const gameAddress = (id: string) => `/?${matchIdOf(id) ? MATCH_PARAM : GAME_PARAM}=${encodeURIComponent(matchIdOf(id) ?? id)}`;

/**
 * GT-73: the way back from a game's board: the whiteboard, on the page of the game's day when it has one (dayLink.ts:
 * `from=game` makes it say nothing when there is none).
 */
export const backAddress = (day: string | undefined) => (day ? `/?date=${encodeURIComponent(day)}&from=${GAME_PARAM}` : "/");

/** GT-73: the board `step` places after this one among its night's (round and round), or null: the night has no other. */
export function stepGame(night: readonly { id: string }[], id: string, step: 1 | -1): string | null {
  const at = night.findIndex((g) => g.id === id);
  if (at < 0 || night.length < 2) return null;
  return night[(at + step + night.length) % night.length]!.id;
}

/** The game whose board this address opens, or null: the main whiteboard. */
export function gameOfAddress(search: string): string | null {
  const q = new URLSearchParams(search);
  const match = q.get(MATCH_PARAM);
  if (match) return isGameId(match) && isGameId(matchKey(match)) ? matchKey(match) : null;
  const id = q.get(GAME_PARAM);
  return isGameId(id) && !matchIdOf(id) ? id : null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "14 Dec" for "2026-12-14"; the text as it is when it is not a day. */
export function shortDay(day: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return day;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] ?? m[2]}`;
}

/** "Fri 18 Dec" for "2026-12-18"; the text as it is when it is not a day. */
export function longDay(day: string): string {
  const at = Date.parse(`${day}T12:00:00Z`);
  return Number.isNaN(at) ? day : `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(at).getUTCDay()]} ${shortDay(day)}`;
}

type Teams = Pick<GameBoard, "away" | "home" | "football">;
/** "Knicks @ Rockets"; a football match, home team first: "Arsenal x Chelsea". */
export const teamsText = (g: Teams) => (g.football ? `${g.home || "TBD"} x ${g.away || "TBD"}` : `${g.away || "TBD"} @ ${g.home || "TBD"}`);

/** "Knicks @ Rockets · 14 Dec". */
export function gameLabel(g: Teams & Pick<GameBoard, "day">): string {
  const teams = teamsText(g);
  return g.day ? `${teams} · ${shortDay(g.day)}` : teams;
}

type Store = Pick<Storage, "getItem" | "setItem">;
const local = (): Store | null => {
  try {
    return localStorage;
  } catch {
    return null;
  }
};

/** Every game board in the list (an unreadable list: none). */
export function readGameBoards(store: Store | null = local()): Record<string, GameBoard> {
  try {
    const raw = store?.getItem(GAME_BOARDS_KEY);
    const all = raw ? (JSON.parse(raw) as unknown) : null;
    if (!all || typeof all !== "object" || Array.isArray(all)) return {};
    const out: Record<string, GameBoard> = {};
    for (const [id, g] of Object.entries(all as Record<string, Partial<GameBoard>>)) {
      if (!isGameId(id) || !g || typeof g !== "object") continue;
      const series = seriesBoxOf(g.series);
      out[id] = { away: String(g.away ?? ""), home: String(g.home ?? ""), day: String(g.day ?? ""), made: Number(g.made) || 0, ...(g.hideScore ? { hideScore: true } : {}), ...(series && { series }), ...(g.rosters === "new" || g.rosters === "put" ? { rosters: g.rosters } : {}), ...(matchIdOf(id) ? { football: true, names: Array.isArray(g.names) ? g.names.filter((n) => typeof n === "string") : [] } : {}) };
    }
    return out;
  } catch {
    return {};
  }
}

function write(all: Record<string, GameBoard>, store: Store | null) {
  try {
    store?.setItem(GAME_BOARDS_KEY, JSON.stringify(all));
  } catch {
    // No room: the board still opens; its card just has no mark.
  }
  listeners.forEach((f) => f());
}

/** Puts a game in the list (the click on its Board button); one already there keeps what it had. */
export function addGameBoard(id: string, g: Omit<GameBoard, "made">, store: Store | null = local(), now = Date.now()): GameBoard {
  const all = readGameBoards(store);
  const had = all[id];
  if (had) return had;
  const made: GameBoard = { ...g, made: now, ...(matchIdOf(id) ? {} : { rosters: "new" }) };
  write({ ...all, [id]: made }, store);
  return made;
}

/** GT-132: the rosters were put on the board's first page (or were there): never again by themselves. */
export function setRostersPut(id: string, store: Store | null = local()) {
  const all = readGameBoards(store);
  if (all[id]) write({ ...all, [id]: { ...all[id]!, rosters: "put" } }, store);
}

/** Hides or shows the game's score in its board's bar (GT-72). */
export function setGameScores(id: string, hideScore: boolean, store: Store | null = local()) {
  const all = readGameBoards(store);
  if (!all[id]) return;
  write({ ...all, [id]: { ...all[id]!, hideScore } }, store);
}

/** GT-95: puts the season series' box on the game's board, or changes it. */
export function setSeriesBox(id: string, box: SeriesBox, store: Store | null = local()) {
  const all = readGameBoards(store);
  if (all[id]) write({ ...all, [id]: { ...all[id]!, series: box } }, store);
}
/** GT-95: takes the box off the board (its ✕). */
export function closeSeriesBox(id: string, store: Store | null = local()) {
  const all = readGameBoards(store);
  if (!all[id]?.series) return;
  const { series: _gone, ...rest } = all[id]!;
  write({ ...all, [id]: rest }, store);
}

const listeners = new Set<() => void>();
let ids: ReadonlySet<string> | null = null;
let raw: string | null | undefined;

/** The ids of the games that have a board; the same set until the list changes. */
export function gameBoardIds(): ReadonlySet<string> {
  const now = local()?.getItem(GAME_BOARDS_KEY) ?? null;
  if (!ids || now !== raw) {
    raw = now;
    ids = new Set(Object.keys(readGameBoards()));
  }
  return ids;
}

/** Calls `fn` when the list changes, in this tab or another. */
export function subscribeGameBoards(fn: () => void): () => void {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === GAME_BOARDS_KEY || e.key === null) fn();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

/** The game (or, GT-145, the match: `matchKey`) whose board this tab shows (null: the main whiteboard). Read once: changing it is a new page load. */
export const CURRENT_GAME: string | null = typeof location === "undefined" ? null : gameOfAddress(location.search);
/** GT-145: this tab shows a football match's board: footykit's match id. */
export const CURRENT_MATCH: string | null = matchIdOf(CURRENT_GAME);

// ---- GT-61: the list of game boards, and deleting one ----

/** A game board as the list shows it. */
export type ListedGame = GameBoard & { id: string };

/** Every game board, newest day first; on the same day, the one made last first. */
export function gameBoardList(all: Record<string, GameBoard> = readGameBoards()): ListedGame[] {
  return Object.entries(all)
    .map(([id, g]) => ({ ...g, id }))
    .sort((a, b) => (a.day === b.day ? b.made - a.made : a.day < b.day ? 1 : -1));
}

/** "1 page", "3 pages"; null (not read yet): no words. */
export const pagesWords = (pages: number | null | undefined) => (pages == null ? "" : `${pages} ${pages === 1 ? "page" : "pages"}`);

/** "14 Dec · Knicks @ Rockets · 3 pages": a game board's line in the list. */
export function gameListLine(g: Teams & Pick<GameBoard, "day">, pages?: number | null): string {
  return [g.day ? shortDay(g.day) : "", teamsText(g), pagesWords(pages)].filter(Boolean).join(" · ");
}

/** The game boards of one day (newest made first). */
export const gameBoardsOfDay = (day: string, all: Record<string, GameBoard> = readGameBoards()) => gameBoardList(all).filter((g) => g.day === day);

/** Takes a game out of the list (its board was deleted): its card's mark goes. */
export function removeGameBoard(id: string, store: Store | null = local()) {
  const all = readGameBoards(store);
  if (!all[id]) return;
  const { [id]: _gone, ...rest } = all;
  write(rest, store);
}
