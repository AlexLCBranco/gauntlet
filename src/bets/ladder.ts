// Pure but for localStorage; tested in ladder.test.ts. GT-79: a ladder as bettracker answers it (GET
// /bets/api/ladders?id=, its BT-147), the list to pick one from (/bets/api/ladders; finished ones too, its BT-202), and the last answer of
// each ladder kept in this browser.
import { keepAnswer, keptAnswer } from "./keptAnswers";

/** bettracker's answer for one ladder, as far as the whiteboard reads it: its rows are the betkit's to draw. */
export interface LadderAnswer {
  readonly api: number;
  readonly ladder: { readonly id: string; readonly title: string; readonly rows: readonly unknown[] };
  readonly labelTones: Readonly<Record<string, unknown>>;
  /** Changes only when something in the answer changed. */
  readonly stamp: string;
}

/** How a ladder ended, in bettracker's words ("Dead", "Cashed H$ 850,00"); "" while it is played. */
export type Ending = string;

/** GT-137: what the bar on top of a ladder's board says. */
export interface LadderFacts {
  readonly name: string;
  readonly picks: string;
  readonly pill: { readonly label: string; readonly tone: string };
  /** "On rung 4". */
  readonly rung: string;
  /** "H$ 5.320,00 of H$ 20.000,00 · 26%", one per goal. */
  readonly goals: readonly string[];
  /** The bet that started it. */
  readonly from?: { readonly name: string; readonly how: string; readonly url: string };
  /** The ladder in bettracker. */
  readonly url: string;
  /** GT-142: its messages in SelfChat; "" from a bettracker before its BT-263. */
  readonly chat: string;
  /** The day of its last bet; "" = none yet. */
  readonly day: string;
  readonly ending: Ending;
}

/** A page of bettracker on this site. */
const betsPath = (v: unknown): string => (typeof v === "string" && /^\/bets(?=[/?]|$)/.test(v) ? v : "");

/** GT-142: the address of a ladder's messages in SelfChat, as bettracker gives it (its BT-263): never made here. */
export function ladderChat(a: LadderAnswer): string {
  const { chat } = a.ladder as { chat?: unknown };
  return typeof chat === "string" && chat.startsWith("https://") ? chat : "";
}

export function ladderFacts(a: LadderAnswer): LadderFacts {
  const l = a.ladder as unknown as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  const list = (v: unknown) => (Array.isArray(v) ? v.filter(isObj) : []);
  const [pill, status, from] = [l.pill, l.status, l.from].map((v) => (isObj(v) ? v : {})) as [Record<string, unknown>, Record<string, unknown>, Record<string, unknown>];
  const rungs = list(l.rungs);
  const last = rungs.at(-1);
  const over = ["dead", "cashed", "over"].includes(text(status.state));
  const n = rungs.length;
  const label = text(pill.label);
  return {
    name: text(l.title) || "Ladder",
    picks: text(l.picks),
    pill: { label, tone: text(pill.tone) },
    rung: !last ? "No bet yet" : over ? `Ended on rung ${n}` : last.result === "pending" ? `On rung ${n}` : `Rung ${n} won, rung ${n + 1} is next`,
    goals: list(l.bars).map((b) => text(b.text)).filter(Boolean),
    ...(betsPath(from.url) ? { from: { name: text(from.name), how: text(from.how), url: betsPath(from.url) } } : {}),
    url: betsPath(l.url),
    chat: ladderChat(a),
    day: text(last?.day),
    ending: over ? label || "Finished" : "",
  };
}

/** An open ladder in the list to pick from. */
export interface OpenLadder {
  readonly id: string;
  readonly title: string;
  /** Its bets, in order; "" with none yet. */
  readonly picks: string;
  /** "next: H$ 10.799,60 @ 2.03". */
  readonly line: string;
}

/** GT-123: a ladder that is over, in the same list. */
export interface FinishedLadder extends OpenLadder {
  /** How it ended, in bettracker's words: "Won", "Dead", "Cashed H$ 850,00" (its BT-228). */
  readonly result: string;
  /** bettracker's colour for it: "win", "loss", "neutral". */
  readonly tone: string;
  /** The day of its last bet, YYYY-MM-DD. */
  readonly day: string;
}

export interface LadderList {
  readonly open: readonly OpenLadder[];
  /** Newest first: bettracker gives the newest 50, a search finds the older ones. */
  readonly finished: readonly FinishedLadder[];
  /** How many more are over than `finished` holds. */
  readonly more: number;
}

/** The list's address and `api` (bettracker's src/betkit): the list is read with no kit loaded. */
export const LADDERS_URL = "/bets/api/ladders";
export const LADDERS_API = 1;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** The answer when it is one this kit can draw, for this ladder, else null. */
export function usableLadder(v: unknown, id: string, api: number): LadderAnswer | null {
  if (!isObj(v) || v.api !== api || typeof v.stamp !== "string" || !isObj(v.ladder)) return null;
  const l = v.ladder;
  if (l.id !== id || typeof l.title !== "string" || !Array.isArray(l.rows) || !Array.isArray(l.bars)) return null;
  return { ...(v as unknown as LadderAnswer), labelTones: isObj(v.labelTones) ? v.labelTones : {} };
}

/** The list's address; with `words`, only the ladders with those words in their name or picks, however old. */
export const laddersUrl = (words = ""): string => (words.trim() ? `${LADDERS_URL}?q=${encodeURIComponent(words.trim())}` : LADDERS_URL);

/** The ladders in bettracker's order, or null when the answer is not a list this code can read. */
export function ladderList(v: unknown): LadderList | null {
  if (!isObj(v) || v.api !== LADDERS_API || !Array.isArray(v.ladders)) return null;
  const text = (x: unknown) => (typeof x === "string" ? x : "");
  const usable = (list: unknown[]) => list.filter((l): l is Record<string, unknown> => isObj(l) && typeof l.id === "string" && l.id !== "");
  const item = (l: Record<string, unknown>): OpenLadder => ({ id: l.id as string, title: text(l.title) || "Ladder", picks: text(l.picks), line: text(l.line) });
  const over = (l: Record<string, unknown>): FinishedLadder => {
    const pill = isObj(l.pill) ? l.pill : {};
    return { ...item(l), result: text(pill.label), tone: text(pill.tone), day: text(l.day) };
  };
  return {
    open: usable(v.ladders).map(item),
    finished: Array.isArray(v.finished) ? usable(v.finished).map(over) : [],
    more: typeof v.finishedMore === "number" && v.finishedMore > 0 ? v.finishedMore : 0,
  };
}

const PREFIX = "gauntlet:bets-ladder:";
/** How many ladders' answers are kept: the ones kept longest ago go first. */
export const KEPT_LADDERS = 60;

export const keptLadder = (id: string, storage?: Pick<Storage, "getItem">): unknown => keptAnswer(PREFIX, id, storage);
export const keepLadder = (answer: LadderAnswer, now?: number, storage?: Storage): void => keepAnswer(PREFIX, answer.ladder.id, answer, KEPT_LADDERS, now, storage);
export function forgetLadder(id: string, storage: Pick<Storage, "removeItem"> = localStorage): void {
  try {
    storage.removeItem(PREFIX + id);
  } catch {
    // No storage: nothing was kept.
  }
}
