import { useEffect, useState, useSyncExternalStore } from "react";

import { gameAddress, gameBoardIds, gameBoardList, gameLabel, gameListLine, pagesWords, readGameBoards, subscribeGameBoards, type ListedGame } from "./gameBoards";
import { deleteGameBoard, gamePageCounts } from "./gameStore";
import "./games.css";

// GT-61: every game board in one list, newest day first ("14 Dec · Knicks @ Rockets · 3 pages"). A click opens the
// board; "Delete" asks first, naming the game and its pages. Shown from the whiteboard's main menu ("Game boards") and
// on the Saved boards page.

/** The list of game boards, kept up to date (this tab and others). */
export function useGameBoards(): ListedGame[] {
  // The set of ids changes object only when the list changes: read the list again then.
  const ids = useSyncExternalStore(subscribeGameBoards, gameBoardIds);
  const [list, setList] = useState(() => gameBoardList());
  useEffect(() => setList(gameBoardList(readGameBoards())), [ids]);
  return list;
}

/** Each listed board's page count, read once the list is there (null: still reading). */
function usePageCounts(list: readonly ListedGame[]): Map<string, number> | null {
  const [counts, setCounts] = useState<Map<string, number> | null>(null);
  const key = list.map((g) => g.id).join(",");
  useEffect(() => {
    let live = true;
    void gamePageCounts(key ? key.split(",") : []).then((c) => live && setCounts(c));
    return () => {
      live = false;
    };
  }, [key]);
  return counts;
}

export function GameBoardList({ empty = true }: { empty?: boolean }) {
  const list = useGameBoards();
  const counts = usePageCounts(list);
  const [asking, setAsking] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const remove = async (g: ListedGame) => {
    setBusy(true);
    const outcome = await deleteGameBoard(g.id);
    setBusy(false);
    setAsking(null);
    setNote(outcome === "deleted" ? `The board of ${gameLabel(g)} is deleted.` : `The board of ${gameLabel(g)} is open in another tab. Close that tab, then delete it again.`);
  };

  if (!list.length && !note && !empty) return null;
  return (
    <div className="gs-list" data-testid="game-boards">
      {note && (
        <p className="gs-list-note" role="status" data-testid="game-boards-note">
          {note}
        </p>
      )}
      {!list.length && empty && (
        <p className="gs-list-empty" data-testid="game-boards-empty">
          No game boards yet. On a Slate, point at an NBA game and click “Board” to make one.
        </p>
      )}
      <ul>
        {list.map((g) => {
          const pages = counts?.get(g.id) ?? null;
          return (
            <li key={g.id} className="gs-list-row" data-testid="game-board-row" data-game={g.id}>
              {asking === g.id ? (
                <div className="gs-list-ask" role="alertdialog" aria-label="Delete this game board?" data-testid="game-board-ask">
                  <p>
                    Delete the board of <b>{gameLabel(g)}</b>?
                    <br />
                    {pages ? `Its ${pagesWords(pages)} will be gone for good.` : "It will be gone for good."}
                  </p>
                  <button type="button" className="gs-list-yes" data-testid="game-board-delete-yes" disabled={busy} onClick={() => void remove(g)}>
                    Yes, delete it
                  </button>
                  <button type="button" data-testid="game-board-delete-no" disabled={busy} onClick={() => setAsking(null)}>
                    No, keep it
                  </button>
                </div>
              ) : (
                <>
                  <a href={gameAddress(g.id)} className="gs-list-open" data-testid="game-board-open" title="Open this game's board">
                    {gameListLine(g, pages)}
                  </a>
                  <button
                    type="button"
                    className="gs-list-delete"
                    data-testid="game-board-delete"
                    title="Delete this game's board"
                    onClick={() => {
                      setNote(null);
                      setAsking(g.id);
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
    </div>
  );
}

/** A day's game boards, as links: under that day's board in Saved boards. Nothing when the day has none. */
export function DayGames({ day, compact }: { day: string; compact?: boolean }) {
  const list = useGameBoards().filter((g) => g.day === day);
  if (!list.length) return null;
  return (
    <span className={compact ? "gs-day-games compact" : "gs-day-games"} data-testid="day-game-boards" data-day={day}>
      {!compact && <span className="gs-day-games-label">Game boards this day:</span>}
      {list.map((g) => (
        <a key={g.id} href={gameAddress(g.id)} data-testid="day-game-board" data-game={g.id} title={`Open the board of ${gameLabel(g)}`} onClick={(e) => e.stopPropagation()}>
          {`${g.away || "TBD"} @ ${g.home || "TBD"}`}
        </a>
      ))}
    </span>
  );
}
