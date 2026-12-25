import { useSyncExternalStore } from "react";

import { checkRotaKit, getRotaKit } from "./rotaKit";

// GT-124: when Hoop Rotations is read again. The kit reads its data once and keeps it, so a whiteboard open for days
// must ask: when the tab comes back or a widget is drawn (READ_GAP_MS at least since the last time; sooner when the
// last answer did not come), and on ⟳. Never on a timer, never while the tab is hidden (Vercel requests are a budget);
// every widget on screen is read again at once, by one reading.

const READ_GAP_MS = 10 * 60_000;
/** The shortest time between two readings, whatever asks. */
const ASK_GAP_MS = 30_000;

let readAt = Date.now();
let later: ReturnType<typeof setTimeout> | null = null;
const subs = new Set<() => void>();
const changed = () => subs.forEach((f) => f());

function read(): void {
  const now = getRotaKit();
  if (now.status !== "ready" || document.visibilityState !== "visible") return;
  readAt = Date.now();
  now.kit.refreshData();
  void checkRotaKit();
}

/** The tab came back, or a widget was drawn. `trouble`: the last answer did not come. */
export function readIfOld(trouble: boolean): void {
  if (!later && Date.now() - readAt >= (trouble ? ASK_GAP_MS : READ_GAP_MS)) read();
}

/** ⟳ and "Try again": now, or as soon as ASK_GAP_MS have passed (`useWaiting` is then true). */
export function readNow(): void {
  if (later) return;
  const wait = readAt + ASK_GAP_MS - Date.now();
  if (wait <= 0) return read();
  later = setTimeout(() => {
    later = null;
    changed();
    read();
  }, wait);
  changed();
}

export const useWaiting = () =>
  useSyncExternalStore(
    (fn) => {
      subs.add(fn);
      return () => void subs.delete(fn);
    },
    () => later !== null,
  );
