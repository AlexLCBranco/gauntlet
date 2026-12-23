import { useSyncExternalStore } from "react";

// What the Bets widgets (a day, GT-27) and the Ladder widgets (a ladder, GT-79) on screen draw: one entry per day or
// ladder, shared by every widget that shows it. It starts from the answer kept in this browser, so a widget draws at
// once, and bettracker is asked once however many widgets show it. A widget on another page is not drawn (tldraw draws
// the page in view only), so it asks nothing.
//
// GT-28, staying live: never on a timer, and at most one request per entry every ASK_GAP_MS whatever asked for it
// (Vercel requests are a budget, and one through /bets likely counts on both sites): a request that comes too soon
// waits for its turn. Nothing is asked while the tab is hidden. An answer with the stamp of the one shown changes
// nothing on screen.

export interface Asked<A> {
  /** bettracker's answer, or until it answers (and when it does not) the last one kept. */
  readonly answer: A | null;
  /**
   * "idle": not asked yet; "loading": asked, no answer yet; "ready": `answer` is bettracker's answer now;
   * "login": bettracker wants its password first; "failed": bettracker did not answer (`answer` is then an old one);
   * "gone": bettracker says there is no such thing (a deleted ladder).
   */
  readonly status: "idle" | "loading" | "ready" | "login" | "failed" | "gone";
  /** GT-28: asked again too soon after the last time: bettracker is asked in a few seconds, by itself. */
  readonly waiting?: boolean;
}

/** GT-28: the shortest time between two requests for the same thing. */
export const ASK_GAP_MS = 30_000;

export const visible = () => document.visibilityState === "visible";

/** `R`: what asking needs of the kit. */
export interface AskOptions<A, R> {
  /** Whether this key can be asked for at all. */
  valid(key: string): boolean;
  address(reader: R, key: string): string;
  /** The answer when the kit can draw it, else null. */
  usable(v: unknown, key: string, reader: R): A | null;
  /** The answers kept in this browser. */
  kept(key: string): unknown;
  keep(key: string, answer: A): void;
  /** Set when bettracker can say "there is none" (404): what was kept is let go. */
  forget?(key: string): void;
  /** The reader of now, for a request that waited; null: none, so nothing is asked. */
  readerNow(): R | null;
}

