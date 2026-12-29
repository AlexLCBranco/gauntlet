// GT-35: the Stats widget's numbers, from ESPN's free (unofficial) NBA game log. Pure: no fetch, no tldraw; tested in
// espn.test.ts with saved ESPN answers (fixtures/).
//
// One request per player and season:
//   https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes/<espn id>/gamelog[?season=2026]
// answers every game of that season (preseason, regular season, playoffs), each with its date, home or away, the
// other team, the result, the score and 14 numbers (`labels`: MIN, FG, FG%, 3PT, 3P%, FT, FT%, REB, AST, BLK, STL, PF,
// TO, PTS). No quarter numbers. `?season=` is the year the season ends (2026 = 2025-26); the answer's `filters` list
// the seasons the player has. ESPN answers any site (Access-Control-Allow-Origin: *), so the page asks it itself.

import type { Choice } from "./findIn";

export const GAMELOG_BASE = "https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes/";
/** Every NBA player of now in one answer (about 770; seen from a web page, 2026-12-29: any site may ask). */
export const PLAYERS_URL = "https://sports.core.api.espn.com/v3/sports/basketball/nba/athletes?limit=1000&active=true";
export const SEARCH_URL = "https://site.web.api.espn.com/apis/common/v3/search";

export const gamelogUrl = (espn: string, season?: string) => `${GAMELOG_BASE}${encodeURIComponent(espn)}/gamelog${season ? `?season=${encodeURIComponent(season)}` : ""}`;
export const searchUrl = (text: string) => `${SEARCH_URL}?${new URLSearchParams({ query: text, limit: "8", type: "player", sport: "basketball", league: "nba" })}`;
export const boxScoreUrl = (gameId: string) => `https://www.espn.com/nba/boxscore/_/gameId/${encodeURIComponent(gameId)}`;

/** One game of the player, as the widget keeps it (in the shape's props). */
export interface StatGame {
  /** ESPN's game id (its box score). */
  readonly id: string;
  /** When it started (ISO, UTC). */
  readonly date: string;
  /** Played at home. */
  readonly home: boolean;
  /** The other team: ESPN's short name (BOS) and full name (Boston Celtics). */
  readonly opp: string;
  readonly oppName: string;
  /** "W" or "L". */
  readonly result: string;
  /** "125-116": the player's team first. */
  readonly score: string;
  /** The numbers, by ESPN's label: { PTS: "39", FG: "11-20", "FG%": "55.0", … }. */
  readonly s: Readonly<Record<string, string>>;
}

/** Every column ESPN gives, in its order, and what each means (in plain words: the widget's legend). */
export const STAT_NAMES: Readonly<Record<string, string>> = {
  MIN: "minutes",
  PTS: "points",
  REB: "rebounds",
  AST: "assists",
  STL: "steals",
  BLK: "blocks",
  TO: "turnovers",
  FG: "shots made-tried",
  "FG%": "shots made %",
  "3PT": "3s made-tried",
  "3P%": "3s made %",
  FT: "free throws made-tried",
  "FT%": "free throws made %",
  PF: "fouls",
};
/** The order the picker offers them in. */
export const STAT_LABELS: readonly string[] = ["MIN", "PTS", "REB", "AST", "STL", "BLK", "TO", "FG", "FG%", "3PT", "3P%", "FT", "FT%", "PF"];
/** The numbers a new widget shows when nothing else was asked for. */
export const DEFAULT_STATS: readonly string[] = ["MIN", "PTS", "REB", "AST"];

/** The 30 teams, as ESPN names them (its short names are what its game log uses). */
export const TEAMS: readonly { readonly abbr: string; readonly name: string; readonly short: string }[] = [
  ["ATL", "Atlanta Hawks", "Hawks"],
  ["BOS", "Boston Celtics", "Celtics"],
  ["BKN", "Brooklyn Nets", "Nets"],
  ["CHA", "Charlotte Hornets", "Hornets"],
  ["CHI", "Chicago Bulls", "Bulls"],
  ["CLE", "Cleveland Cavaliers", "Cavaliers"],
  ["DAL", "Dallas Mavericks", "Mavericks"],
  ["DEN", "Denver Nuggets", "Nuggets"],
  ["DET", "Detroit Pistons", "Pistons"],
  ["GS", "Golden State Warriors", "Warriors"],
  ["HOU", "Houston Rockets", "Rockets"],
  ["IND", "Indiana Pacers", "Pacers"],
  ["LAC", "LA Clippers", "Clippers"],
  ["LAL", "Los Angeles Lakers", "Lakers"],
  ["MEM", "Memphis Grizzlies", "Grizzlies"],
  ["MIA", "Miami Heat", "Heat"],
  ["MIL", "Milwaukee Bucks", "Bucks"],
  ["MIN", "Minnesota Timberwolves", "Timberwolves"],
  ["NO", "New Orleans Pelicans", "Pelicans"],
  ["NY", "New York Knicks", "Knicks"],
  ["OKC", "Oklahoma City Thunder", "Thunder"],
  ["ORL", "Orlando Magic", "Magic"],
  ["PHI", "Philadelphia 76ers", "76ers"],
  ["PHX", "Phoenix Suns", "Suns"],
  ["POR", "Portland Trail Blazers", "Trail Blazers"],
  ["SAC", "Sacramento Kings", "Kings"],
  ["SA", "San Antonio Spurs", "Spurs"],
  ["TOR", "Toronto Raptors", "Raptors"],
  ["UTAH", "Utah Jazz", "Jazz"],
  ["WSH", "Washington Wizards", "Wizards"],
].map(([abbr, name, short]) => ({ abbr: abbr!, name: name!, short: short! }));

