import { teamName } from "./gameBets";
import { playerNamed, readPick, shortName, type NbaPlayer, type Part, type PickLine, type ReadPick, type Stat } from "./picks";
import { rotationsUrl, statmuseUrl } from "../rosters/links";

// Pure; tested in picks.test.ts. GT-159: the links under a bet in a game's menu, made for what it bets on. Statmuse
// builder reads its boxes from the address (statmuse-builder src/domain/url.ts and options.ts: the exact words below).

/** The two teams of the game, by their short names ("MIA"). */
export type Teams = readonly [away: string, home: string];

const WORD: Readonly<Record<Stat, string>> = { pts: "points", reb: "rebounds", ast: "assists", stl: "steals", blk: "blocks", tov: "turnovers", "3pm": "threes" };
/** The builder's Stat and Quarter boxes, where they are not the word itself. */
const STAT_BOX: Partial<Record<Stat, string>> = { "3pm": "three pointers made" };
const PARTS: Partial<Record<Part, readonly [says: string, box: string]>> = {
  "1q": ["1st quarter", "in the 1st quarter"],
  "2q": ["2nd quarter", "in the 2nd quarter"],
  "3q": ["3rd quarter", "in the 3rd quarter"],
  "4q": ["4th quarter", "in the 4th quarter"],
  "1h": ["1st half", "in the 1st half"],
  "2h": ["2nd half", "in the 2nd half"],
};
/** "points", "points + rebounds". */
export const statSays = (stats: readonly Stat[]) => stats.map((s) => WORD[s]).join(" + ");

export interface PickLink {
  readonly id: "last10" | "rotations" | "matchup";
  readonly label: string;
  readonly url: string;
}
/** One player or team a bet is on. */
export interface PickGroup {
  readonly key: string;
  readonly links: readonly PickLink[];
  /** GT-160: the player, and his numbers asked for. */
  readonly player?: NbaPlayer;
  readonly lines: readonly PickLine[];
}

const add = (url: string, pairs: Readonly<Record<string, string>>) => Object.entries(pairs).reduce((u, [k, v]) => `${u}&${k}=${encodeURIComponent(v)}`, url);

function playerLinks(p: NbaPlayer, name: string, lines: readonly PickLine[], teams: Teams): PickLink[] {
  const lastTen = lines.map((l): PickLink => {
    const part = l.part && PARTS[l.part];
    // the builder has no box for a sum: all his numbers
    const one = l.stats.length === 1 ? l.stats[0]! : null;
    return {
      id: "last10",
      label: `${name} ${part ? `${part[0]} ` : ""}${one ? WORD[one] : "stats"}, last 10`,
      url: add(statmuseUrl(p.name), { ...(one ? { stat: STAT_BOX[one] ?? WORD[one] } : {}), ...(part ? { quarter: part[1] } : {}), period: "last 10 games" }),
    };
  });
  const other = teamName(p.team === teams[0] ? teams[1] : teams[0]);
  return [
    ...lastTen.filter((l, i) => lastTen.findIndex((x) => x.url === l.url) === i),
    { id: "rotations", label: `${name} rotations`, url: rotationsUrl(p.name) },
    { id: "matchup", label: `${name} vs ${other}`, url: add(statmuseUrl(p.name), { view: "gamelog", opponent: other }) },
  ];
}

function teamLinks(tri: string, teams: Teams): PickLink[] {
  const [team, other] = [tri, tri === teams[0] ? teams[1] : teams[0]].map(teamName) as [string, string];
  return [
    { id: "last10", label: `${team} last 10`, url: add(statmuseUrl(team), { period: "last 10 games" }) },
    { id: "matchup", label: `${team} vs ${other} this season`, url: add(statmuseUrl(team), { view: "gamelog", opponent: other, period: "this season" }) },
  ];
}

/** Whether a bet's picks name a player: only then is the list of players asked for. */
export const namesPlayer = (picks: readonly string[]) => picks.some((t) => readPick(t)?.kind === "player");

/** What a bet's picks on this game are on, each player or team once; a pick that is not read for sure is left out. */
export function pickGroups(picks: readonly string[], teams: Teams, players: readonly NbaPlayer[]): PickGroup[] {
  const read = picks.map(readPick).filter((p): p is ReadPick => !!p);
  const lines = new Map<NbaPlayer | string, PickLine[]>();
  for (const p of read) {
    const who = p.kind === "team" ? (teams.includes(p.team) ? p.team : null) : playerNamed(p.name, players, teams);
    if (who) lines.set(who, [...(lines.get(who) ?? []), ...(p.kind === "player" ? p.lines : [])]);
  }
  return [...lines].map(([who, all]): PickGroup => (typeof who === "string" ? { key: who, links: teamLinks(who, teams), lines: [] } : { key: who.espn, player: who, lines: all, links: playerLinks(who, shortName(who, players, teams), all, teams) }));
}
