import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { Editor } from "tldraw";

import { getKit, subscribeKit, type Kit } from "../slate/kit";
import { retrySlateData, storesOf, useNightOdds, useSlateData } from "../slate/SlateWidget";
import { openGameBoard } from "./BoardButtons";
import { boardInfoOf } from "./boardInfo";
import { gameBoardIds, longDay, readGameBoards, subscribeGameBoards } from "./gameBoards";
import { scoreOf, startWords } from "./nightLine";

type Props = { game: string; day: string; hideScore: boolean; editor: Editor; close: () => void; placed: () => void };

/** GT-108: every NBA game of this board's day, in start order; a click opens the game's board (made first when it has none). */
export default function NightList(p: Props) {
  const kit = useSyncExternalStore(subscribeKit, getKit);
  return kit && <List key={kit.kitKey} kit={kit} {...p} />;
}

function List({ kit, game, day, hideScore, editor, close, placed }: Props & { kit: Kit }) {
  const d = useSlateData(kit);
  const data = d.status === "ready" ? d.data : undefined;
  // the day the schedule has the game on now, as the bar's card (GameBarCard.tsx)
  const date = data?.games.find((g) => g.gameId === game)?.dateEt ?? day;
  const games = useMemo(() => (data ? kit.slateGames(data, date) : null), [kit, data, date]);
  const odds = useNightOdds(kit, storesOf(kit), games, date);
  const now = useMemo(() => (games ? kit.withFinals(games, odds) : null), [kit, games, odds]);
  const boards = useSyncExternalStore(subscribeGameBoards, gameBoardIds);
  // its size changes once the games are there
  useEffect(placed, [placed, now]);

  if (!now)
    return d.status === "failed" ? (
      <p data-testid="game-slate-failed">
        The NBA games did not load.{" "}
        <button type="button" className="gs-bar-again" onClick={() => retrySlateData(kit)}>
          Try again
        </button>
      </p>
    ) : (
      <p>Loading the games…</p>
    );
  const listed = readGameBoards();
  return (
    <>
      <p>NBA games on {longDay(date)}</p>
      {!now.length && <p>No NBA games this day.</p>}
      {now.map((g) => {
        const id = g.gameId;
        const here = id === game;
        const names = boardInfoOf(g);
        // a score hidden on this board gives none away here, nor one hidden on its own board
        const hidden = hideScore || !!listed[id]?.hideScore;
        const score = scoreOf(g, odds, hidden);
        return (
          <button
            key={id}
            type="button"
            data-testid="game-slate-line"
            data-game={id}
            data-has-board={boards.has(id)}
            aria-current={here ? "page" : undefined}
            title={here ? "You are on this game's board" : boards.has(id) ? "Open this game's board" : "Make a board for this game"}
            onClick={() => (here ? close() : openGameBoard(editor, id, () => ({ ...names, ...(hidden ? { hideScore: true } : {}) })))}
          >
            <i>{boards.has(id) && <b className="gs-night-dot" data-testid="game-slate-dot" />}</i>
            <time>{startWords(g)}</time>
            <span>
              {names.away}
              {score && <b> {score.away}</b>} @ {names.home}
              {score && <b> {score.home}</b>}
              {score && !score.over && <small> (playing now)</small>}
              {here && <small> (you are here)</small>}
            </span>
          </button>
        );
      })}
      {now.some((g) => boards.has(g.gameId)) && (
        <p className="gs-night-legend">
          <b className="gs-night-dot" /> has a board already
        </p>
      )}
    </>
  );
}
