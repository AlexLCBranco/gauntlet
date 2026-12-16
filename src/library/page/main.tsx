import { lazy, StrictMode, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";

import { reconnectFolder } from "../../backup/folder";
import { dayAddress, dayOrder, fromAddress } from "../flip";
import { readShelf, type Shelf } from "../shelf";
import { GameBoardList } from "../../games/GameBoardList";
import "./library.css";

// GT-46: the "Saved boards" page, its own address (/library/): it opens on
// the newest saved board, filling the screen, and ← → flips day by day
// (SavedBoard.tsx). GT-49: "/library/?date=2026-11-14" opens that day (the
// closest one, with a note, when it has no board); the address follows the
// flips, so Back and bookmarks work. "?open=<file>" (older links) still
// opens that board. tldraw and the widgets load once there is a board.
const SavedBoards = lazy(() => import("./SavedBoard"));

function LibraryPage() {
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const load = useCallback(() => void readShelf().then(setShelf), []);
  useEffect(load, [load]);
  const boards = useMemo(() => (shelf?.state === "ready" ? dayOrder(shelf.boards) : []), [shelf]);
  const [address, setAddress] = useState(() => location.search);
  useEffect(() => {
    const back = () => setAddress(location.search);
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  const asked = useMemo(() => (boards.length ? fromAddress(boards, address) : null), [boards, address]);
  const shownFile = asked ? boards[asked.index]!.file : null;
  // No day in the address yet (just opened, or an older "?open=" link): it gets the shown board's day, in place.
  useEffect(() => {
    if (!asked || new URLSearchParams(address).has("date")) return;
    const to = dayAddress(boards, asked.index);
    history.replaceState(null, "", to);
    setAddress(to);
  }, [asked, address, boards]);
  /** A flip, a click in the strip or the calendar: a new place in the browser's history. */
  const go = useCallback(
    (f: string) => {
      const i = boards.findIndex((b) => b.file === f);
      if (i < 0) return;
      const to = dayAddress(boards, i);
      if (to === location.search) return;
      history.pushState(null, "", to);
      setAddress(to);
    },
    [boards],
  );

  if (shelf?.state === "ready" && shownFile) {
    return (
      <Suspense fallback={<p className="lib-wait lib">Opening the board…</p>}>
        <SavedBoards boards={boards} file={shownFile} go={go} reload={load} unreadable={shelf.unreadable} note={asked?.note ?? null} />
      </Suspense>
    );
  }
  return (
    <main className="lib" data-testid="saved-boards">
      <header className="lib-head">
        <h1>Saved boards</h1>
        <a className="lib-back" href="/">
          ← Back to the whiteboard
        </a>
      </header>
      {!shelf && <p className="lib-wait">Reading your save folder…</p>}
      {shelf?.state === "no-folder" && (
        <p className="lib-note" data-testid="saved-boards-no-folder">
          No save folder yet. On the whiteboard, click the save status (bottom right) and pick a folder. Your pages are saved there, and they show up here.
        </p>
      )}
      {shelf?.state === "needs-permission" && (
        <div className="lib-note" data-testid="saved-boards-permission">
          <p>The browser needs your OK to read your save folder.</p>
          <button type="button" onClick={() => void reconnectFolder().then(load)}>
            Let this page read the folder
          </button>
        </div>
      )}
      {shelf?.state === "ready" && (
        <p className="lib-note" data-testid="saved-boards-empty">
          Nothing saved yet. A page is saved about 20 seconds after you change it.
          {shelf.unreadable > 0 && ` ${shelf.unreadable} saved ${shelf.unreadable === 1 ? "file can't" : "files can't"} be read (damaged, or made by a newer gauntlet).`}
        </p>
      )}
      {/* GT-61: game boards live in this browser, not in the save folder: listed even with no folder */}
      {shelf && (
        <section className="lib-games-section" aria-labelledby="lib-games-title">
          <h2 id="lib-games-title">Game boards</h2>
          <GameBoardList />
        </section>
      )}
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LibraryPage />
  </StrictMode>,
);
