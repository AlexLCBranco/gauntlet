// Pure; tested in picks.test.ts. GT-159, GT-160: what one pick of a bet says ("Davion Mitchell 8 ass", "Heat +5.5"), as
// bettracker's cards write it, and who that player is. A pick that is not read for sure is nothing: never a guess.
//
// The rules are bettracker's own (its src/lib/line.ts for a line, playerBox.ts for a typed name, nicknames.ts), which its
// betkit does not give out: a bare number with a stat is a "+" line ("25 pts" = 25 or more), "over 24" needs 25.

import { fold, teamCode } from "./gameBets";

export const STATS = ["pts", "reb", "ast", "stl", "blk", "tov", "3pm"] as const;
export type Stat = (typeof STATS)[number];
const STAT_WORDS: readonly (readonly [Stat, RegExp])[] = [
  ["pts", /^(?:pts?|points?)$/],
  ["reb", /^(?:rebs?|rebounds?)$/],
  ["ast", /^(?:asts?|ass|assists?)$/],
  ["stl", /^(?:stls?|steals?)$/],
  ["blk", /^(?:blks?|blocks?)$/],
  ["tov", /^(?:tov|turnovers?)$/],
  ["3pm", /^(?:3pm|threes)$/],
];
export type Part = "1h" | "2h" | "1q" | "2q" | "3q" | "4q" | "ot" | "more";

/** One number of a player the pick asks for. */
export interface PickLine {
  /** Added up when there is more than one ("20 pts+reb"). */
  readonly stats: readonly Stat[];
  /** "over": this number or more wins; "under": this number or less. */
  readonly side: "over" | "under";
  readonly needed: number;
  /** Only this part of the game counts ("more": what comes after the bet was placed). Undefined: the whole game. */
  readonly part?: Part;
}
export type ReadPick = { readonly kind: "player"; readonly name: string; readonly lines: readonly PickLine[] } | { readonly kind: "team"; readonly team: string };

const WINS = /^(?:ml|moneyline|money line|w|win|wins|to win)$/;
const SPREAD = /^[+\-−–]\s*\d+(?:[.,]\d+)?\s*(?:pts?|points?|spread|handicap|hcp|ah)?$/;
const TEAM_TOTAL = /^(?:(?:team\s+)?(?:total|tt)\s+)?(?:(?:over|under|o|u)\s*)?\d+(?:[.,]\d+)?\s*\+?\s*(?:pts?|points?)?$/;
const PART = /\b(?:[12]h|[1-4]q|ot)\b/g;

/** A pick on a team of the game: that it wins, its spread, its own total. */
function readTeam(text: string): string | null {
  const words = text.split(" ");
  for (let n = Math.min(3, words.length); n > 0; n--) {
    const team = teamCode(words.slice(0, n).join(" "));
    if (!team) continue;
    const rest = words.slice(n).join(" ").replace(PART, " ").replace(/\s+/g, " ").trim();
    return !rest || WINS.test(rest) || SPREAD.test(rest) || TEAM_TOTAL.test(rest) ? team : null;
  }
  return null;
}

/** The words of a pick after the name, one by one: a part of the game, "3pm", a number (with its "+"), a word, a sign. */
const TOKEN = /\s*(?:@?([12]h|[1-4]q|ot)(?![\p{L}\p{N}])|(3pm)(?![\p{L}\p{N}])|(\d+(?:[.,]\d+)?)(\s*\+(?!\s*\d))?|(\p{L}+)|([+/&,]))/uy;
const statOf = (word: string) => STAT_WORDS.find(([, re]) => re.test(word))?.[0];
const NOTHING_SAID = /^(?:alt|live|to|score|have|record|get|make|total)$/;

