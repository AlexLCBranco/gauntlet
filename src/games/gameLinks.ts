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
