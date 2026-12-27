import type { Ending } from "../bets/ladder";

// GT-137: a board for one ladder, built as a game's board is (gameBoards.ts): a whiteboard document of its own, opened
// at `/?ladder=<the ladder's id in bettracker>`, and one line about it in a small list in localStorage. It is tied to
// no day while the ladder is played; once the ladder is over it is listed under the day of its last bet.

export const LADDER_BOARDS_KEY = "gauntlet:ladder-boards";
/** The address word (bettracker's Board button opens it: its BT-245). */
export const LADDER_PARAM = "ladder";

export interface LadderBoard {
  /** The ladder's name and its picks in order, as bettracker last said them. */
  readonly name: string;
  readonly picks: string;
  /** When the board was made (ms). */
  readonly made: number;
  /** The day of its last bet, YYYY-MM-DD; "" = no bet yet. */
  readonly day: string;
  /** How it ended ("Dead", "Cashed H$ 850,00"); absent while it is played. */
  readonly over?: string;
}
export type ListedLadder = LadderBoard & { readonly id: string };

/** A ladder's id as it may stand in an address and a database name. */
export const isLadderId = (id: string | null | undefined): id is string => !!id && /^[\w-]{1,64}$/.test(id);
export const ladderDocKey = (id: string) => `gauntlet-ladder-${id}`;
export const ladderAddress = (id: string) => `/?${LADDER_PARAM}=${encodeURIComponent(id)}`;
export function ladderOfAddress(search: string): string | null {
  const id = new URLSearchParams(search).get(LADDER_PARAM);
  return isLadderId(id) ? id : null;
}

type Store = Pick<Storage, "getItem" | "setItem">;
const local = (): Store | null => {
  try {
    return localStorage;
  } catch {
    return null;
  }
};
const text = (v: unknown) => (typeof v === "string" ? v : "");

/** Every ladder board (an unreadable list: none). */
export function readLadderBoards(store: Store | null = local()): Record<string, LadderBoard> {
  try {
    const all = JSON.parse(store?.getItem(LADDER_BOARDS_KEY) ?? "null") as unknown;
    if (!all || typeof all !== "object" || Array.isArray(all)) return {};
    const out: Record<string, LadderBoard> = {};
    for (const [id, b] of Object.entries(all as Record<string, Partial<LadderBoard> | null>)) {
      if (!isLadderId(id) || !b || typeof b !== "object") continue;
      out[id] = { name: text(b.name) || "Ladder", picks: text(b.picks), made: Number(b.made) || 0, day: text(b.day), ...(text(b.over) ? { over: text(b.over) } : {}) };
    }
    return out;
  } catch {
    return {};
  }
}

const listeners = new Set<() => void>();
function write(all: Record<string, LadderBoard>, store: Store | null) {
  try {
    store?.setItem(LADDER_BOARDS_KEY, JSON.stringify(all));
  } catch {
    // No room: the board still opens; it is only not listed.
  }
  listeners.forEach((f) => f());
}

/** Puts a ladder in the list (a click on "Board"); one already there keeps what it had. */
export function addLadderBoard(id: string, about: { readonly name: string; readonly picks?: string }, store: Store | null = local(), now = Date.now()): void {
  const all = readLadderBoards(store);
  if (!all[id] && isLadderId(id)) write({ ...all, [id]: { name: about.name || "Ladder", picks: about.picks ?? "", made: now, day: "" } }, store);
}

/** What bettracker says of a ladder now; nothing for one with no board, or when nothing changed. */
export interface LadderNews {
  readonly name: string;
  readonly picks: string;
  readonly day: string;
  readonly ending: Ending;
}
export function noteLadder(id: string, news: LadderNews, store: Store | null = local()): void {
  const all = readLadderBoards(store);
  const had = all[id];
  if (!had) return;
  const next: LadderBoard = { name: news.name || had.name, picks: news.picks || had.picks, made: had.made, day: news.day || had.day, ...(news.ending ? { over: news.ending } : {}) };
  if (JSON.stringify(next) !== JSON.stringify(had)) write({ ...all, [id]: next }, store);
}
/** bettracker has no such ladder any more: its board (the owner's writing) stays, among the finished ones. */
export function noteLadderGone(id: string, store: Store | null = local()): void {
  const had = readLadderBoards(store)[id];
  if (had) noteLadder(id, { ...had, ending: "Not in bettracker any more" }, store);
}
export function removeLadderBoard(id: string, store: Store | null = local()): void {
  const { [id]: gone, ...rest } = readLadderBoards(store);
  if (gone) write(rest, store);
}

/** The day a finished ladder's board is listed under: its last bet's, else (it never had one) the day the board was made. */
export const listedOn = (b: Pick<LadderBoard, "day" | "made">) => b.day || new Date(b.made).toLocaleDateString("en-CA");

/** The ladders still played, the board made last first; and the finished ones, newest day first. */
export function ladderBoardList(all: Record<string, LadderBoard>): { open: ListedLadder[]; over: ListedLadder[] } {
  const list = Object.entries(all).map(([id, b]) => ({ ...b, id })).sort((a, b) => b.made - a.made);
  return { open: list.filter((b) => !b.over), over: list.filter((b) => b.over).sort((a, b) => listedOn(b).localeCompare(listedOn(a))) };
}

/** The list as it is stored: the same text until it changes. */
export const ladderBoardsText = () => local()?.getItem(LADDER_BOARDS_KEY) ?? "";
/** Calls `fn` when the list changes, in this tab or another. */
export function subscribeLadderBoards(fn: () => void): () => void {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === LADDER_BOARDS_KEY || e.key === null) fn();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

/** The ladder whose board this tab shows. Read once: changing it is a new page load. */
export const CURRENT_LADDER: string | null = typeof location === "undefined" ? null : ladderOfAddress(location.search);

/** Opens a ladder's board in this tab, making it first if it has none. */
export function openLadderBoard(id: string, about: { readonly name: string; readonly picks?: string }): void {
  if (!isLadderId(id)) return;
  addLadderBoard(id, about);
  window.location.assign(ladderAddress(id));
}
