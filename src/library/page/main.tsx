import { lazy, StrictMode, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";

import { reconnectFolder } from "../../backup/folder";
import { dayOrder } from "../flip";
import { readShelf, type Shelf } from "../shelf";
import { openFile } from "./nav";
import "./library.css";

// GT-46: the "Saved boards" page, its own address (/library/): it opens on
// the newest saved board, filling the screen, and ← → flips day by day
// (SavedBoard.tsx). "/library/?open=<file>" opens that one. tldraw and the
// widgets load once there is a board to show.
const SavedBoards = lazy(() => import("./SavedBoard"));

function LibraryPage() {
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const load = useCallback(() => void readShelf().then(setShelf), []);
  useEffect(load, [load]);
  const boards = useMemo(() => (shelf?.state === "ready" ? dayOrder(shelf.boards) : []), [shelf]);
  const [file, setFile] = useState<string | null>(openFile);
  const shownFile = file && boards.some((b) => b.file === file) ? file : (boards.at(-1)?.file ?? null);

  if (shelf?.state === "ready" && shownFile) {
    return (
      <Suspense fallback={<p className="lib-wait lib">Opening the board…</p>}>
        <SavedBoards boards={boards} file={shownFile} go={setFile} reload={load} unreadable={shelf.unreadable} />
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
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LibraryPage />
  </StrictMode>,
);