export function askStore<A extends { readonly stamp: string }, R>(o: AskOptions<A, R>) {
  type State = Asked<A>;
  const entries = new Map<string, State>();
  const subs = new Map<string, Set<() => void>>();
  const asking = new Map<string, Promise<void>>();
  /** The kept answer waits for the kit (its `api` says whether it can be drawn): read when first asked for with one. */
  const keptRead = new Set<string>();
  const askedAt = new Map<string, number>();
  /** GT-90: how often an answer was changed here: one asked before the change does not know it. */
  const patched = new Map<string, number>();
  const later = new Map<string, ReturnType<typeof setTimeout>>();

  function get(key: string): State {
    let d = entries.get(key);
    if (!d) entries.set(key, (d = { answer: null, status: "idle" }));
    return d;
  }
  function set(key: string, next: State) {
    const cur = get(key);
    if (cur.answer === next.answer && cur.status === next.status && !cur.waiting === !next.waiting) return;
    entries.set(key, next);
    subs.get(key)?.forEach((f) => f());
  }
  function subscribe(key: string, fn: () => void) {
    let s = subs.get(key);
    if (!s) subs.set(key, (s = new Set()));
    s.add(fn);
    return () => void s.delete(fn);
  }

  /** The answer kept in this browser, shown until bettracker answers: read once per key, with the kit that draws it. */
  function showKept(reader: R, key: string): void {
    if (keptRead.has(key)) return;
    keptRead.add(key);
    const cur = get(key);
    if (cur.answer) return;
    const answer = o.usable(o.kept(key), key, reader);
    if (answer) set(key, { ...cur, answer });
  }

  /**
   * GT-28: asks bettracker now, or as soon as ASK_GAP_MS have passed since it was last asked for this (the entry then
   * says it is `waiting`). Nothing while the tab is hidden: coming back asks. Every trigger goes through here: a
   * widget drawn (its page opened), the tab coming back, the refresh mark, "Try again".
   */
  function refresh(reader: R, key: string): void {
    if (!visible() || !o.valid(key) || asking.has(key) || later.has(key)) return;
    const wait = (askedAt.get(key) ?? -Infinity) + ASK_GAP_MS - Date.now();
    if (wait <= 0) return void ask(reader, key);
    set(key, { ...get(key), waiting: true });
    later.set(
      key,
      setTimeout(() => {
        later.delete(key);
        set(key, { ...get(key), waiting: false });
        // only for one still on screen, with the kit of now
        const now = o.readerNow();
        if (now && subs.get(key)?.size) refresh(now, key);
      }, wait),
    );
  }

  /** Asks bettracker (refresh decides when). An answer with the stamp of the one shown changes nothing on screen (the
      same object stays). */
  function ask(reader: R, key: string): void {
    const cur = get(key);
    askedAt.set(key, Date.now());
    const before = patched.get(key);
    // What is on screen stays as it is while bettracker is asked again; without any, the widget says it is waiting.
    if (cur.status === "idle" || !cur.answer) set(key, { ...cur, status: "loading" });
    const p = (async () => {
      let next: State;
      try {
        const r = await fetch(o.address(reader, key), { cache: "no-cache", credentials: "same-origin" });
        if (r.status === 401) next = { answer: get(key).answer, status: "login" };
        // bettracker's own "there is none" is JSON; any other 404 (a site that is down) is no answer
        else if (r.status === 404 && o.forget && typeof ((await r.json()) as { error?: unknown } | null)?.error === "string") {
          o.forget(key);
          next = { answer: null, status: "gone" };
        } else if (!r.ok) next = { answer: get(key).answer, status: "failed" };
        else {
          const answer = o.usable(await r.json(), key, reader);
          // only now: it may have been changed here while the answer was read
          const was = get(key).answer;
          if (answer && patched.get(key) !== before) {
            next = { answer: was, status: "ready" };
            setTimeout(() => refresh(reader, key));
          } else if (!answer) next = { answer: was, status: "failed" };
          else {
            if (answer.stamp !== was?.stamp) o.keep(key, answer);
            next = { answer: was && answer.stamp === was.stamp ? was : answer, status: "ready" };
          }
        }
      } catch {
        next = { answer: get(key).answer, status: "failed" };
      }
      set(key, next);
    })().finally(() => void asking.delete(key));
    asking.set(key, p);
  }

  return {
    get,
    /** GT-90: the answer with something in it that was just saved, until bettracker is asked again (its stamp is then another). */
    patch(key: string, change: (was: A) => A): void {
      const cur = get(key);
      if (!cur.answer) return;
      const n = (patched.get(key) ?? 0) + 1;
      patched.set(key, n);
      const answer = { ...change(cur.answer), stamp: `${cur.answer.stamp}+${n}` };
      o.keep(key, answer);
      set(key, { ...cur, answer });
    },
    /** An entry's state, for a widget that shows it. */
    use: (key: string): State =>
      useSyncExternalStore(
        (fn) => subscribe(key, fn),
        () => get(key),
      ),
    /** What there is now, without asking. */
    now: (key: string): A | null => entries.get(key)?.answer ?? null,
    showKept,
    refresh,
    /** Every one on screen, asked again. */
    refreshShown(): void {
      const reader = o.readerNow();
      if (reader) for (const [key, s] of subs) if (s.size) refresh(reader, key);
    },
    isAsking: (key: string) => asking.has(key),
    /** Asked less than ASK_GAP_MS ago. */
    justAsked: (key: string) => Date.now() - (askedAt.get(key) ?? -Infinity) < ASK_GAP_MS,
  };
}
