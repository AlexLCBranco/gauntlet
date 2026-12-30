import { useEffect, useState } from "react";

import { readPlayersFile, type NbaPlayer } from "./picks";

// GT-159: every NBA player of now with his team, from StatMuse builder's own file (its SM-42), read from GitHub: no
// request to a Vercel site. Asked once while the page is open, and only when a menu with a bet on a player opens.
export const PLAYERS_FILE = "https://raw.githubusercontent.com/AlexLCBranco/statmuse-builder/main/data/players.json";
const TIMEOUT_MS = 10_000;

let known: readonly NbaPlayer[] | null = null;
let asking: Promise<readonly NbaPlayer[] | null> | null = null;
/** Null: no answer; the next menu asks again. */
const ask = () =>
  (asking ??= fetch(PLAYERS_FILE, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    .then(async (r) => (known = r.ok ? readPlayersFile(await r.json()) : null))
    .catch(() => null)
    .finally(() => (asking = null)));

/** The players; "waiting" until they are here, null when they did not come. `want`: false asks nothing. */
export function usePlayers(want: boolean): readonly NbaPlayer[] | "waiting" | null {
  const [got, setGot] = useState<readonly NbaPlayer[] | "waiting" | null>(known ?? "waiting");
  useEffect(() => {
    if (!want || known) return;
    let on = true;
    void ask().then((list) => on && setGot(list));
    return () => {
      on = false;
    };
  }, [want]);
  return known ?? got;
}
