import { useSyncExternalStore } from "react";

import { checkBetKit, getBetKit, type BetKit } from "./betKit";
import { dayCardsAddress, keepDay, keptDay, usableDay, type DayCards } from "./betsDay";

// GT-27: the days' bets the Bets widgets on screen draw. One entry per day, shared by every widget of that day:
// it starts from the answer kept in this browser (betsDay.ts), so a widget draws at once, and bettracker is asked
// once per day however many widgets show it. A widget on another page is not drawn (tldraw draws the page in view
// only), so it asks nothing.
//
// GT-28, staying live: the days on screen are asked again when the tab comes back, when their page is opened and
// on a widget's refresh mark. Never on a timer, and at most one request per day every ASK_GAP_MS whatever asked
// for it (Vercel requests are a budget, and one through /bets likely counts on both sites): a request that comes
// too soon waits for its turn. Nothing is asked while the tab is hidden. An answer with the stamp of the one shown
// changes nothing on screen.

export interface DayState {
  /** The day's cards: bettracker's answer, or until it answers (and when it does not) the last one kept. */
  readonly answer: DayCards | null;
  /**
   * "idle": not asked yet; "loading": asked, no answer yet; "ready": `answer` is bettracker's answer now;
   * "login": bettracker wants its password first; "failed": bettracker did not answer (`answer` is then an old one).
   */
  readonly status: "idle" | "loading" | "ready" | "login" | "failed";
  /** GT-28: asked again too soon after the last time: bettracker is asked in a few seconds, by itself. */
  readonly waiting?: boolean;
}

/** GT-28: the shortest time between two requests for the same day. */
export const ASK_GAP_MS = 30_000;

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
  if (cur.answer === next.answer && cur.status === next.status && !cur.waiting === !next.waiting) return;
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

const askedAt = new Map<string, number>();
const later = new Map<string, ReturnType<typeof setTimeout>>();
const visible = () => document.visibilityState === "visible";

/**
 * GT-28: asks bettracker for a day now, or as soon as ASK_GAP_MS have passed since it was last asked (the day then
 * says it is `waiting`). Nothing while the tab is hidden: coming back asks. Every trigger goes through here: a
 * widget drawn (its page opened), the tab coming back, the refresh mark, "Try again".
 */
export function refreshDay(kit: BetKit, date: string): void {
  if (!visible() || asking.has(date) || later.has(date)) return;
  const wait = (askedAt.get(date) ?? -Infinity) + ASK_GAP_MS - Date.now();
  if (wait <= 0) return void askDay(kit, date);
  set(date, { ...get(date), waiting: true });
  later.set(
    date,
    setTimeout(() => {
      later.delete(date);
      set(date, { ...get(date), waiting: false });
      // only for a day still on screen, with the kit of now
      const now = getBetKit();
      if (subs.get(date)?.size && now.status === "ready") refreshDay(now.kit, date);
    }, wait),
  );
}

// While any Bets widget is on screen: when the tab comes back, every day on screen is asked again (so the cards show
// after logging in to bettracker in another tab, or settling a bet there) and a newer kit is looked for.
let watching = 0;
function tabBack() {
  const now = getBetKit();
  if (!visible() || now.status !== "ready") return;
  for (const [date, s] of subs) if (s.size) refreshDay(now.kit, date);
  void checkBetKit();
}
/** Call while a live Bets widget is on screen (its effect); returns the stop. */
export function watchBets(): () => void {
  if (watching++ === 0) document.addEventListener("visibilitychange", tabBack);
  return () => {
    if (--watching === 0) document.removeEventListener("visibilitychange", tabBack);
  };
}

/** The refresh mark: the day asked again, and a newer kit looked for. */
export function refreshNow(kit: BetKit, date: string): void {
  refreshDay(kit, date);
  void checkBetKit();
}

/** Asks bettracker for a day (refreshDay decides when), unless it is being asked now. An answer with the stamp of
    the one shown changes nothing on screen (the same object stays). */
function askDay(kit: BetKit, date: string): Promise<void> {
  const running = asking.get(date);
  if (running) return running;
  const cur = get(date);
  askedAt.set(date, Date.now());
  // Cards on screen stay as they are while bettracker is asked again; without any, the widget says it is waiting.
  if (cur.status === "idle" || !cur.answer) set(date, { ...cur, status: "loading" });
  const p = (async () => {
    let next: DayState;
    try {
      const r = await fetch(dayCardsAddress(kit.dayCardsUrl, date), { cache: "no-cache", credentials: "same-origin" });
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
