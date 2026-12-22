import { useEffect, useSyncExternalStore } from "react";

import { askStore, visible } from "../bets/askStore";
import { keepAnswer, keptAnswer } from "../bets/keptAnswers";
import { listed, NO_MARKS, opened, usableInjuries, type Injuries, type Marks, type Watched } from "./injuries";

// GT-80: ESPN's injury list for the Injuries widgets on screen: one list for the whole page, asked once however many
// widgets show it, then again only when the tab comes back or on ⟳ (never on a timer, at most every 30 seconds:
// ../bets/askStore.ts). The site's /api/injuries makes it short and keeps it 3 minutes.

const URL_ = "/api/injuries";
const KEY = "now";
const KEPT = "gauntlet:injuries:list:";
const MARKS = "gauntlet:injuries:marks";
const WATCHED = "gauntlet:injuries:watched";

function read<T>(key: string, or: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T | null) ?? or;
  } catch {
    return or;
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    // Storage full: kept for this visit only.
  }
}

/** A value shared by every widget on the page. */
function shared<T>(first: () => T) {
  let v: T | undefined;
  const subs = new Set<() => void>();
  const get = (): T => (v ??= first());
  return {
    get,
    set(next: T) {
      v = next;
      subs.forEach((f) => f());
    },
    use: () =>
      useSyncExternalStore((f) => {
        subs.add(f);
        return () => void subs.delete(f);
      }, get),
  };
}

const marks = shared<Marks>(() => opened(read(MARKS, NO_MARKS), Date.now()));
const setMarks = (m: Marks) => {
  marks.set(m);
  write(MARKS, m);
};
export const useMarks = marks.use;

const list = askStore<Injuries, true>({
  valid: () => true,
  address: () => URL_,
  usable: (v) => usableInjuries(v),
  kept: (key) => keptAnswer(KEPT, key),
  // Called for a list other than the one before it.
  keep: (key, answer) => {
    const before = usableInjuries(keptAnswer(KEPT, key));
    setMarks(listed(marks.get(), before?.players ?? null, answer.players, Date.now()));
    keepAnswer(KEPT, key, answer, 1);
  },
  readerNow: () => true,
});
export const refreshInjuries = () => list.refresh(true, KEY);

// ---- The time now, for "2 h ago": moves on when the tab comes back and with each list, never by itself ----
const clock = shared<number>(() => Date.now());

let watching = 0;
function tab() {
  if (visible()) {
    setMarks(opened(marks.get(), Date.now()));
    clock.set(Date.now());
    refreshInjuries();
  } else setMarks({ ...marks.get(), seen: Date.now() });
}
const leave = () => setMarks({ ...marks.get(), seen: Date.now() });

/** The list, for a live widget: the one kept in this browser at once, then ESPN's. */
export function useInjuries() {
  const d = list.use(KEY);
  useEffect(() => {
    list.showKept(true, KEY);
    if (list.get(KEY).status !== "ready") refreshInjuries();
    if (watching++ === 0) {
      document.addEventListener("visibilitychange", tab);
      window.addEventListener("pagehide", leave);
    }
    return () => {
      if (--watching === 0) {
        document.removeEventListener("visibilitychange", tab);
        window.removeEventListener("pagehide", leave);
      }
    };
  }, []);
  useEffect(() => clock.set(Date.now()), [d]);
  return { ...d, now: clock.use() };
}

// ---- The watched players: one list for every board ----
const readWatched = (): readonly Watched[] => {
  const v = read<unknown>(WATCHED, []);
  return Array.isArray(v) ? (v as Watched[]).filter((w) => w && [w.id, w.name, w.full, w.team].every((x) => typeof x === "string")) : [];
};
const watched = shared<readonly Watched[]>(readWatched);
// starred in another tab
window.addEventListener("storage", (e) => e.key === WATCHED && watched.set(readWatched()));
export const useWatched = watched.use;
export function setWatched(p: Watched, on: boolean) {
  const others = watched.get().filter((w) => w.id !== p.id);
  const next = on ? [...others, { id: p.id, name: p.name, full: p.full, team: p.team }] : others;
  watched.set(next);
  write(WATCHED, next);
}
