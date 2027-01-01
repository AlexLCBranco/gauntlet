// Pure; tested in gameBets.test.ts. GT-71: which of a day's bets are on an NBA game, for the Slate's "⋯" menu.
//
// bettracker's cards say their games as text ("Celtics @ Warriors", more than one joined by " · "), as the owner typed
// them. A game is matched the way bettracker matches its own game rows and box score links (its src/lib/boxScore.ts
// teamIndex / teamOf, src/lib/tidy.ts splitGames / gameTeams): both sides are NBA teams, in either order, however they
// are written ("Cavs", "CLE", "Cleveland Cavaliers"). Its names table is copied here: the betkit does not give it out.

import { SLATE_TIME_ZONE, slateDayOf } from "../slate/today";

const TEAMS: readonly (readonly [tricode: string, city: string, name: string, ...short: string[]])[] = [
  ["ATL", "Atlanta", "Hawks", "atl hawks"],
  ["BOS", "Boston", "Celtics", "celts", "cs"],
  ["BKN", "Brooklyn", "Nets", "bk", "brk", "bkn nets"],
  ["CHA", "Charlotte", "Hornets", "cho", "bugs"],
  ["CHI", "Chicago", "Bulls"],
  ["CLE", "Cleveland", "Cavaliers", "cavs"],
  ["DAL", "Dallas", "Mavericks", "mavs"],
  ["DEN", "Denver", "Nuggets", "nugs"],
  ["DET", "Detroit", "Pistons", "stons"],
  ["GSW", "Golden State", "Warriors", "dubs", "gs"],
  ["HOU", "Houston", "Rockets", "rox"],
  ["IND", "Indiana", "Pacers", "indy"],
  ["LAC", "LA", "Clippers", "clips", "los angeles clippers"],
  ["LAL", "Los Angeles", "Lakers", "la lakers", "lakeshow"],
  ["MEM", "Memphis", "Grizzlies", "grizz", "grizzles"],
  ["MIA", "Miami", "Heat"],
  ["MIL", "Milwaukee", "Bucks"],
  ["MIN", "Minnesota", "Timberwolves", "wolves", "twolves", "t-wolves", "minny"],
  ["NOP", "New Orleans", "Pelicans", "pels", "no", "nola"],
  ["NYK", "New York", "Knicks", "ny", "ny knicks"],
  ["OKC", "Oklahoma City", "Thunder"],
  ["ORL", "Orlando", "Magic"],
  ["PHI", "Philadelphia", "76ers", "sixers", "philly"],
  ["PHX", "Phoenix", "Suns", "pho"],
  ["POR", "Portland", "Trail Blazers", "blazers", "trailblazers"],
  ["SAC", "Sacramento", "Kings"],
  ["SAS", "San Antonio", "Spurs", "sa"],
  ["TOR", "Toronto", "Raptors", "raps"],
  ["UTA", "Utah", "Jazz"],
  ["WAS", "Washington", "Wizards", "wiz", "wsh"],
];

