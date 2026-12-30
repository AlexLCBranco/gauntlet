import { gamelogUrl, olderSeason, pickGames, PLAYERS_URL, readGameLog, readPlayers, readSearch, searchUrl, type OutPlayer, type StatGame, type StatsQuestion } from "./espn";
import type { Choice } from "./findIn";
import { athleteUrl, playerLines, readAthleteTeam, readBox, readRoster, readSchedule, rosterUrl, scheduleUrl, summaryUrl, type PlayerLine, type TeamBox } from "./teamStats";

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
 * ESPN does not answer or answers something that is not a game log. `before` (ISO): only games that started before then.
 */
export async function getGames(espn: string, opp: string, last: number, fetchFn: typeof fetch = fetch, before?: string): Promise<StatGame[]> {
  const all: StatGame[] = [];
  let season: string | null = null;
  for (let i = 0; i < MAX_SEASONS; i++) {
    const log = readGameLog(await getJson(gamelogUrl(espn, season ?? undefined), fetchFn));
    if (!log) throw new Error("ESPN's answer is not a game log");
    all.push(...(before ? log.games.filter((g) => Date.parse(g.date) < Date.parse(before)) : log.games));
    const picked = pickGames(all, opp, last);
    if (picked.length >= last) return picked;
    season = olderSeason(log, season ?? log.season);
    if (!season) break;
  }
  return pickGames(all, opp, last);
}

/** What a Stats widget keeps of ESPN's answers. */
export interface StatsAnswer {
  readonly games: StatGame[];
  readonly lines: PlayerLine[];
  readonly season: string;
}

/** Box scores asked for at the same time. */
const AT_ONCE = 6;

/**
 * The answer to a widget's question. One player's last N games reach back over seasons (getGames). Everything else
 * ("without" somebody, a whole season, a team) stays inside one season: further back he may not have been on the team.
 */
export async function getStats(q: Omit<StatsQuestion, "stats" | "statmuse">, fetchFn: typeof fetch = fetch): Promise<StatsAnswer> {
  const out = q.out ?? [];
  const most = q.last > 0 ? q.last : Infinity;
  if ((q.kind ?? "player") === "player") {
    if (!out.length && q.last > 0) return { games: await getGames(q.espn, q.opp, q.last, fetchFn), lines: [], season: "" };
    const log = readGameLog(await getJson(gamelogUrl(q.espn), fetchFn));
    if (!log) throw new Error("ESPN's answer is not a game log");
    const season = log.season ?? "";
    const played = await gamesPlayed(out, season, fetchFn);
    return { games: pickGames(log.games.filter((g) => !played.has(g.id)), q.opp, most), lines: [], season };
  }
  const team = q.team ?? "";
  // 2 = the regular season, 3 = the playoffs (no games in it until they start)
  const [regular, playoffs] = await Promise.all([2, 3].map(async (t) => readSchedule(await getJson(scheduleUrl(team, t), fetchFn), team)));
  if (!regular || !playoffs) throw new Error("ESPN's answer is not a schedule");
  const played = await gamesPlayed(out, regular.season, fetchFn);
  const wanted = pickGames([...regular.games, ...playoffs.games].filter((g) => !played.has(g.id)), q.opp, most);
  const boxes: { game: StatGame; box: TeamBox }[] = [];
  for (let i = 0; i < wanted.length; i += AT_ONCE) {
    boxes.push(
      ...(await Promise.all(
        wanted.slice(i, i + AT_ONCE).map(async (game) => {
          const box = readBox(await getJson(summaryUrl(game.id), fetchFn), team);
          if (!box) throw new Error(`ESPN's answer for game ${game.id} is not a box score`);
          return { game, box };
        }),
      )),
    );
  }
  // A player's game log can be behind the box score: a game he is in after all does not count.
  const kept = boxes.filter(({ box }) => !out.some((o) => box.players.some((p) => p.id === o.espn)));
  return {
    games: kept.map(({ game, box }) => ({ ...game, s: { ...box.s, PTS: game.score.split("-")[0]! } })),
    lines: q.kind === "players" ? playerLines(kept.map((k) => k.box)) : [],
    season: regular.season,
  };
}

/** The games any of these players played in that season (ESPN has no log for a season a player was not in: none). */
async function gamesPlayed(out: readonly OutPlayer[], season: string, fetchFn: typeof fetch): Promise<Set<string>> {
  const logs = await Promise.all(out.map(async (o) => readGameLog(await getJson(gamelogUrl(o.espn, season || undefined), fetchFn))));
  return new Set(logs.flatMap((l) => (l?.games ?? []).map((g) => g.id)));
}

/** The players of a team now, by name, for the picker. */
export async function getRoster(team: string, fetchFn: typeof fetch = fetch): Promise<OutPlayer[]> {
  return readRoster(await getJson(rosterUrl(team), fetchFn));
}
/** The team a player is on now (ESPN's short name), or null. */
export async function getTeamOf(espn: string, fetchFn: typeof fetch = fetch): Promise<string | null> {
  return readAthleteTeam(await getJson(athleteUrl(espn), fetchFn));
}

let everyone: Promise<Choice[]> | null = null;
/** Every NBA player of now, for the picker: asked once while the page is open (again after a failure). */
export function getPlayers(fetchFn: typeof fetch = fetch): Promise<Choice[]> {
  return (everyone ??= getJson(PLAYERS_URL, fetchFn)
    .then((json) => {
      const list = readPlayers(json);
      if (!list) throw new Error("ESPN's answer is not a list of players");
      return list;
    })
    .catch((e) => {
      everyone = null;
      throw e;
    }));
}

/** NBA players whose name has `text`, for the picker. Throws when ESPN does not answer. */
export async function searchPlayers(text: string, fetchFn: typeof fetch = fetch) {
  return readSearch(await getJson(searchUrl(text), fetchFn));
}
