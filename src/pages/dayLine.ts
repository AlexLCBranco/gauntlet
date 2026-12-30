// Pure, no DOM, no tldraw; tested in dayLine.test.ts.
//
// GT-163: the line of links on top of a day's boards, "Tue 29 Dec › NBA › Mavericks @ Heat": the day, then the sport,
// then the game; and beside it the boards under the one shown. Drawn by DayLineBar.tsx on the whiteboard, and in the bar on
// top of a game's board (../games/GameBar.tsx), which knows the whiteboard's sport boards only from this browser's list
// of them (SPORT_BOARDS): a game's board is a document of its own.

import { SPORT_NAMES, SPORTS, isSport, type Sport } from "./daySports";
import { dayPageOf, isExtras, madeFrom, sportOfPage, sportPageOf, type PageOfDay } from "./extras";
import { shortDayNoYear } from "./pageDay";

/** One board in the line. */
export interface Crumb {
  readonly words: string;
  /** The whiteboard's page; null: the whiteboard has none (the day's own board is in the Library). */
  readonly page: string | null;
  /** It is the board shown. */
  readonly here?: true;
}
/** A game's board. */
export interface GameCrumb {
  readonly id: string;
  readonly words: string;
  readonly sport: Sport;
}
export interface DayLine {
  readonly day: string;
  /** The day, and the sport or Extras when the page is one. */
  readonly path: readonly Crumb[];
  /** The day's pages under the one shown. */
  readonly pages: readonly Crumb[];
  /** The game boards under it: a game is under its sport's board when there is one, else straight under the day. */
  readonly games: readonly GameCrumb[];
}

/** The line of page `id` of the whiteboard, on day `day` with these game boards. */
export function dayLineOf(pages: readonly PageOfDay[], id: string, day: string, games: readonly GameCrumb[]): DayLine {
  const me = pages.find((p) => p.id === id);
  const sport = sportOfPage(me);
  const words = shortDayNoYear(day);
  if (me && madeFrom(me) !== null) {
    const path: Crumb[] = [{ words, page: dayPageOf(pages, id) }, { words: sport ? SPORT_NAMES[sport] : "Extras", page: id, here: true }];
    return { day, path, pages: [], games: sport ? games.filter((g) => g.sport === sport) : [] };
  }
  const boards = SPORTS.flatMap((s) => {
    const page = sportPageOf(pages, day, s);
    return page ? [{ sport: s, page }] : [];
  });
  const extras = pages.find((p) => p.day === day && isExtras(p));
  return {
    day,
    path: [{ words, page: id, here: true }],
    pages: [...boards.map((b) => ({ words: SPORT_NAMES[b.sport], page: b.page })), ...(extras ? [{ words: "Extras", page: extras.id }] : [])],
    games: games.filter((g) => !boards.some((b) => b.sport === g.sport)),
  };
}

/** localStorage: the sport boards the whiteboard has, by day ({"2026-12-29":["nba"]}), as the whiteboard last wrote them. */
export const SPORT_BOARDS = "gauntlet:sport-boards";

export function sportBoardsText(pages: readonly PageOfDay[]): string {
  const out: Record<string, Sport[]> = {};
  for (const p of pages) {
    const s = sportOfPage(p);
    if (s && !out[p.day]?.includes(s)) (out[p.day] ??= []).push(s);
  }
  return JSON.stringify(Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1))));
}

/** Whether the whiteboard has this sport's board of the day. */
export function hasSportBoard(text: string | null, day: string, sport: Sport): boolean {
  try {
    const of = (JSON.parse(text ?? "{}") as Record<string, unknown> | null)?.[day];
    return Array.isArray(of) && of.filter(isSport).includes(sport);
  } catch {
    return false;
  }
}

/** The address word that asks for a day's sport board: `/?date=2026-12-29&sport=nba`. */
export const SPORT_PARAM = "sport";
/** From a game's board: the whiteboard on the day's board, or on a sport's board of it. */
export const dayAddress = (day: string, sport?: Sport) => `/?${new URLSearchParams({ date: day, ...(sport && { [SPORT_PARAM]: sport }) })}`;