/** Other spellings of a team's short name (the NBA's own, as statmuse-builder writes them) → ESPN's. */
const ALIASES: Readonly<Record<string, string>> = { GSW: "GS", NOP: "NO", NYK: "NY", SAS: "SA", UTA: "UTAH", WAS: "WSH", PHO: "PHX", BRK: "BKN", CHO: "CHA" };

/** ESPN's short name for a team written any usual way ("BOS", "bos", "GSW", "Celtics", "Boston Celtics"), or null. */
export function teamAbbr(text: string): string | null {
  const t = text.trim();
  if (!t) return null;
  const up = t.toUpperCase();
  const alias = ALIASES[up] ?? up;
  const hit = TEAMS.find((x) => x.abbr === alias || x.name.toUpperCase() === up || x.short.toUpperCase() === up);
  return hit?.abbr ?? null;
}
export const teamOf = (abbr: string) => TEAMS.find((t) => t.abbr === abbr);

/** The 30 teams for the Stats window's boxes, found by city, nickname or any usual short name. */
export const TEAM_CHOICES: readonly Choice[] = TEAMS.map((t) => ({
  id: t.abbr,
  name: t.name,
  also: [t.abbr, ...Object.keys(ALIASES).filter((a) => ALIASES[a] === t.abbr)].join(" "),
}));

/** What one ESPN game log answer holds: the games played (not preseason), and the seasons the player has. */
export interface GameLog {
  readonly games: StatGame[];
  /** This answer's season ("2027" = 2026-27). */
  readonly season: string | null;
  /** Every season ESPN lists for the player, newest first. */
  readonly seasons: string[];
}

type Raw = {
  filters?: { name?: string; value?: string; options?: { value?: string }[] }[];
  labels?: string[];
  events?: Record<string, { id?: string; atVs?: string; gameDate?: string; score?: string; gameResult?: string; opponent?: { abbreviation?: string; displayName?: string } }>;
  seasonTypes?: { displayName?: string; categories?: { type?: string; events?: { eventId?: string; stats?: string[] }[] }[] }[];
};

/** ESPN's game log writes the winner's score first, also in a game the player lost: his team's goes first here. */
function ownFirst(score: string, result: string | undefined): string {
  const p = pair(score);
  return p && (result === "L" ? p[0] > p[1] : p[0] < p[1]) ? `${p[1]}-${p[0]}` : score;
}

/** Reads one ESPN game log answer. Anything unexpected is left out; an answer that is not a game log gives null. */
export function readGameLog(json: unknown): GameLog | null {
  const j = json as Raw | null;
  if (!j || typeof j !== "object" || !Array.isArray(j.labels) || !j.events || !Array.isArray(j.seasonTypes)) return null;
  const labels = j.labels;
  const seasonFilter = j.filters?.find((f) => f.name === "season");
  const seasons = (seasonFilter?.options ?? []).map((o) => o.value).filter((v): v is string => typeof v === "string" && /^\d{4}$/.test(v));
  seasons.sort((a, b) => Number(b) - Number(a));
  const games: StatGame[] = [];
  const seen = new Set<string>();
  for (const st of j.seasonTypes) {
    // Preseason games are not real games (StatMuse leaves them out too)
    if (/preseason/i.test(st.displayName ?? "")) continue;
    for (const c of st.categories ?? []) {
      if (c.type !== "event") continue;
      for (const ev of c.events ?? []) {
        const id = ev.eventId;
        const e = id ? j.events[id] : undefined;
        if (!id || !e || seen.has(id) || !Array.isArray(ev.stats) || !e.gameDate || !e.opponent?.abbreviation) continue;
        seen.add(id);
        const s: Record<string, string> = {};
        labels.forEach((l, i) => {
          const v = ev.stats![i];
          if (typeof v === "string") s[l] = v;
        });
        games.push({ id, date: e.gameDate, home: e.atVs !== "@", opp: e.opponent.abbreviation, oppName: e.opponent.displayName ?? e.opponent.abbreviation, result: e.gameResult ?? "", score: ownFirst(e.score ?? "", e.gameResult), s });
      }
    }
  }
  return { games: newestFirst(games), season: seasonFilter?.value ?? null, seasons };
}

