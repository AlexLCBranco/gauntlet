import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { listLadders } from "../bets/ladderData";
import { gameAddress, gameBoardIds, gameBoardList, gameDocKey, gameLabel, gameListLine, pagesWords, readGameBoards, shortDay, subscribeGameBoards, type ListedGame } from "./gameBoards";
import { deleteGameBoard, deleteLadderBoard, pageCounts, type DeleteOutcome } from "./gameStore";
import { ladderAddress, ladderBoardList, ladderBoardsText, ladderDocKey, listedOn, readLadderBoards, subscribeLadderBoards, type ListedLadder } from "./ladderBoards";
import "./games.css";

// GT-61: every game board in one list, newest day first ("14 Dec · Knicks @ Rockets · 3 pages"). A click opens the
// board; "Delete" asks first, naming the game and its pages. Shown from the whiteboard's main menu ("Game boards") and
// on the Saved boards page. GT-137: the boards of ladders still played stand over them; a finished ladder's is only on
// the Saved boards page (`saved`), and under the day of its last bet there (DayGames, page/PickBoard.tsx).

/** The list of game boards, kept up to date (this tab and others). */
export function useGameBoards(): ListedGame[] {
  // The set of ids changes object only when the list changes: read the list again then.
  const ids = useSyncExternalStore(subscribeGameBoards, gameBoardIds);
  const [list, setList] = useState(() => gameBoardList());
  useEffect(() => setList(gameBoardList(readGameBoards())), [ids]);
  return list;
}

let asked = false;
/** GT-137: the ladder boards, kept up to date. With one still played, bettracker is asked for its ladders once in this
    page's life: a ladder may have ended since its board was last open. */
export function useLadderBoards(): ReturnType<typeof ladderBoardList> {
  const text = useSyncExternalStore(subscribeLadderBoards, ladderBoardsText);
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(() => ladderBoardList(readLadderBoards()), [text]);
  const ask = list.open.length > 0;
  useEffect(() => {
    if (!ask || asked) return;
    asked = true;
    void listLadders();
  }, [ask]);
  return list;
}

/** One line of the list. */
interface Row {
  readonly kind: "game" | "ladder";
  readonly id: string;
  readonly key: string;
  /** What it is called in a sentence. */
  readonly name: string;
  readonly href: string;
  readonly line: (pages: number | null) => string;
  readonly remove: () => Promise<DeleteOutcome>;
}
const gameRow = (g: ListedGame): Row => ({ kind: "game", id: g.id, key: gameDocKey(g.id), name: gameLabel(g), href: gameAddress(g.id), line: (pages) => gameListLine(g, pages), remove: () => deleteGameBoard(g.id) });
const ladderRow = (l: ListedLadder): Row => ({
  kind: "ladder",
  id: l.id,
  key: ladderDocKey(l.id),
  name: l.name,
  href: ladderAddress(l.id),
  line: (pages) => [l.over ? shortDay(listedOn(l)) : "", l.name, l.over, l.picks, pagesWords(pages)].filter(Boolean).join(" · "),
  remove: () => deleteLadderBoard(l.id),
});

/** Each listed board's page count, read once the list is there (null: still reading). */
function usePageCounts(rows: readonly Row[]): Map<string, number> | null {
  const [counts, setCounts] = useState<Map<string, number> | null>(null);
  const key = rows.map((r) => r.key).join(",");
  useEffect(() => {
    let live = true;
    void pageCounts(key ? key.split(",") : []).then((c) => live && setCounts(c));
    return () => {
      live = false;
    };
  }, [key]);
  return counts;
}

