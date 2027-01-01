import { obj, pairsOf, str, teamName } from "../bets/gameBets";

// Pure; tested in gameLinks.test.ts. A game's pages on other sites, each address built as the owner's other apps build it.

/** A game as those addresses need it: its NBA id, the NBA's (US Eastern) date and the teams' short names ("NYK"). */
export interface LinkGame {
  readonly id: string;
  readonly day: string;
  readonly away: string;
  readonly home: string;
}

const teams = (g: LinkGame) => `${g.away.toLowerCase()}-vs-${g.home.toLowerCase()}`;

/** GT-91: the box score on Hoops Junkie: Hoop Rotations' rule (rotationkit src/app/gameLinks.ts, boxScoreUrl). */
export const boxScoreUrl = (g: LinkGame) => `https://hoopsjunkie.io/games/${g.day}/${teams(g)}`;

/** GT-91: the game on NBA.com: bettracker's rule (its src/lib/boxScore.ts, nbaBoxScoreUrl). */
export const nbaGameUrl = (g: LinkGame) => `https://www.nba.com/game/${teams(g)}-${g.id}/box-score`;

/** GT-164: an older season's game, which Hoops Junkie has no page for: NBA.com's games of its day, calendarkit's rule (its src/data/nbaHistory.ts, pastGameUrl). */
export const nbaDayUrl = (day: string) => `https://www.nba.com/games?date=${day}`;

/** A game's text as bettracker matches it (its src/lib/gamesInvolved.ts, gameMatchKey): "NYK @ Cavs" → "cavs vs nyk". */
const matchKey = (game: string) =>
  game
    .trim()
    .split(/\s*@\s*|\s+(?:vs?\.?|x)\s+/i)
    .map((s) =>
      s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim(),
    )
    .sort()
    .join(" vs ");

/**
 * GT-93: SelfChat on this game's messages: bettracker's address (its src/lib/ramble.ts, rambleGameUrl). A game nobody bet
 * on goes by its two teams' names; one with a bet by the words of the bet, so `cards` are the day's bets, once known.
 * `day`: bettracker's day of the game. "" when a team is not known.
 */
export function selfChatUrl(g: Pick<LinkGame, "day" | "away" | "home">, cards: readonly unknown[]): string {
  const [away, home] = [teamName(g.away), teamName(g.home)];
  if (!away || !home || !g.day) return "";
  const named = `${away} @ ${home}`;
  const [on] = pairsOf(named);
  // a card with several games joins them with " · "
  const typed = cards.flatMap((c) => str(obj(c).game).split(/\s+·\s+/)).filter((t) => pairsOf(t).size === 1 && pairsOf(t).has(on!)).map(matchKey);
  const key = matchKey(named);
  return `https://selfchat.alexlcb.workers.dev/?${new URLSearchParams({ ramble: `game:${g.day}:${typed.includes(key) ? key : (typed[0] ?? key)}` })}`;
}