/** The lines a pick says after the player's name; null when anything in it is not understood. */
function readLines(rest: string): PickLine[] | null {
  const text = rest.replace(/\([^()]*\bleft\b[^()]*\)/g, " ").replace(/\bor more\b/g, " ").trim();
  const out: PickLine[] = [];
  let [side, n, plus, stats, part, joined]: ["" | "over" | "under", number | null, boolean, Stat[], Part | undefined, boolean] = ["", null, false, [], undefined, false];
  const done = () => {
    if (n === null || !stats.length) return false;
    const needed = side === "under" ? Math.ceil(n) - 1 : side === "over" && !plus ? Math.floor(n) + 1 : Math.ceil(n);
    out.push({ stats: STATS.filter((s) => stats.includes(s)), side: side || "over", needed, ...(part ? { part } : {}) });
    [side, n, plus, stats, part, joined] = ["", null, false, [], undefined, false];
    return true;
  };
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < text.length) {
    const m = TOKEN.exec(text);
    if (!m) return null;
    const [, inPart, three, number, more, word] = m;
    if (inPart) {
      if (part && part !== inPart) return null;
      part = inPart as Part;
    } else if (number) {
      if (n !== null && !done()) return null;
      [n, plus, joined] = [Number(number.replace(",", ".")), !!more, false];
    } else if (three || word) {
      const stat = three ? "3pm" : statOf(word!);
      if (stat) {
        // "10 reb blk": two stats with nothing between them are not a sum
        if (stats.length && !joined) return null;
        stats.push(stat);
        joined = false;
      } else if (word === "pra") {
        if (stats.length) return null;
        stats.push("pts", "reb", "ast");
      } else if (/^(?:over|under|o|u)$/.test(word!)) {
        if (n !== null && !done()) return null;
        if (side) return null;
        side = word!.startsWith("o") ? "over" : "under";
      } else if (word === "more") part = "more";
      else if (word === "or" || word === "and") {
        if (!done()) return null;
      } else if (!NOTHING_SAID.test(word!)) return null;
    } else {
      if (!stats.length && out.length === 0) return null;
      joined = true;
    }
  }
  if (joined) return null;
  return done() ? out : null;
}