const newestFirst = (games: StatGame[]) => [...games].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

/** The last `n` games, newest first, against `opp` (ESPN's short name; "" = any team). */
export function pickGames(games: readonly StatGame[], opp: string, n: number): StatGame[] {
  const seen = new Set<string>();
  return newestFirst(games.filter((g) => (!opp || g.opp === opp) && !seen.has(g.id) && (seen.add(g.id), true))).slice(0, Math.max(0, n));
}

/** The season after `season` to ask for when the games are not enough yet: the next older one ESPN lists, or null. */
export function olderSeason(log: GameLog, asked: string | null): string | null {
  const from = asked ?? log.season ?? log.seasons[0] ?? null;
  if (!from) return null;
  return log.seasons.find((s) => Number(s) < Number(from)) ?? null;
}

const num = (v: string | undefined) => {
  if (v === undefined || v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const pair = (v: string | undefined): [number, number] | null => {
  const m = /^\s*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*$/.exec(v ?? "");
  return m ? [Number(m[1]), Number(m[2])] : null;
};
const one = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
/** The made-tried column a % column is worked out from. */
const PCT_OF: Readonly<Record<string, string>> = { "FG%": "FG", "3P%": "3PT", "FT%": "FT" };

/**
 * The Average row: for each column, the average over the games that have it, one decimal ("27.5"). A made-tried
 * column averages both ("9.5-18.5"); a % column is all made over all tried ("53.0"), as StatMuse works it out.
 * A column no game has stays "".
 */
export function averageRow(games: readonly Pick<StatGame, "s">[], stats: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of stats) {
    const from = PCT_OF[l];
    if (from) {
      const ps = games.map((g) => pair(g.s[from])).filter((p): p is [number, number] => !!p);
      const tried = ps.reduce((a, p) => a + p[1], 0);
      if (ps.length) out[l] = tried ? one((100 * ps.reduce((a, p) => a + p[0], 0)) / tried) : "0.0";
      else {
        const ns = games.map((g) => num(g.s[l])).filter((n): n is number => n !== null);
        out[l] = ns.length ? one(ns.reduce((a, b) => a + b, 0) / ns.length) : "";
      }
      continue;
    }
    const ps = games.map((g) => pair(g.s[l])).filter((p): p is [number, number] => !!p);
    if (ps.length) {
      out[l] = `${one(ps.reduce((a, p) => a + p[0], 0) / ps.length)}-${one(ps.reduce((a, p) => a + p[1], 0) / ps.length)}`;
      continue;
    }
    const ns = games.map((g) => num(g.s[l])).filter((n): n is number => n !== null);
    out[l] = ns.length ? one(ns.reduce((a, b) => a + b, 0) / ns.length) : "";
  }
  return out;
}

/** The question in StatMuse's words: "Victor Wembanyama stats last 2 games vs Celtics". */
export function statmuseQuestion(player: string, opp: string, last: number): string {
  const team = opp ? teamOf(opp)?.short ?? opp : "";
  return `${player} stats last ${last} ${last === 1 ? "game" : "games"}${team ? ` vs ${team}` : ""}`;
}
/** The same for a whole question: "Wizards game log without Anthony Davis this season". */
export function questionWords(q: Pick<StatsQuestion, "kind" | "player" | "team" | "opp" | "last" | "out">): string {
  const kind = q.kind ?? "player";
  const out = q.out ?? [];
  if (kind === "player" && !out.length && q.last > 0) return statmuseQuestion(q.player, q.opp, q.last);
  const team = teamOf(q.team ?? "")?.short ?? q.team ?? "";
  const start = kind === "player" ? `${q.player} game log` : kind === "games" ? `${team} game log` : `most points per game for the ${team}`;
  const vs = q.opp ? ` vs ${teamOf(q.opp)?.short ?? q.opp}` : "";
  const without = out.length ? ` without ${out.map((o) => o.name).join(" and ")}` : "";
  return `${start}${vs}${without}${q.last > 0 ? ` last ${q.last} ${q.last === 1 ? "game" : "games"}` : ""} this season`;
}
/** StatMuse's page for that question, as statmuse-builder makes it (its src/domain/slug.ts). */
export function statmuseUrl(question: string): string {
  const slug = question
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `https://www.statmuse.com/nba/ask/${slug}`;
}

/** The player picker's list from ESPN's search answer: NBA players only. */
export function readSearch(json: unknown): { espn: string; name: string }[] {
  const items = (json as { items?: { id?: unknown; displayName?: unknown; type?: unknown; league?: unknown }[] } | null)?.items;
  if (!Array.isArray(items)) return [];
  return items
    .filter((i) => i.type === "player" && (i.league === undefined || i.league === "nba") && typeof i.id === "string" && /^\d+$/.test(i.id) && typeof i.displayName === "string")
    .map((i) => ({ espn: i.id as string, name: i.displayName as string }));
}

/** Every player in ESPN's list, by name; two of the same name have their age beside it. Null = not such a list. */
export function readPlayers(json: unknown): Choice[] | null {
  const items = (json as { items?: { id?: unknown; displayName?: unknown; age?: unknown }[] } | null)?.items;
  if (!Array.isArray(items) || !items.length) return null;
  const all = items.filter((i) => typeof i.id === "string" && typeof i.displayName === "string") as { id: string; displayName: string; age?: unknown }[];
  const times = new Map<string, number>();
  for (const p of all) times.set(p.displayName, (times.get(p.displayName) ?? 0) + 1);
  return all
    .map((p) => ({ id: p.id, name: p.displayName, ...(times.get(p.displayName)! > 1 && typeof p.age === "number" ? { hint: `${p.age} years old` } : {}) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ---- What a paste on the whiteboard reads (for statmuse-builder SM-12's "Put on whiteboard" button) ----

/** What the table is about: one player's games, a team's games, or a team's players (each one's averages). */
export const STATS_KINDS = ["player", "games", "players"] as const;
export type StatsKind = (typeof STATS_KINDS)[number];

/** A player who has to be missing from every game counted ("without Anthony Davis"). */
export interface OutPlayer {
  readonly espn: string;
  readonly name: string;
}

/** The question a Stats widget is made from. */
export interface StatsQuestion {
  /** Left out = "player". */
  readonly kind?: StatsKind;
  /** The team (ESPN's short name), for "games" and "players". */
  readonly team?: string;
  readonly out?: readonly OutPlayer[];
  readonly espn: string;
  readonly player: string;
  /** ESPN's short name of the other team, or "" for any team. */
  readonly opp: string;
  /** The last N games; 0 = every game of this season. */
  readonly last: number;
  readonly stats: string[];
  /** StatMuse's page for the question, when the paste gave one. */
  readonly statmuse?: string;
}

export const MAX_GAMES = 82;

/**
 * The clipboard text statmuse-builder's "Put on whiteboard" button copies (one line of JSON):
 *   {"gauntlet":"stats","v":1,"espn":"5104157","player":"Victor Wembanyama","opp":"BOS","last":2,
 *    "stats":["PTS","REB","AST"],"statmuse":"https://www.statmuse.com/nba/ask/…"}
 * `opp` (any usual spelling: BOS, Celtics; left out or "" = any team), `stats` (ESPN's labels; left out = MIN PTS
 * REB AST) and `statmuse` (must be a statmuse.com address) are optional. Anything else is not a Stats paste: null.
 */
export function readStatsPaste(text: string): StatsQuestion | null {
  const t = text.trim();
  if (!t.startsWith("{") || t.length > 4000) return null;
  let j: Record<string, unknown>;
  try {
    j = JSON.parse(t);
  } catch {
    return null;
  }
  if (!j || j.gauntlet !== "stats" || j.v !== 1) return null;
  const espn = typeof j.espn === "number" ? String(j.espn) : j.espn;
  if (typeof espn !== "string" || !/^\d{1,12}$/.test(espn)) return null;
  const player = typeof j.player === "string" ? j.player.trim().slice(0, 80) : "";
  if (!player) return null;
  const opp = typeof j.opp === "string" && j.opp.trim() ? teamAbbr(j.opp) : "";
  if (opp === null) return null;
  const last = typeof j.last === "number" && Number.isInteger(j.last) ? j.last : NaN;
  if (!(last >= 1 && last <= MAX_GAMES)) return null;
  const stats = Array.isArray(j.stats) ? j.stats.filter((s): s is string => typeof s === "string" && STAT_LABELS.includes(s)) : [];
  let statmuse: string | undefined;
  if (typeof j.statmuse === "string") {
    try {
      const u = new URL(j.statmuse);
      if (u.protocol === "https:" && /(^|\.)statmuse\.com$/.test(u.hostname)) statmuse = u.href;
    } catch {
      /* not an address: left out */
    }
  }
  return { espn, player, opp, last, stats: stats.length ? [...new Set(stats)] : [...DEFAULT_STATS], ...(statmuse ? { statmuse } : {}) };
}
