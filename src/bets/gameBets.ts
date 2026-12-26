// Pure; tested in gameBets.test.ts. GT-71: which of a day's bets are on an NBA game, for the Slate's "⋯" menu.
//
// bettracker's cards say their games as text ("Celtics @ Warriors", more than one joined by " · "), as the owner typed
// them. A game is matched the way bettracker matches its own game rows and box score links (its src/lib/boxScore.ts
// teamIndex / teamOf, src/lib/tidy.ts splitGames / gameTeams): both sides are NBA teams, in either order, however they
// are written ("Cavs", "CLE", "Cleveland Cavaliers"). Its names table is copied here: the betkit does not give it out.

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

const key = (s: string) =>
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
  for (const alias of [tri, name, `${city} ${name}`, ...cities, ...short]) INDEX.set(key(alias), tri);
}

/** A team as bettracker writes it ("Trail Blazers"), from its tricode; "" when it is none of the 30. */
export const teamName = (tri: string) => TEAMS.find(([t]) => t === tri)?.[2] ?? "";

/** Two teams in either order, as one key. */
const pair = (a: string, b: string) => [a, b].sort().join("|");

/** The NBA games (as `pair`s) a card's game text names. */
export function pairsOf(game: string): Set<string> {
  const out = new Set<string>();
  for (const one of game.split(/\s+·\s+|\s*[/;,]\s*/)) {
    const sides = one.split(/\s*@\s*|\s+(?:vs?\.?|x)\s+/i).map((s) => INDEX.get(key(s)));
    const [a, b] = sides;
    if (sides.length === 2 && a && b && a !== b) out.add(pair(a, b));
  }
  return out;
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
  /** How it came out ("Won", "Banked win", "Lost", "Cashed out R$ 85,00"); "" while it is still open, but "Lives" on a ladder being played (GT-126). */
  readonly result: string;
  /** bettracker's colour for it: "win", "loss", "partial", "neutral", "pending", "alive" (a ladder being played). */
  readonly tone: string;
  /** GT-106: bettracker lists it under a later day now (a ladder that went on). */
  readonly moved?: boolean;
}

export const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
export const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

/**
 * GT-78: what the line says on the game `on` (a `pair`). A rollover or a dutch with pieces on more than one game:
 * its pieces, the ones on this game first, each part in its own order, joined as bettracker joins them (" + " for a
 * rollover, " / " for a dutch, whose pieces are one or the other). Anything else: its name.
 */
function textOf(c: Record<string, unknown>, on: string): string {
  const name = str(c.title) || str(c.label) || "Bet";
  if ((c.kind !== "rollover" && c.kind !== "dutch") || !Array.isArray(c.lines)) return name;
  const pieces = c.lines.map(obj).filter((l) => str(l.text));
  const here = pieces.filter((l) => pairsOf(str(l.game)).has(on));
  if (!here.length || here.length === pieces.length) return name;
  return [...here, ...pieces.filter((l) => !here.includes(l))].map((l) => str(l.text)).join(c.kind === "dutch" ? " / " : " + ");
}

function lineOf(c: Record<string, unknown>, on: string): GameBet {
  const pill = obj(c.pill);
  // GT-78: won, its money waiting for the next bet (bettracker BT-145). bettracker counts such a rollover as still open.
  const banked = c.banked === true;
  const open = !banked && (typeof c.settled === "boolean" ? !c.settled : /^(pending|open)$/i.test(str(pill.label)));
  // GT-126: a ladder being played says so ("Lives", bettracker BT-228); every other open bet says nothing
  const lives = open && str(pill.tone) === "alive";
  return {
    key: str(c.key),
    text: textOf(c, on),
    rollover: c.kind === "rollover",
    odds: str(c.odds),
    stake: str(c.stake),
    result: banked ? "Banked win" : open && !lives ? "" : str(obj(c.cashout).text) || str(pill.label),
    tone: banked ? "win" : open && !lives ? "pending" : str(pill.tone),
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
      const line = moved ? { ...lineOf(c, p), moved } : lineOf(c, p);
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
/** The bets on the game of these two teams (tricodes). */
export const betsOn = (bets: DayGameBets, away: string | undefined, home: string | undefined): readonly GameBet[] => (away && home && bets.get(pair(away, home))) || NONE;

/** Where bettracker shows one bet: its Bets page on that day, the bet picked (its own calendar drawer's link). One it lists
    under another day now (GT-106) is not on that day's page: picked with no day, as a ladder's own link does. */
export const betUrl = (date: string, b: Pick<GameBet, "key" | "moved">) => `/bets?${b.moved ? "" : `day=${encodeURIComponent(date)}&`}sel=${encodeURIComponent(b.key)}`;
