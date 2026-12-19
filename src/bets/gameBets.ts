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

/** Two teams in either order, as one key. */
const pair = (a: string, b: string) => [a, b].sort().join("|");

/** The NBA games (as `pair`s) a card's game text names. */
function pairsOf(game: string): Set<string> {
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
  /** What was bet; a dutch's or a rollover's name. */
  readonly text: string;
  readonly odds: string;
  readonly stake: string;
  /** How it came out ("Won", "Lost", "Cashed out R$ 85,00"); "" while it is still open. */
  readonly result: string;
  /** bettracker's colour for it: "win", "loss", "partial", "neutral", "pending". */
  readonly tone: string;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

function lineOf(c: Record<string, unknown>): GameBet {
  const pill = obj(c.pill);
  const open = typeof c.settled === "boolean" ? !c.settled : /^(pending|open)$/i.test(str(pill.label));
  return {
    key: str(c.key),
    text: str(c.title) || str(c.label) || "Bet",
    odds: str(c.odds),
    stake: str(c.stake),
    result: open ? "" : str(obj(c.cashout).text) || str(pill.label),
    tone: open ? "pending" : str(pill.tone),
  };
}

/** The day's bets by game: a bet with more than one game is under each of them. */
export type DayGameBets = ReadonlyMap<string, readonly GameBet[]>;

export function betsByGame(cards: readonly unknown[]): DayGameBets {
  const out = new Map<string, GameBet[]>();
  for (const card of cards) {
    const c = obj(card);
    if (!str(c.key)) continue;
    for (const p of pairsOf(str(c.game))) {
      const list = out.get(p);
      if (list) list.push(lineOf(c));
      else out.set(p, [lineOf(c)]);
    }
  }
  return out;
}

const NONE: readonly GameBet[] = [];
/** The bets on the game of these two teams (tricodes). */
export const betsOn = (bets: DayGameBets, away: string | undefined, home: string | undefined): readonly GameBet[] => (away && home && bets.get(pair(away, home))) || NONE;

/** Where bettracker shows one bet: its Bets page on that day, the bet picked (its own calendar drawer's link). */
export const betUrl = (date: string, cardKey: string) => `/bets?day=${encodeURIComponent(date)}&sel=${encodeURIComponent(cardKey)}`;
