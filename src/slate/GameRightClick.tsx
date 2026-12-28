import type { Editor, TLShapeId } from "tldraw";

import { betUrl, wordsOf } from "../bets/gameBets";
import { BETS_PLANNED_URL, PLANNED_TIP } from "../bets/urls";
import { openGameBoard, type GameInfo } from "../games/BoardButtons";
import { CURRENT_GAME, gameBoardIds } from "../games/gameBoards";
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

/**
 * GT-85: the right-click menus of a Slate (NBA, Football, both): an NBA game's (what its card already opens: both teams'
 * schedules, calendarkit's own list of links for a game, its board, the owner's bets on it) and the Slate's own.
 * A football card has no menu of its own: the click is on the Slate. A component, so that new bets draw no card again.
 */
export function GameRightClick({ editor, id, on, kit, data, info, date, frozen, widget }: { editor: Editor; id: TLShapeId; on: boolean; kit: Kit | null; data: CalendarData | undefined; info: GameInfo; date: string; frozen?: boolean; widget: () => readonly MenuItem[] }) {
  const bets = useGameBets(date, !!frozen || !kit);
  useRightClick(id, on, {
    thing: (el) => {
      const gameId = gameAt(el);
      const g = gameId ? data?.games.find((x) => x.gameId === gameId) : undefined;
      const names = g && info(g.gameId);
      if (!kit || !g || !names) return null;
      const items: MenuItem[] = [{ id: "matchup", label: MATCHUP_TIP, href: matchupUrl(g.gameId) }];
      kit.gameLinks?.(g, Date.now()).forEach((l, i) => items.push({ id: `link-${i}`, label: l.label, href: l.url }));
      // GT-73: not on that game's own board
      if (g.gameId !== CURRENT_GAME) items.push({ id: "board", label: "Board", tip: gameBoardIds().has(g.gameId) ? "Open this game's board" : "Make a board for this game", apart: true, run: () => openGameBoard(editor, g.gameId, info) });
      const mine = betsOfGame(bets, g);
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
