import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { Editor } from "tldraw";

import { loadFooty, useFootyData } from "../slate/sport/footyData";
import { getFootyKit, subscribeFootyKit, type FootyKit } from "../slate/sport/footyKit";
import { openGameBoard } from "./BoardButtons";
import { gameBoardIds, longDay, matchKey, readGameBoards, subscribeGameBoards } from "./gameBoards";
import { dayScores, matchDay, matchInfo, matchScore, scoreDates, type SnapMatch } from "./matchBoards";
import { startWords } from "./nightLine";

type Props = { game: string; day: string; hideScore: boolean; editor: Editor; close: () => void; placed: () => void };

/** GT-145: the football matches of this board's day, under the NBA's games in the same list (NightList.tsx): footykit's
    Slate of that day, and the ones that have a board. A click opens the match's board (made first when it has none). */
export default function NightMatches(p: Props) {
  const kit = useSyncExternalStore(subscribeFootyKit, getFootyKit);
  return kit && <List key={kit.kitKey} kit={kit} {...p} />;
}

const NONE: ReadonlyMap<string, SnapMatch> = new Map();

function List({ kit, game, day, hideScore, editor, close, placed }: Props & { kit: FootyKit }) {
  const d = useFootyData(kit);
  const data = d.status === "ready" ? d.data : undefined;
  const boards = useSyncExternalStore(subscribeGameBoards, gameBoardIds);
  const matches = useMemo(() => {
    if (!data) return null;
    const shown = new Set(kit.slateMatches(data, day).map((m) => m.id));
    return (data.snap.matches as readonly SnapMatch[]).filter((m) => shown.has(m.id) || (boards.has(matchKey(m.id)) && matchDay(m) === day)).sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
  }, [kit, data, day, boards]);
  // the scores as they are now: asked once, when the list opens, and only when a match has started
  const dates = matches ? scoreDates(matches.filter((m) => Date.parse(m.t) < Date.now() && m.st !== "post")).join(" ") : "";
  const [now, setNow] = useState(NONE);
  useEffect(() => {
    if (!dates) return;
    let on = true;
    void dayScores(dates.split(" ")).then((s) => on && setNow(s));
    return () => {
      on = false;
    };
  }, [dates]);
  // its size changes once the matches are there
  useEffect(placed, [placed, matches, now]);

  if (!data || !matches)
    return d.status === "failed" ? (
      <p data-testid="game-slate-matches-failed">
        The football matches did not load.{" "}
        <button type="button" className="gs-bar-again" onClick={() => loadFooty(kit)}>
          Try again
        </button>
      </p>
    ) : (
      <p>Loading the football matches…</p>
    );
  const listed = readGameBoards();
  return (
    <>
      <p className="gs-night-football">{matches.length ? `Football matches on ${longDay(day)}` : "No football matches this day."}</p>
      {matches.map((m) => {
        const id = matchKey(m.id);
        const here = id === game;
        const names = matchInfo(data.snap, m.id)!;
        const hidden = hideScore || !!listed[id]?.hideScore;
        const score = matchScore(now.get(m.id) ?? m, hidden);
        return (
          <button
            key={id}
            type="button"
            data-testid="game-slate-match"
            data-game={id}
            data-has-board={boards.has(id)}
            aria-current={here ? "page" : undefined}
            title={here ? "You are on this match's board" : boards.has(id) ? "Open this match's board" : "Make a board for this match"}
            onClick={() => (here ? close() : openGameBoard(editor, id, () => ({ ...names, ...(hidden ? { hideScore: true } : {}) })))}
          >
            <i>{boards.has(id) && <b className="gs-night-dot" data-testid="game-slate-dot" />}</i>
            <time>{startWords({ startTimeUtc: m.tbd ? null : m.t })}</time>
            <span>
              {names.home}
              {score && <b> {score.home}</b>} x {score && <b>{score.away} </b>}
              {names.away}
              {score && !score.over && <small> (playing now)</small>}
              {here && <small> (you are here)</small>}
            </span>
          </button>
        );
      })}
      {matches.some((m) => boards.has(matchKey(m.id))) && (
        <p className="gs-night-legend">
          <b className="gs-night-dot" /> has a board already
        </p>
      )}
    </>
  );
}
