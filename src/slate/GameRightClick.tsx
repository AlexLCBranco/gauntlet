import type { Editor, TLShapeId } from "tldraw";

import { betUrl, pairsAsOne, wordsOf } from "../bets/gameBets";
import { BETS_PLANNED_URL, PLANNED_TIP } from "../bets/urls";
import { openGameBoard, type GameInfo } from "../games/BoardButtons";
import { CURRENT_GAME, gameBoardIds, matchIdOf, matchKey, teamsText } from "../games/gameBoards";
import { matchLinks, type Snap } from "../games/matchBoards";
import { useRightClick, type MenuItem } from "../widgets/rightClick";
import type { CalendarData } from "./calendarkit";
import { betsOfGame, plannedOfGame, startIn, useGameBets } from "./CardBets";
import type { Kit } from "./kit";
import { MATCHUP_TIP, matchupUrl } from "./matchupAt";

/** Where an NBA game is drawn: its card, its "Board" button, its "Show score" button, its cell on a Combined Slate. */
const GAME = '.ck-slate-card[data-game-id], [data-board-game], [data-testid="show-score"], .gs-sport-cell[data-sport="nba"]';
const gameAt = (el: Element) => {
  const at = el.closest<HTMLElement>(GAME)?.dataset;
  return at?.gameId ?? at?.boardGame ?? at?.id ?? /^nba:(.+)$/.exec(at?.game ?? "")?.[1];
};

/** GT-145: the same for a football match. */
const MATCH = '.fk-card[data-game-id], [data-board-game^="m-"], [data-testid="show-score"][data-game^="football:"], .gs-sport-cell[data-sport="football"]';
const matchAt = (el: Element) => {
  const at = el.closest<HTMLElement>(MATCH)?.dataset;
  return at && (at.gameId ?? matchIdOf(at.boardGame) ?? at.id ?? /^football:(.+)$/.exec(at.game ?? "")?.[1]);
};

/**
 * GT-85: the right-click menus of a Slate (NBA, Football, both): an NBA game's (what its card already opens: both teams'
 * schedules, calendarkit's own list of links for a game, its board, the owner's bets on it) and the Slate's own.
 * GT-145: a football match's has its board and its links. A component, so that new bets draw no card again.
 */
export function GameRightClick({ editor, id, on, kit, data, football, info, date, frozen, write, widget }: { editor: Editor; id: TLShapeId; on: boolean; kit: Kit | null; data: CalendarData | undefined; /** footykit's data, on a Slate with football. */ football?: Snap; info: GameInfo; date: string; frozen?: boolean; /** GT-165: opens a football match's note to write in, where its card has no note box. */ write?: (matchId: string) => void; widget: () => readonly MenuItem[] }) {
  const bets = useGameBets(date, !!frozen || !kit);
  // GT-73: not on that game's own board
  const boardItem = (gameId: string): MenuItem[] => (gameId === CURRENT_GAME ? [] : [{ id: "board", label: "Board", tip: gameBoardIds().has(gameId) ? "Open this game's board" : "Make a board for this game", apart: true, run: () => openGameBoard(editor, gameId, info) }]);
  useRightClick(id, on, {
    thing: (el) => {
      const match = matchAt(el);
      if (match) {
        const names = info(matchKey(match));
        return football && names ? { title: teamsText(names), items: [...matchLinks(football, match).map(({ id: name, label, href }): MenuItem => ({ id: name, label, href })), ...boardItem(matchKey(match)), ...(write ? [{ id: "write-note", label: "Write a note", run: () => write(match) }] : [])] } : null;
      }
      const gameId = gameAt(el);
      const g = gameId ? data?.games.find((x) => x.gameId === gameId) : undefined;
      const names = g && info(g.gameId);
      if (!kit || !g || !names) return null;
      const items: MenuItem[] = [{ id: "matchup", label: MATCHUP_TIP, href: matchupUrl(g.gameId) }];
      kit.gameLinks?.(g, Date.now()).forEach((l, i) => items.push({ id: `link-${i}`, label: l.label, href: l.url }));
      items.push(...boardItem(g.gameId));
      const mine = pairsAsOne(betsOfGame(bets, g));
      mine.forEach((b, i) => {
        const words = wordsOf(b, startIn(data, date));
        const name = b.legs && b.ladder ? [{ text: `${b.ladder}:`, dim: false }] : [];
        const label = [...name, ...words, { text: [b.twice ? "×2" : "", b.odds, b.stake, b.result].filter((x, n) => !n || x).join(" · ").trim(), dim: false }];
        items.push({ id: `bet-${i}`, label: label.map((w) => w.text).join(" "), words: b.legs && label, tip: "Open this bet in bettracker", href: betUrl(date, b), apart: i ? undefined : "Your bets" });
      });
      plannedOfGame(bets, g).forEach((p, i) => items.push({ id: `planned-${i}`, label: ["Planned", p.text, p.odds, p.over && "Not placed"].filter(Boolean).join(" · "), tip: PLANNED_TIP, href: BETS_PLANNED_URL, apart: i || mine.length ? undefined : "Your bets" }));
      return { title: `${names.away} @ ${names.home}`, items };
    },
    widget,
  });
  return null;
}
