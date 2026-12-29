import { averageRow, STAT_LABELS, STAT_NAMES, TEAMS, type OutPlayer, type StatGame, type StatsKind } from "./espn";

// A team's numbers for the Stats widget, from ESPN's free (unofficial) site API. Pure: no fetch; tested in
// teamStats.test.ts with saved answers. Always site.web.api.espn.com: the same paths on site.api.espn.com answer curl
// but turn a web page away (no Access-Control-Allow-Origin for a browser; seen on the live site, 2026-12-22).
//   teams/<short name>/schedule?seasontype=2   every game of this season, with who won and the score
//   summary?event=<game id>                    one game's box score: both teams' totals and every player's line
//   teams/<short name>/roster                  the team's players now

const SITE = "https://site.web.api.espn.com/apis/site/v2/sports/basketball/nba";
export const scheduleUrl = (team: string, seasonType: number) => `${SITE}/teams/${encodeURIComponent(team.toLowerCase())}/schedule?seasontype=${seasonType}`;
export const summaryUrl = (gameId: string) => `${SITE}/summary?event=${encodeURIComponent(gameId)}`;
export const rosterUrl = (team: string) => `${SITE}/teams/${encodeURIComponent(team.toLowerCase())}/roster`;
export const athleteUrl = (espn: string) => `https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes/${encodeURIComponent(espn)}`;
export const playerUrl = (espn: string) => `https://www.espn.com/nba/player/_/id/${encodeURIComponent(espn)}`;

/** "2027" → "2026-27". */
export const seasonName = (season: string) => `${Number(season) - 1}-${season.slice(-2)}`;

// ---- GT-148: which numbers can be picked: a player's, or a team's when the card is about its games ----

/** The "Won 112-104" column of a team's games. A player's games always have it, so there it is no choice. */
export const RESULT = "Result";
/** What a team has in a game: the score (from the schedule), then its totals (from the box score: TOTALS). */
const TEAM_LABELS: readonly string[] = [RESULT, "PTS", "OPP", "DIFF", "REB", "AST", "STL", "BLK", "TO", "FG", "FG%", "3PT", "3P%", "FT", "FT%", "PF"];
const TEAM_NAMES: Readonly<Record<string, string>> = {
  ...STAT_NAMES,
  [RESULT]: "won or lost, and the score",
  PTS: "points for",
  OPP: "points against",
  DIFF: "points won or lost by",
};

/** The numbers "Which numbers?" offers, in its order. */
export const labelsFor = (kind: StatsKind) => (kind === "games" ? TEAM_LABELS : STAT_LABELS);
/** What a number means, in plain words. */
export const nameOf = (kind: StatsKind, label: string) => (kind === "games" ? TEAM_NAMES : STAT_NAMES)[label] ?? "";

/** The ticks after the first choice became `to`: the ones that exist there too. A table of games shows who won, as a
    player's always does, so a team's games start with it ticked. */
export function switchStats(ticked: readonly string[], to: StatsKind): string[] {
  const kept = ticked.filter((l) => labelsFor(to).includes(l));
  return to === "games" && !kept.includes(RESULT) ? [RESULT, ...kept] : kept;
}

const signed = (n: string) => (Number(n) > 0 ? `+${n}` : Number(n) === 0 ? n.replace("-", "") : n);

/** A team's game with the numbers its score gives ("108-105": 108 for, 105 against, +3). Worked out when drawn, so a
    card whose numbers were kept from before has them too. */
export function withScore(g: StatGame): StatGame {
  const m = /^(\d+)-(\d+)$/.exec(g.score);
  return m ? { ...g, s: { ...g.s, PTS: m[1]!, OPP: m[2]!, DIFF: signed(String(Number(m[1]) - Number(m[2]))) } } : g;
}

/** The Average row of a team's games. */
export function teamAverage(games: readonly StatGame[], stats: readonly string[]): Record<string, string> {
  const avg = averageRow(games, stats);
  return avg.DIFF ? { ...avg, DIFF: signed(avg.DIFF) } : avg;
}

/** One player's averages over the games counted. */
export interface PlayerLine {
  readonly id: string;
  readonly name: string;
  /** How many of them he played. */
  readonly games: number;
  readonly s: Readonly<Record<string, string>>;
}

/** One team's side of a box score: its totals, and the line of each player who played. */
export interface TeamBox {
  readonly s: Record<string, string>;
  readonly players: { id: string; name: string; s: Record<string, string> }[];
}

type RawTeam = { abbreviation?: string; displayName?: string };
type RawSchedule = {
  season?: { year?: number };
  requestedSeason?: { year?: number };
  events?: {
    id?: string;
    date?: string;
    competitions?: { status?: { type?: { completed?: boolean } }; competitors?: { homeAway?: string; winner?: boolean; score?: { displayValue?: string }; team?: RawTeam }[] }[];
  }[];
};

