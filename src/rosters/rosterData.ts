import { useEffect } from "react";

import { askStore } from "../bets/askStore";
import { keepAnswer, keptAnswer } from "../bets/keptAnswers";
import { isRosterKey, usableRoster, type Roster } from "./rosters";

// GT-81: the teams' rosters on screen, from Hoop Rotations through this site's /api/roster. Asked once per team when a
// board opens, however many widgets show it; again only on "Try again" (Vercel requests are a budget: no loop, no timer).

const KEPT = "gauntlet:rosters:list:";
/** How many teams' last rosters this browser keeps. */
const KEEP_TEAMS = 30;

const rosters = askStore<Roster, true>({
  valid: isRosterKey,
  address: (_, key) => {
    const [season, team] = key.split("/") as [string, string];
    return `/api/roster?season=${season}&team=${team}`;
  },
  usable: (v, key) => usableRoster(v, key),
  kept: (key) => keptAnswer(KEPT, key),
  keep: (key, answer) => keepAnswer(KEPT, key, answer, KEEP_TEAMS),
  readerNow: () => true,
});
export const askRoster = (key: string) => rosters.refresh(true, key);

/** A team's roster ("2026-27/NYK"): the one kept in this browser at once, then Hoop Rotations'. */
export function useRoster(key: string) {
  const d = rosters.use(key);
  useEffect(() => {
    if (!isRosterKey(key)) return;
    rosters.showKept(true, key);
    if (rosters.get(key).status === "idle") askRoster(key);
    // a tab opened in the background asks nothing: it asks once it is looked at
    const seen = () => rosters.get(key).status === "idle" && askRoster(key);
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, [key]);
  return d;
}
