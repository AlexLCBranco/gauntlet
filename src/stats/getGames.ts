import { gamelogUrl, olderSeason, pickGames, readGameLog, readSearch, searchUrl, type StatGame } from "./espn";

// GT-35: asking ESPN (espn.ts says what). Straight from the page: ESPN answers any site, and nothing here goes
// through this site (Vercel requests are a budget). Asked only when a Stats widget is made and on its ⟳.

/** How many seasons back the games are looked for, at most (this one included): 5 requests at most. */
export const MAX_SEASONS = 5;
const TIMEOUT_MS = 15_000;

async function getJson(url: string, fetchFn: typeof fetch): Promise<unknown> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    const r = await fetchFn(url, { signal: stop.signal, cache: "no-store" });
    if (!r.ok) throw new Error(`ESPN answered ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The player's last `last` games against `opp` ("" = any team), newest first: this season first, then the season
 * before, and so on (MAX_SEASONS at most) until there are enough. Fewer when he has not played that many. Throws when
 * ESPN does not answer or answers something that is not a game log.
 */
export async function getGames(espn: string, opp: string, last: number, fetchFn: typeof fetch = fetch): Promise<StatGame[]> {
  const all: StatGame[] = [];
  let season: string | null = null;
  for (let i = 0; i < MAX_SEASONS; i++) {
    const log = readGameLog(await getJson(gamelogUrl(espn, season ?? undefined), fetchFn));
    if (!log) throw new Error("ESPN's answer is not a game log");
    all.push(...log.games);
    const picked = pickGames(all, opp, last);
    if (picked.length >= last) return picked;
    season = olderSeason(log, season ?? log.season);
    if (!season) break;
  }
  return pickGames(all, opp, last);
}

/** NBA players whose name has `text`, for the picker. Throws when ESPN does not answer. */
export async function searchPlayers(text: string, fetchFn: typeof fetch = fetch) {
  return readSearch(await getJson(searchUrl(text), fetchFn));
}
