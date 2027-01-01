import { useEffect, useState } from "react";

import type { StatGame } from "../stats/espn";
import { getGames } from "../stats/getGames";
import { teamCode } from "./gameBets";
import { meets, type PickLine, type Stat } from "./picks";

// GT-160: a player's last five games before the menu's game, from ESPN's free game log (../stats/espn.ts says what it is),
// straight from the page: no request to a Vercel site. Asked when a menu opens, kept while the page is open.

const HOW_MANY = 5;
/** ESPN's column of each number. */
const COLUMN: Readonly<Record<Stat, string>> = { pts: "PTS", reb: "REB", ast: "AST", stl: "STL", blk: "BLK", tov: "TO", "3pm": "3PT" };

/** What a game counts for a line, its numbers added up; null when ESPN has one of them not. "3-7": made, then tried. */
export function countOf(g: Pick<StatGame, "s">, stats: readonly Stat[]): number | null {
  const all = stats.map((s) => /^\s*(\d+)(?:-\d+)?\s*$/.exec(g.s[COLUMN[s]] ?? "")?.[1]);
  return all.every((n) => n !== undefined) ? all.reduce((sum, n) => sum + Number(n), 0) : null;
}

export interface Square {
  readonly id: string;
  readonly got: number;
  /** Whether it wins the bet's line; undefined on a bet on part of a game: these are full games. */
  readonly won?: boolean;
  /** GT-164: which game it was, to find its page: the NBA's (US Eastern) date, the other team ("ATL"), played at home. */
  readonly day: string;
  readonly opp: string;
  readonly home: boolean;
  /** "Dec 27 · @ ATL". */
  readonly tip: string;
}
const easternDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
const dayWords = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "short", day: "numeric" });

/** The squares of a line, oldest first. `games`: newest first, as getGames gives them. */
export function squaresOf(games: readonly StatGame[], line: PickLine): Square[] {
  return [...games].reverse().flatMap((g) => {
    const got = countOf(g, line.stats);
    if (got === null) return [];
    const won = line.part ? undefined : meets(line, got);
    const at = Date.parse(g.date);
    // the NBA's short name ("NYK"), not ESPN's ("NY")
    const opp = g.oppName.split(" ").map((_, i, w) => teamCode(w.slice(i).join(" "))).find(Boolean) ?? g.opp;
    return [{ id: g.id, got, ...(won === undefined ? {} : { won }), day: easternDay.format(at), opp, home: g.home, tip: `${dayWords.format(at)} · ${g.home ? "vs" : "@"} ${opp}` }];
  });
}

const kept = new Map<string, Promise<StatGame[]>>();
/** His last five before `before` (when the game starts); a failure is not kept: the next menu asks again. */
function ask(espn: string, before: string | undefined): Promise<StatGame[]> {
  const key = `${espn} ${before ?? ""}`;
  const had = kept.get(key);
  if (had) return had;
  const asking = getGames(espn, "", HOW_MANY, fetch, before);
  kept.set(key, asking);
  asking.catch(() => kept.delete(key));
  return asking;
}

/** Null: ESPN did not answer. `espn` undefined asks nothing. */
export function useLastFive(espn: string | undefined, before: string | undefined): readonly StatGame[] | "waiting" | null {
  const [got, setGot] = useState<{ espn: string; before: string | undefined; games: readonly StatGame[] | null }>();
  useEffect(() => {
    if (!espn) return;
    let on = true;
    const set = (games: readonly StatGame[] | null) => on && setGot({ espn, before, games });
    ask(espn, before).then(set, () => set(null));
    return () => {
      on = false;
    };
  }, [espn, before]);
  return got && got.espn === espn && got.before === before ? got.games : "waiting";
}
