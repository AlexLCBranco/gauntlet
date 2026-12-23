import { useEffect } from "react";

import { askStore, visible } from "../bets/askStore";
import { isPlaysKey, usablePlays, type GamePlays } from "./plays";

// GT-92: ESPN's plays of the games on screen, through this site's /api/plays: one entry per game, however many widgets
// show it. Before the start nothing more is asked until it starts; from then until the game is over it is asked again
// once a minute, only while the tab is in view and a widget needs it (Vercel requests are a budget), and on ⟳.

const EVERY_MS = 60_000;
/** A timer can't wait longer than about 24 days; a long wait is looked at again each day. */
const LONGEST_MS = 86_400_000;

/** ESPN's own id of each game, once it is known: the site then need not look it up. */
const events = new Map<string, string>();

const store = askStore<GamePlays, true>({
  valid: isPlaysKey,
  address: (_, key) => {
    const [day, away, home] = key.split("/") as [string, string, string];
    const event = events.get(key);
    return `/api/plays?${new URLSearchParams({ day, away, home, ...(event && { event }) })}`;
  },
  usable: usablePlays,
  // the widget itself keeps its lines (its shape)
  kept: () => null,
  keep: (key, answer) => void events.set(key, answer.event),
  // "ESPN has no such game" (404)
  forget: () => {},
  readerNow: () => true,
});

const users = new Map<string, number>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const askedAt = new Map<string, number>();

/** When a game is to be asked for again (ms); never: Infinity. */
function due(key: string): number {
  const { answer, status } = store.get(key);
  const last = askedAt.get(key);
  if (last === undefined) return 0;
  if (status === "gone" || answer?.state === "final" || answer?.state === "off") return Infinity;
  return Math.max(last + EVERY_MS, answer?.state === "before" ? answer.tip : 0);
}
export function askPlays(key: string) {
  askedAt.set(key, Date.now());
  store.refresh(true, key);
}
/** Asks when it is time, and waits for the next time. A hidden tab does neither: coming back does. */
function look(key: string) {
  clearTimeout(timers.get(key));
  timers.delete(key);
  if (!users.get(key) || !visible()) return;
  if (Date.now() >= due(key)) askPlays(key);
  const wait = Math.min(due(key) - Date.now(), LONGEST_MS);
  timers.set(key, setTimeout(() => look(key), Math.max(wait, 1000)));
}

/** A game's plays, kept new while this widget needs them; "" = it needs none. */
export function usePlays(key: string) {
  const d = store.use(key);
  useEffect(() => {
    if (!isPlaysKey(key)) return;
    users.set(key, (users.get(key) ?? 0) + 1);
    look(key);
    const seen = () => look(key);
    document.addEventListener("visibilitychange", seen);
    return () => {
      document.removeEventListener("visibilitychange", seen);
      users.set(key, users.get(key)! - 1);
      look(key);
    };
  }, [key]);
  return d;
}
