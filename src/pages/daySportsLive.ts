import { useEffect, useMemo, useSyncExternalStore } from "react";

import { SNAP_URL, type Snap } from "../games/matchBoards";
import { footballDays, hasTennis, nbaDays, sportsOn, type Sport, type SportDays } from "./daySports";

// GT-162: the days each sport plays on, kept in this browser. The two files are asked for only while a day's board is
// shown, and at most every few hours (Vercel requests are a budget; a game rarely changes its day).

/** calendarkit's schedule file (src/archive/archive.ts has the same address, in a part loaded only when needed). */
const SCHEDULE_URL = "/calendar/data/schedule.json";
const KEY = "gauntlet:sport-days";
const FRESH_MS = 6 * 3_600_000;
/** After a file that did not come: not again before this. */
const AGAIN_MS = 5 * 60_000;

interface Kept extends SportDays {
  /** When each file was read (ms). */
  readonly at?: { readonly nba?: number; readonly football?: number };
}
const subs = new Set<() => void>();
const read = (): string => {
  try {
    return localStorage.getItem(KEY) ?? "{}";
  } catch {
    return "{}";
  }
};
let kept = typeof localStorage === "undefined" ? "{}" : read();
const parse = (text: string): Kept => {
  try {
    const v = JSON.parse(text) as Kept | null;
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
};
function keep(change: (was: Kept) => Kept) {
  kept = JSON.stringify(change(parse(kept)));
  try {
    localStorage.setItem(KEY, kept);
  } catch {
    // Storage full: known until the page is closed.
  }
  subs.forEach((f) => f());
}
const subscribe = (fn: () => void) => {
  subs.add(fn);
  return () => void subs.delete(fn);
};

type FileSport = "nba" | "football";
/** The files a Slate on the page is reading by itself, or has read: they are not asked for a second time here. */
const bySlate = new Set<FileSport>();
/** A Slate reads its sport's file: `days` gives the days in it. Not read after all: this looks for itself again. */
export function daysFromSlate<T>(sport: FileSport, file: Promise<T>, days: (file: T) => Iterable<string>): void {
  bySlate.add(sport);
  file.then(
    (f) => know(sport, [...new Set(days(f))].sort()),
    () => bySlate.delete(sport),
  );
}
const know = (sport: FileSport, days: readonly string[]) => {
  if (days.length) keep((was) => ({ ...was, [sport]: days, at: { ...was.at, [sport]: Date.now() } }));
};

const tried: Partial<Record<Sport, number>> = {};
async function refresh(sport: FileSport) {
  const now = Date.now();
  if (bySlate.has(sport) || now - (parse(kept).at?.[sport] ?? 0) < FRESH_MS || now - (tried[sport] ?? 0) < AGAIN_MS) return;
  tried[sport] = now;
  try {
    const r = await fetch(sport === "nba" ? SCHEDULE_URL : SNAP_URL);
    if (!r.ok) return;
    const file = (await r.json()) as unknown;
    know(sport, sport === "nba" ? nbaDays(file) : footballDays(file as Snap));
  } catch {
    // What was known stays.
  }
}

const tennisAsked = new Set<string>();
/** TennisKit is asked only where it was used before: elsewhere Chrome would ask the owner about his PC for nothing. */
async function refreshTennis(day: string) {
  if (tennisAsked.has(day)) return;
  tennisAsked.add(day);
  try {
    const [{ reachedTennisKit }, { dayUrl }] = await Promise.all([import("../slate/tennis/tennisKit"), import("../slate/tennis/tennis")]);
    if (!(await reachedTennisKit())) return void tennisAsked.delete(day);
    const r = await fetch(dayUrl(day), { cache: "no-store" });
    const plays = r.ok && hasTennis(await r.json());
    if (r.ok && parse(kept).tennis?.[day] !== plays) keep((was) => ({ ...was, tennis: { ...was.tennis, [day]: plays } }));
  } catch {
    // TennisKit is not running: asked again when the tab comes back, or the day is shown again.
    tennisAsked.delete(day);
  }
}

/** The sports with games on `day` (null: none), as far as this browser knows; what is old is asked for again meanwhile. */
export function useSportsOn(day: string | null): readonly Sport[] {
  const text = useSyncExternalStore(subscribe, () => kept);
  useEffect(() => {
    if (!day) return;
    const look = () => {
      if (document.visibilityState !== "visible") return;
      void refresh("nba");
      void refresh("football");
      void refreshTennis(day);
    };
    // after the page itself: drawing and its widgets go first (a Slate on it brings its sport's days: daysFromSlate)
    const wait = setTimeout(look, 2_500);
    window.addEventListener("focus", look);
    return () => {
      clearTimeout(wait);
      window.removeEventListener("focus", look);
    };
  }, [day]);
  return useMemo(() => (day ? sportsOn(parse(text), day) : []), [text, day]);
}
