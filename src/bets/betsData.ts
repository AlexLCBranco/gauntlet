import { useSyncExternalStore } from "react";

import type { BetKit } from "./betKit";
import { keepDay, keptDay, usableDay, type DayCards } from "./betsDay";

// GT-27: the days' bets the Bets widgets on screen draw. One entry per day, shared by every widget of that day:
// it starts from the answer kept in this browser (betsDay.ts), so a widget draws at once, and bettracker is asked
// once per day however many widgets show it. A widget on another page is not drawn (tldraw draws the page in view
// only), so it asks nothing.

export interface DayState {
  /** The day's cards: bettracker's answer, or until it answers (and when it does not) the last one kept. */
  readonly answer: DayCards | null;
  /**
   * "idle": not asked yet; "loading": asked, no answer yet; "ready": `answer` is bettracker's answer now;
   * "login": bettracker wants its password first; "failed": bettracker did not answer (`answer` is then an old one).
   */
  readonly status: "idle" | "loading" | "ready" | "login" | "failed";
}

const days = new Map<string, DayState>();
const subs = new Map<string, Set<() => void>>();
const asking = new Map<string, Promise<void>>();

/** The kept answer waits for the kit (its `api` says whether it can be drawn): read when first asked for with one. */
const kept = new Set<string>();

function get(date: string): DayState {
  let d = days.get(date);
  if (!d) days.set(date, (d = { answer: null, status: "idle" }));
  return d;
}
function set(date: string, next: DayState) {
  const cur = get(date);
  if (cur.answer === next.answer && cur.status === next.status) return;
  days.set(date, next);
  subs.get(date)?.forEach((f) => f());
}
function subscribe(date: string, fn: () => void) {
  let s = subs.get(date);
  if (!s) subs.set(date, (s = new Set()));
  s.add(fn);
  return () => void s.delete(fn);
}

/** A day's state, for a widget of that day. */
export function useDay(date: string): DayState {
  return useSyncExternalStore(
    (fn) => subscribe(date, fn),
    () => get(date),
  );
}

/** What a day has now, without asking (the archive file keeps it: ../archive/archive.ts). */
export const dayNow = (date: string): DayCards | null => days.get(date)?.answer ?? null;

/** The answer kept in this browser, shown until bettracker answers: read once per day, with the kit that draws it. */
export function showKept(kit: BetKit, date: string): void {
  if (kept.has(date)) return;
  kept.add(date);
  const cur = get(date);
  if (cur.answer) return;
  const answer = usableDay(keptDay(date), date, kit.DAY_CARDS_API);
  if (answer) set(date, { ...cur, answer });
}

/**
 * Asks bettracker for a day, unless it was asked already (`again`: ask once more) or is being asked now. An answer
 * with the stamp of the one shown changes nothing on screen (the same object stays).
 */
export function askDay(kit: BetKit, date: string, again = false): Promise<void> {
  const running = asking.get(date);
  if (running) return running;
  const cur = get(date);
  if (!again && cur.status !== "idle") return Promise.resolve();
  // Cards on screen stay as they are while bettracker is asked again; without any, the widget says it is waiting.
  if (cur.status === "idle" || !cur.answer) set(date, { ...cur, status: "loading" });
  const p = (async () => {
    let next: DayState;
    try {
      const r = await fetch(kit.dayCardsUrl(date), { cache: "no-cache", credentials: "same-origin" });
      const was = get(date).answer;
      if (r.status === 401) next = { answer: was, status: "login" };
      else if (!r.ok) next = { answer: was, status: "failed" };
      else {
        const answer = usableDay(await r.json(), date, kit.DAY_CARDS_API);
        if (!answer) next = { answer: was, status: "failed" };
        else {
          if (answer.stamp !== was?.stamp) keepDay(answer);
          next = { answer: was && answer.stamp === was.stamp ? was : answer, status: "ready" };
        }
      }
    } catch {
      next = { answer: get(date).answer, status: "failed" };
    }
    set(date, next);
  })().finally(() => void asking.delete(date));
  asking.set(date, p);
  return p;
}
