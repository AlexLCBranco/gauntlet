// Pure but for localStorage; tested in ladder.test.ts. GT-79: a ladder as bettracker answers it (GET
// /bets/api/ladders?id=, its BT-147), the list of open ones to pick from (/bets/api/ladders), and the last answer of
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

/** An open ladder in the list to pick from. */
export interface OpenLadder {
  readonly id: string;
  readonly title: string;
  /** Its bets, in order; "" with none yet. */
  readonly picks: string;
  /** "next: H$ 10.799,60 @ 2.03". */
  readonly line: string;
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

/** The open ladders in bettracker's order, or null when the answer is not a list this code can read. */
export function openLadders(v: unknown): OpenLadder[] | null {
  if (!isObj(v) || v.api !== LADDERS_API || !Array.isArray(v.ladders)) return null;
  const text = (x: unknown) => (typeof x === "string" ? x : "");
  return v.ladders.filter((l): l is Record<string, unknown> => isObj(l) && typeof l.id === "string" && l.id !== "").map((l) => ({ id: l.id as string, title: text(l.title) || "Ladder", picks: text(l.picks), line: text(l.line) }));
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