/** A name as names are compared: no accents, dots or apostrophes, lower case. */
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[.'’]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const INDEX = new Map<string, string>();
for (const [tri, city, name, ...short] of TEAMS) {
  // a city two teams share ("LA", "Los Angeles") is nobody's
  const cities = tri === "LAC" || tri === "LAL" ? [] : [city];
  for (const alias of [tri, name, `${city} ${name}`, ...cities, ...short]) INDEX.set(fold(alias), tri);
}

/** The tricode of a team, however it is written; "" when it is none of the 30, or a city two of them share. */
export const teamCode = (name: string) => INDEX.get(fold(name)) ?? "";

/** A team as bettracker writes it ("Trail Blazers"), from its tricode; "" when it is none of the 30. */
export const teamName = (tri: string) => TEAMS.find(([t]) => t === tri)?.[2] ?? "";

/** Two teams in either order, as one key. */
const pair = (a: string, b: string) => [a, b].sort().join("|");

/** The two sides of each game a card's game text names, as written. */
const sidesOf = (game: string) => game.split(/\s+·\s+|\s*[/;,]\s*/).map((one) => one.split(/\s*@\s*|\s+(?:vs?\.?|x)\s+/i));

/** The NBA games (as `pair`s) a card's game text names. */
export function pairsOf(game: string): Set<string> {
  const out = new Set<string>();
  for (const written of sidesOf(game)) {
    const sides = written.map((s) => INDEX.get(fold(s)));
    const [a, b] = sides;
    if (sides.length === 2 && a && b && a !== b) out.add(pair(a, b));
  }
  return out;
}

/** Whether a card's (or a piece's) game text names the game looked at. */
export type On = (game: string) => boolean;
const onPair = (p: string): On => (game) => pairsOf(game).has(p);
/**
 * GT-145: the same for a football match, from every way its two teams are written (footykit's names). bettracker's own
 * rule for football (its src/lib/mySlate.ts, matchOf): one of the two teams is enough, a team plays once a day.
 */
export function onMatch(names: readonly string[]): On {
  const known = new Set(names.map(fold).filter(Boolean));
  return (game) =>
    sidesOf(game).some((written) => {
      const sides = written.map(fold);
      return sides.length === 2 && !sides.every((s) => INDEX.has(s)) && sides.some((s) => known.has(s));
    });
}

/** GT-134: one leg of a line, as the game it is shown on sees it. */
export interface BetLeg {
  readonly text: string;
  /** On this game: the bright one. */
  readonly here: boolean;
  /** A leg on another game that ended: "won", "lost" …; "" = not ended, or bettracker does not know. */
  readonly end: string;
  /** The NBA's id of its game while it is still to end: its start time is said. "" otherwise. */
  readonly waits: string;
}
/** A leg as bettracker says it (its BT-244), before a game is looked at. */
interface Piece {
  readonly text: string;
  readonly day: string;
  readonly ids: readonly string[];
  readonly game: string;
  readonly pairs: ReadonlySet<string>;
  readonly result: string;
}

/** One line of the "Your bets" part: what the bet's card says, in short. */
export interface GameBet {
  /** The card's key in bettracker ("bet:<id>", "dutch:<id>", "rollover:<id>"). */
  readonly key: string;
  /** What was bet; a dutch's or a rollover's name, or, with pieces on other games too, its pieces: this game's first (GT-78). */
  readonly text: string;
  /** GT-78: a rollover (tagged and tinted). */
  readonly rollover: boolean;
  readonly odds: string;
  readonly stake: string;
  /** How it came out ("Won", "Banked win", "Lost", "Cashed out R$ 85,00"); "" while it is still open, but a ladder being played says "Alive", or "Lives" once its bet on this game won (GT-136). */
  readonly result: string;
  /** bettracker's colour for it: "win", "loss", "partial", "neutral", "pending", "alive" (a ladder being played). */
  readonly tone: string;
  /** GT-106: bettracker lists it under a later day now (a ladder that went on). */
  readonly moved?: boolean;
  /** Something of it is still to settle: a leg on another game may still wait for it. */
  readonly open: boolean;
  /** GT-144: one of a bet logged twice (bettracker's BT-278: each is a card of its own), marked "×2". */
  readonly twice?: boolean;
  /** GT-161: both of them, drawn as one line (`pairsAsOne`). */
  readonly both?: boolean;
  /** GT-134: its legs, this game's first, when it has some on other games (a ladder: always), in place of `text`. */
  readonly legs?: readonly BetLeg[];
  /** GT-134: a ladder's name ("Ladder ×2"), said before its legs. */
  readonly ladder?: string;
  /** GT-134: what `legs` is made of (betsOn). */
  readonly pieces?: readonly Piece[];
  /** GT-159: a dutch's splits, one or the other: never drawn as `legs`. */
  readonly splits?: readonly Piece[];
  /** GT-159: what it bets on this game, pick by pick, each once ("Davion Mitchell 8 ass"). */
  readonly picks: readonly string[];
}

export const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
export const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

/**
 * GT-78: what the line says on the game `on`. A rollover or a dutch with pieces on more than one game:
 * its pieces, the ones on this game first, each part in its own order, joined as bettracker joins them (" + " for a
 * rollover, " / " for a dutch, whose pieces are one or the other). Anything else: its name.
 */
function textOf(c: Record<string, unknown>, on: On): string {
  const name = str(c.title) || str(c.label) || "Bet";
  if ((c.kind !== "rollover" && c.kind !== "dutch") || !Array.isArray(c.lines)) return name;
  const pieces = c.lines.map(obj).filter((l) => str(l.text));
  const here = pieces.filter((l) => on(str(l.game)));
  if (!here.length || here.length === pieces.length) return name;
  return [...here, ...pieces.filter((l) => !here.includes(l))].map((l) => str(l.text)).join(c.kind === "dutch" ? " / " : " + ");
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);
const ENDS: Readonly<Record<string, string>> = { won: "won", lost: "lost", void: "money back", "cash-out": "cashed out", "half-won": "half won", "half-lost": "half lost" };

/** GT-134: every leg of a card; none in an answer from before bettracker's BT-244. */
function piecesOf(c: Record<string, unknown>): Piece[] {
  if (!Array.isArray(c.legs)) return [];
  return c.legs.map(obj).filter((l) => str(l.text)).map((l) => ({ text: str(l.text), day: str(l.day), ids: strings(l.gameIds), game: str(l.game), pairs: pairsOf(str(l.game)), result: str(l.result) }));
}

const once = (texts: readonly string[]) => [...new Set(texts)];
/** GT-159: a card's picks on the game `on` in an answer with no legs: its lines there, or (a single bet) its title. */
const picksOf = (c: Record<string, unknown>, on: On) => (c.kind === "bet" ? [str(c.title)] : once((Array.isArray(c.lines) ? c.lines : []).map(obj).filter((l) => on(str(l.game))).map((l) => str(l.text)))).filter(Boolean);

/**
 * GT-134: a line's legs on a game (`isHere`): the ones on it first, then the others. A ladder: only the legs of the rung played that day.
 */
function withLegs(bet: GameBet, isHere: (p: Piece) => boolean): GameBet {
  const said = bet.pieces ?? bet.splits;
  const b = said ? { ...bet, picks: once(said.filter(isHere).map((p) => p.text)) } : bet;
  if (!b.pieces?.length) return b;
  const here = b.pieces.filter(isHere);
  const days = new Set(here.map((p) => p.day));
  const others = b.pieces.filter((p) => !isHere(p) && (!b.ladder || days.has(p.day)));
  if (!here.length || (!others.length && !b.ladder)) return b;
  return {
    ...b,
    legs: [
      ...here.map((p): BetLeg => ({ text: p.text, here: true, end: "", waits: "" })),
      // a bet that is over waits for nothing: a leg still "pending" is one nobody wrote a result for
      ...others.map((p): BetLeg => ({ text: p.text, here: false, end: ENDS[p.result] ?? "", waits: b.open && p.result === "pending" ? (p.ids[0] ?? "") : "" })),
    ],
  };
}

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: SLATE_TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const dayWords = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
/** GT-134: when a leg's game starts, said on the day `date`: "22:30", with its day when that is another one. */
export function startWords(iso: string | null | undefined, date: string): string {
  const ms = iso ? Date.parse(iso) : NaN;
  if (Number.isNaN(ms)) return "";
  const day = slateDayOf(ms);
  return day === date ? clock.format(ms) : `${dayWords.format(Date.parse(`${day}T12:00:00Z`)).replace(",", "")}, ${clock.format(ms)}`;
}

/** A line in pieces to write one after the other, the dim ones being the legs on other games. `start`: a game's start in words. */
export function wordsOf(b: GameBet, start: (gameId: string) => string): { readonly text: string; readonly dim: boolean }[] {
  if (!b.legs) return [{ text: b.text, dim: false }];
  const said = (l: BetLeg) => [l.text, l.end || (l.waits && start(l.waits))].filter(Boolean).join(" · ");
  const here = b.legs.filter((l) => l.here).map((l) => l.text).join(" + ");
  return [{ text: here, dim: false }, ...b.legs.filter((l) => !l.here).map((l) => ({ text: `+ ${said(l)}`, dim: true }))];
}

/**
 * GT-136: what a ladder still being played says on the game `on`: "Alive" while its bet there is to settle, "Lives" once
 * that bet won (bettracker's BT-239 says it per game: `ladder.games`). Null: not a ladder, or one that is over. An answer
 * kept from before BT-239 only says that it is being played: "Alive".
 */
function ladderSays(c: Record<string, unknown>, on: On): Pick<GameBet, "result" | "tone"> | null {
  const pill = obj(c.pill);
  const { state, games } = obj(c.ladder);
  if (str(pill.tone) !== "alive" && state !== "alive") return null;
  const here = Array.isArray(games) ? games.map(obj).find((g) => on(str(g.game))) : undefined;
  const result = str(here?.result);
  if (!here || result === "pending") return { result: "Alive", tone: "alive" };
  return { result: str(here.label), tone: { won: "win", "half-won": "win", lost: "loss", "half-lost": "partial" }[result] ?? "neutral" };
}

function lineOf(c: Record<string, unknown>, on: On): GameBet {
  const pill = obj(c.pill);
  // GT-78: won, its money waiting for the next bet (bettracker BT-145). bettracker counts such a rollover as still open.
  const banked = c.banked === true;
  const open = !banked && (typeof c.settled === "boolean" ? !c.settled : /^(pending|open)$/i.test(str(pill.label)));
  // GT-126: a ladder being played says how it stands on this game; every other open bet says nothing
  const playing = open ? ladderSays(c, on) : null;
  const pieces = piecesOf(c);
  return {
    // a dutch's pieces are one or the other
    ...(pieces.length ? (c.kind === "dutch" ? { splits: pieces } : { pieces }) : {}),
    ...(pieces.length && c.kind === "ladder" ? { ladder: str(c.title) || "Ladder" } : {}),
    key: str(c.key),
    text: textOf(c, on),
    picks: picksOf(c, on),
    rollover: c.kind === "rollover",
    ...(c.twice === true ? { twice: true } : {}),
    odds: str(c.odds),
    stake: str(c.stake),
    open,
    ...(playing ?? {
      result: banked ? "Banked win" : open ? "" : str(obj(c.cashout).text) || str(pill.label),
      tone: banked ? "win" : open ? "pending" : str(pill.tone),
    }),
  };
}

/** The day's bets by game: a bet with more than one game is under each of them. */
export type DayGameBets = ReadonlyMap<string, readonly GameBet[]>;

/** `movedOn`: GT-106, the day's `movedOn` (betsDay.ts), after its own bets. */
export function betsByGame(cards: readonly unknown[], movedOn: readonly unknown[] = []): DayGameBets {
  const out = new Map<string, GameBet[]>();
  const add = (card: unknown, moved: boolean) => {
    const c = obj(card);
    if (!str(c.key)) return;
    for (const p of pairsOf(str(c.game))) {
      const line = moved ? { ...lineOf(c, onPair(p)), moved } : lineOf(c, onPair(p));
      const list = out.get(p);
      if (list) list.push(line);
      else out.set(p, [line]);
    }
  };
  for (const c of cards) add(c, false);
  for (const c of movedOn) add(c, true);
  return out;
}

const NONE: readonly GameBet[] = [];
/** The bets on the game of these two teams (tricodes; GT-134: `gameId`, the NBA's id of it, when known). */
export function betsOn(bets: DayGameBets, away: string | undefined, home: string | undefined, gameId = ""): readonly GameBet[] {
  const on = away && home ? pair(away, home) : "";
  // the NBA's id tells two games of the same teams apart
  return bets.get(on)?.map((b) => withLegs(b, (p) => (gameId && p.ids.length ? p.ids.includes(gameId) : p.pairs.has(on)))) ?? NONE;
}

/**
 * GT-161: the lines to draw: the two of a bet logged twice are one while they say the same in everything, the first one's.
 * Once they differ (one settled, one cashed out) each has its line again. The number on the button still counts both.
 */
export function pairsAsOne(bets: readonly GameBet[]): GameBet[] {
  const out: GameBet[] = [];
  const alone = new Map<string, number>();
  for (const b of bets) {
    const says = b.twice ? JSON.stringify({ ...b, key: "" }) : "";
    const first = says ? alone.get(says) : undefined;
    if (first === undefined) {
      if (says) alone.set(says, out.length);
      out.push(b);
    } else {
      out[first] = { ...out[first]!, both: true };
      // four the same are two pairs
      alone.delete(says);
    }
  }
  return out;
}

/**
 * GT-165: the bets as short lines of plain text, for a football card: "Brighton G ×2 · won". `secret`: how they came out
 * is left out (the match's score is hidden).
 */
export const cardLines = (bets: readonly GameBet[], start: (gameId: string) => string, secret = false): string[] =>
  pairsAsOne(bets).map((b) => {
    const words = wordsOf(b, start).map((w) => w.text).join(" ");
    const end = secret ? "" : b.result.slice(0, 1).toLowerCase() + b.result.slice(1);
    return `${b.legs && b.ladder ? `${b.ladder}: ` : ""}${words}${b.twice ? " ×2" : ""}${end && ` · ${end}`}`;
  });

/** GT-145: the bets on a football match (`names`: onMatch), the day's own first, then the ones listed under a later day now. */
export function betsOnMatch(cards: readonly unknown[], movedOn: readonly unknown[], names: readonly string[]): GameBet[] {
  const on = onMatch(names);
  const lines = (list: readonly unknown[]) => list.map(obj).filter((c) => str(c.key) && on(str(c.game))).map((c) => withLegs(lineOf(c, on), (p) => on(p.game)));
  return [...lines(cards), ...lines(movedOn).map((b) => ({ ...b, moved: true }))];
}

/** GT-135: a pick planned for the day, not a bet yet. */
export interface PlannedPick {
  readonly id: string;
  readonly text: string;
  /** "" = none written. */
  readonly odds: string;
  /** Its day is over and it was never placed. */
  readonly over: boolean;
}

/** GT-135: the picks planned on a game, in bettracker's order. `planned`: the day's answer's; `game`: its two teams, however written ("NYK @ CLE"); GT-145: `names`, a football match's teams instead. */
export function plannedOn(planned: unknown, game: string, names?: readonly string[]): readonly PlannedPick[] {
  const [pair] = pairsOf(game);
  const on = names ? onMatch(names) : pair ? onPair(pair) : null;
  if (!on || !Array.isArray(planned)) return [];
  return planned
    .map(obj)
    .filter((p) => str(p.id) && str(p.text) && on(str(p.game)))
    .map((p) => ({ id: str(p.id), text: str(p.text), odds: str(p.odds), over: p.state === "not-placed" }));
}

/** Where bettracker shows one bet: its Bets page on that day, the bet picked (its own calendar drawer's link). One it lists
    under another day now (GT-106) is not on that day's page: picked with no day, as a ladder's own link does. */
export const betUrl = (date: string, b: Pick<GameBet, "key" | "moved">) => `/bets?${b.moved ? "" : `day=${encodeURIComponent(date)}&`}sel=${encodeURIComponent(b.key)}`;