export function GameBoardList({ empty = true, saved }: { empty?: boolean; saved?: boolean }) {
  const games = useGameBoards();
  const ladders = useLadderBoards();
  const parts = [
    { title: "Ladders being played", rows: ladders.open.map(ladderRow) },
    { title: "Finished ladders", rows: saved ? ladders.over.map(ladderRow) : [] },
    { title: "Games", rows: games.map(gameRow) },
  ].filter((p) => p.rows.length);
  const counts = usePageCounts(parts.flatMap((p) => p.rows));
  const [asking, setAsking] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const remove = async (r: Row) => {
    setBusy(true);
    const outcome = await r.remove();
    setBusy(false);
    setAsking(null);
    setNote(outcome === "deleted" ? `The board of ${r.name} is deleted.` : `The board of ${r.name} is open in another tab. Close that tab, then delete it again.`);
  };

  if (!parts.length && !note && !empty) return null;
  return (
    <div className="gs-list" data-testid="game-boards">
      {note && (
        <p className="gs-list-note" role="status" data-testid="game-boards-note">
          {note}
        </p>
      )}
      {!games.length && empty && (
        <p className="gs-list-empty" data-testid="game-boards-empty">
          No game boards yet. On a Slate, point at an NBA game and click “Board” to make one.
        </p>
      )}
      {parts.map(({ title, rows }) => (
        <section key={title}>
          {/* only games: nothing to tell apart */}
          {(ladders.open.length > 0 || (saved && ladders.over.length > 0)) && <h3 className="gs-list-title">{title}</h3>}
          <ul>
            {rows.map((r) => {
              const pages = counts?.get(r.key) ?? null;
              const id = `${r.kind}-board`;
              return (
                <li key={r.key} className="gs-list-row" data-testid={`${id}-row`} {...{ [`data-${r.kind}`]: r.id }}>
                  {asking === r.key ? (
                    <div className="gs-list-ask" role="alertdialog" aria-label={`Delete this ${r.kind} board?`} data-testid={`${id}-ask`}>
                      <p>
                        Delete the board of <b>{r.name}</b>?
                        <br />
                        {pages ? `Its ${pagesWords(pages)} will be gone for good.` : "It will be gone for good."}
                        {r.kind === "ladder" && " The ladder stays in bettracker."}
                      </p>
                      <button type="button" className="gs-list-yes" data-testid={`${id}-delete-yes`} disabled={busy} onClick={() => void remove(r)}>
                        Yes, delete it
                      </button>
                      <button type="button" data-testid={`${id}-delete-no`} disabled={busy} onClick={() => setAsking(null)}>
                        No, keep it
                      </button>
                    </div>
                  ) : (
                    <>
                      <a href={r.href} className="gs-list-open" data-testid={`${id}-open`} title={`Open this ${r.kind}'s board`}>
                        {r.line(pages)}
                      </a>
                      <button
                        type="button"
                        className="gs-list-delete"
                        data-testid={`${id}-delete`}
                        title={`Delete this ${r.kind}'s board`}
                        onClick={() => {
                          setNote(null);
                          setAsking(r.key);
                        }}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {!saved && ladders.over.length > 0 && (
        <p className="gs-list-empty" data-testid="ladder-boards-over">
          Boards of finished ladders are in Saved boards.
        </p>
      )}
    </div>
  );
}

/** GT-137: a finished ladder's board, under the day of its last bet. */
export const LadderLink = ({ ladder: l }: { ladder: ListedLadder }) => (
  <a href={ladderAddress(l.id)} data-testid="day-ladder-board" data-ladder={l.id} title={`Open the board of ${l.name}${l.picks ? ` (${l.picks})` : ""}`} onClick={(e) => e.stopPropagation()}>
    {`${l.name} · ${l.over}`}
  </a>
);

/** A day's game boards, as links: under that day's board in Saved boards. Nothing when the day has none. */
export function DayGames({ day, compact }: { day: string; compact?: boolean }) {
  const list = useGameBoards().filter((g) => g.day === day);
  const ladders = useLadderBoards().over.filter((l) => listedOn(l) === day);
  if (!list.length && !ladders.length) return null;
  return (
    <span className={compact ? "gs-day-games compact" : "gs-day-games"} data-testid="day-game-boards" data-day={day}>
      {!compact && <span className="gs-day-games-label">{ladders.length ? "Boards this day:" : "Game boards this day:"}</span>}
      {list.map((g) => (
        <a key={g.id} href={gameAddress(g.id)} data-testid="day-game-board" data-game={g.id} title={`Open the board of ${gameLabel(g)}`} onClick={(e) => e.stopPropagation()}>
          {`${g.away || "TBD"} @ ${g.home || "TBD"}`}
        </a>
      ))}
      {ladders.map((l) => (
        <LadderLink key={l.id} ladder={l} />
      ))}
    </span>
  );
}