/** The games `team` has finished this season (no numbers in them yet), and the season; null = not a schedule. */
export function readSchedule(json: unknown, team: string): { season: string; games: StatGame[] } | null {
  const j = json as RawSchedule | null;
  if (!j || typeof j !== "object" || !Array.isArray(j.events)) return null;
  const games: StatGame[] = [];
  for (const e of j.events) {
    const c = e.competitions?.[0];
    const us = c?.competitors?.find((x) => x.team?.abbreviation === team);
    const them = c?.competitors?.find((x) => x !== us);
    if (!e.id || !e.date || !c?.status?.type?.completed || !us?.score?.displayValue || !them?.score?.displayValue || !them.team?.abbreviation) continue;
    games.push({
      id: e.id,
      date: e.date,
      home: us.homeAway === "home",
      opp: them.team.abbreviation,
      oppName: them.team.displayName ?? them.team.abbreviation,
      result: us.winner ? "W" : "L",
      score: `${us.score.displayValue}-${them.score.displayValue}`,
      s: {},
    });
  }
  return { season: String(j.requestedSeason?.year ?? j.season?.year ?? ""), games };
}

/** ESPN's name for a team total → the widget's column. Turnovers count the team's own too, as the NBA does. */
const TOTALS: Readonly<Record<string, string>> = {
  "fieldGoalsMade-fieldGoalsAttempted": "FG",
  fieldGoalPct: "FG%",
  "threePointFieldGoalsMade-threePointFieldGoalsAttempted": "3PT",
  threePointFieldGoalPct: "3P%",
  "freeThrowsMade-freeThrowsAttempted": "FT",
  freeThrowPct: "FT%",
  totalRebounds: "REB",
  assists: "AST",
  steals: "STL",
  blocks: "BLK",
  totalTurnovers: "TO",
  fouls: "PF",
};

type RawSummary = {
  boxscore?: {
    teams?: { team?: RawTeam; statistics?: { name?: string; displayValue?: string }[] }[];
    players?: { team?: RawTeam; statistics?: { labels?: string[]; athletes?: { didNotPlay?: boolean; athlete?: { id?: string; displayName?: string }; stats?: string[] }[] }[] }[];
  };
};

/** `team`'s side of one game's box score; null = no box score for it. */
export function readBox(json: unknown, team: string): TeamBox | null {
  const b = (json as RawSummary | null)?.boxscore;
  const totals = b?.teams?.find((t) => t.team?.abbreviation === team)?.statistics;
  const lines = b?.players?.find((t) => t.team?.abbreviation === team)?.statistics?.[0];
  if (!totals || !Array.isArray(lines?.labels) || !Array.isArray(lines.athletes)) return null;
  const s: Record<string, string> = {};
  for (const x of totals) {
    const l = TOTALS[x.name ?? ""];
    if (l && typeof x.displayValue === "string") s[l] = x.displayValue;
  }
  const players: TeamBox["players"] = [];
  for (const a of lines.athletes) {
    if (a.didNotPlay || !a.stats?.length || !a.athlete?.id) continue;
    const own: Record<string, string> = {};
    lines.labels.forEach((l, i) => {
      const v = a.stats![i];
      if (typeof v === "string" && STAT_LABELS.includes(l)) own[l] = v;
    });
    players.push({ id: a.athlete.id, name: a.athlete.displayName ?? "", s: own });
  }
  return { s, players };
}

/** Each player's averages over the games he played in, most points first. */
export function playerLines(boxes: readonly TeamBox[]): PlayerLine[] {
  const by = new Map<string, { name: string; games: { s: Record<string, string> }[] }>();
  for (const b of boxes)
    for (const p of b.players) {
      const had = by.get(p.id);
      if (had) had.games.push(p);
      else by.set(p.id, { name: p.name, games: [p] });
    }
  return [...by]
    .map(([id, p]) => ({ id, name: p.name, games: p.games.length, s: averageRow(p.games, STAT_LABELS) }))
    .sort((a, b) => Number(b.s.PTS) - Number(a.s.PTS) || a.name.localeCompare(b.name));
}

/** The team's players now, by name. */
export function readRoster(json: unknown): OutPlayer[] {
  const list = (json as { athletes?: { id?: unknown; displayName?: unknown }[] } | null)?.athletes;
  if (!Array.isArray(list)) return [];
  return list
    .filter((a) => typeof a.id === "string" && typeof a.displayName === "string")
    .map((a) => ({ espn: a.id as string, name: a.displayName as string }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The team a player is on now, when it is one of the 30. */
export function readAthleteTeam(json: unknown): string | null {
  const t = (json as { athlete?: { team?: RawTeam } } | null)?.athlete?.team?.abbreviation;
  return TEAMS.some((x) => x.abbr === t) ? t! : null;
}