/** What a pick says; null when it is not sure (a game's total, words not known, no number). */
export function readPick(text: string): ReadPick | null {
  const all = text.trim().replace(/\s+/g, " ");
  const low = fold(all);
  const team = readTeam(low);
  if (team) return { kind: "team", team };
  const words = all.split(" ");
  const at = words.findIndex((w) => /^(?:[ou]?\d|over$|under$|[ou]$|more$)/i.test(w) || !!statOf(fold(w)) || fold(w) === "pra");
  if (at < 1 || at > 4) return null;
  const name = words.slice(0, at).join(" ");
  if (!/^[\p{L}\p{M}'’.\- ]+$/u.test(name) || teamCode(name)) return null;
  // dots and commas stay here: "24.5"
  const lines = readLines(words.slice(at).join(" ").toLowerCase());
  return lines && { kind: "player", name, lines };
}

/** Whether a game's number wins the line. */
export const meets = (line: PickLine, got: number) => (line.side === "over" ? got >= line.needed : got <= line.needed);

/** A player of now, as StatMuse builder's data/players.json has him; `team`: the NBA's short name ("MIA"). */
export interface NbaPlayer {
  readonly name: string;
  readonly espn: string;
  readonly team: string;
}

/** bettracker's nicknames (its src/lib/nicknames.ts, 2026-12-30): what no list of players has. */
const NICKNAMES: Readonly<Record<string, string>> = {
  ad: "Anthony Davis",
  ag: "Aaron Gordon",
  alpi: "Alperen Sengun",
  ant: "Anthony Edwards",
  "ant man": "Anthony Edwards",
  antman: "Anthony Edwards",
  book: "Devin Booker",
  bron: "LeBron James",
  clax: "Nic Claxton",
  cp3: "Chris Paul",
  dame: "Damian Lillard",
  ddr: "DeMar DeRozan",
  deebo: "DeMar DeRozan",
  dfs: "Dorian Finney-Smith",
  dlo: "D'Angelo Russell",
  domas: "Domantas Sabonis",
  dray: "Draymond Green",
  fvv: "Fred VanVleet",
  giannis: "Giannis Antetokounmpo",
  "greek freak": "Giannis Antetokounmpo",
  gtj: "Gary Trent Jr.",
  hali: "Tyrese Haliburton",
  ihart: "Isaiah Hartenstein",
  jdub: "Jalen Williams",
  "j dub": "Jalen Williams",
  jjj: "Jaren Jackson Jr.",
  joker: "Nikola Jokic",
  jokic: "Nikola Jokic",
  jt: "Jayson Tatum",
  kat: "Karl-Anthony Towns",
  kcp: "Kentavious Caldwell-Pope",
  kd: "Kevin Durant",
  "king james": "LeBron James",
  kp: "Kristaps Porzingis",
  kpj: "Kevin Porter Jr.",
  luka: "Luka Doncic",
  melo: "LaMelo Ball",
  mpj: "Michael Porter Jr.",
  naw: "Nickeil Alexander-Walker",
  pg: "Paul George",
  pg13: "Paul George",
  russ: "Russell Westbrook",
  sga: "Shai Gilgeous-Alexander",
  spida: "Donovan Mitchell",
  steph: "Stephen Curry",
  thj: "Tim Hardaway Jr.",
  tjd: "Trayce Jackson-Davis",
  wemby: "Victor Wembanyama",
  wiggs: "Andrew Wiggins",
};
const wordsIn = (name: string) =>
  fold(name)
    .split(/[\s-]+/)
    .filter((w) => w && !/^(?:jr|sr|ii|iii|iv)$/.test(w));

/** A typed name can be this player's: the start or the end of the name, its first and last words, "J Tatum", or initials ("SGA"). */
function fits(typed: readonly string[], name: readonly string[]): boolean {
  const n = typed.length;
  if (!n || n > name.length) return false;
  const same = (part: readonly string[]) => part.every((w, i) => w === typed[i]);
  if (same(name.slice(0, n)) || same(name.slice(-n))) return true;
  if (n === 1) return typed[0]!.length > 2 && typed[0] === name.map((w) => w[0]).join("");
  const [first, last] = [typed[0]!, typed[n - 1]!];
  return last === name[name.length - 1] && (first === name[0] || (n === 2 && first.length === 1 && name[0]!.startsWith(first)));
}

/** The one player of these two teams a typed name is; null when it is nobody, or can be two of them. */
export function playerNamed(typed: string, players: readonly NbaPlayer[], teams: readonly string[]): NbaPlayer | null {
  const words = wordsIn(NICKNAMES[wordsIn(typed).join(" ")] ?? typed);
  const here = players.filter((p) => teams.includes(p.team));
  const full = here.filter((p) => wordsIn(p.name).join(" ") === words.join(" "));
  const found = full.length ? full : here.filter((p) => fits(words, wordsIn(p.name)));
  return found.length === 1 ? found[0]! : null;
}

/** "Mitchell"; his whole name when another player of these two teams has the same last name. */
export function shortName(p: NbaPlayer, players: readonly NbaPlayer[], teams: readonly string[]): string {
  const last = (x: NbaPlayer) => x.name.replace(/\s+(?:Jr\.?|Sr\.?|II|III|IV)$/, "").split(" ").slice(1).join(" ") || x.name;
  return players.some((x) => x !== p && teams.includes(x.team) && last(x) === last(p)) ? p.name : last(p);
}

/** StatMuse builder's players file; null when it is not one. */
export function readPlayersFile(json: unknown): NbaPlayer[] | null {
  const list = (json as { players?: unknown } | null)?.players;
  if (!Array.isArray(list)) return null;
  const out = list.filter((p): p is NbaPlayer => !!p && typeof p.name === "string" && typeof p.espn === "string" && /^\d+$/.test(p.espn) && typeof p.team === "string").map(({ name, espn, team }) => ({ name, espn, team }));
  return out.length ? out : null;
}
