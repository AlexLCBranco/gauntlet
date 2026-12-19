import { useEffect, useState } from "react";

import { openInNewTab } from "../../links/newTab";
import { askWhiteboard, inWhiteboard, readSendNote, readSends, readWhiteboardPages, SEND_NOTE, SENDS_KEY, WHITEBOARD_PAGES, WHITEBOARD_TAB, type SendNote } from "../sends";

/**
 * GT-50: "Send to whiteboard". The board goes to the whiteboard (its tab, or
 * the next time it opens: ../sends.ts) and this tab stays on Saved boards.
 * Then: "It's in the whiteboard now", with Undo and "Go to whiteboard".
 * A board the whiteboard already has says "In the whiteboard".
 */
export function SendToWhiteboard({ file, pageId, before }: { file: string; pageId: string; before: () => Promise<void> }) {
  const [pages, setPages] = useState(readWhiteboardPages);
  const [sends, setSends] = useState(readSends);
  const [note, setNote] = useState<SendNote | null>(null);
  /** The board sent from here, for its Undo (only while it is the one shown). */
  const [sent, setSent] = useState<{ file: string; at: number } | null>(null);
  const [undone, setUndone] = useState<string | null>(null);

  useEffect(() => {
    const on = (e: StorageEvent) => {
      if (e.key === WHITEBOARD_PAGES) setPages(readWhiteboardPages());
      else if (e.key === SENDS_KEY) setSends(readSends());
      else if (e.key === SEND_NOTE) setNote(readSendNote());
    };
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, []);
  useEffect(() => {
    setSent(null);
    setUndone(null);
  }, [file]);

  const ask = async (want: "in" | "out") => {
    await before();
    await askWhiteboard({ file, pageId, want });
    setSends(readSends());
  };
  const send = async () => {
    const at = Date.now();
    setUndone(null);
    await ask("in");
    setSent({ file, at });
  };
  const undo = async () => {
    await ask("out");
    setSent(null);
    setUndone(file);
  };
  const goToWhiteboard = () => {
    // The whiteboard tab names its window (sendsLive.ts): found, it is brought up; else a new tab opens it.
    const w = window.open("", WHITEBOARD_TAB);
    // refused by the browser (newTab.ts): a link opens it, as one more tab
    if (!w) return openInNewTab("/");
    try {
      if (w.location.href === "about:blank") w.location.href = "/";
    } catch {
      w.location.href = "/";
    }
    w.focus();
  };

  const there = inWhiteboard(pageId, pages, sends);
  const mine = sent?.file === file;
  // How the whiteboard took in a request for this board, once it did.
  const failed = note && note.file === file && note.state === "failed" && note.at >= (mine ? sent.at : 0) ? note.text : null;

  return (
    <>
      {mine && there && (
        <span className="lib-sent" data-testid="saved-board-sent" role="status">
          It&apos;s in the whiteboard now.{" "}
          <button type="button" className="lib-bar-add" data-testid="saved-board-send-undo" onClick={() => void undo()} title="Take it out of the whiteboard again. The saved board here stays as it is.">
            Undo
          </button>{" "}
          <button type="button" className="lib-bar-add" data-testid="saved-board-go-whiteboard" onClick={goToWhiteboard} title="Show the whiteboard.">
            Go to whiteboard
          </button>
        </span>
      )}
      {!mine && there && (
        <span className="lib-bar-save" data-testid="saved-board-in-whiteboard" title="This board is a page of the whiteboard too. Change it there.">
          In the whiteboard
        </span>
      )}
      {!there && (
        <button type="button" className="lib-bar-add" data-testid="saved-board-send" onClick={() => void send()} title="Add this board to the whiteboard as its last page, to change it for real. You stay here.">
          Send to whiteboard
        </button>
      )}
      {!there && undone === file && !failed && (
        <span className="lib-bar-save" data-testid="saved-board-send-undone" role="status">
          Taken out of the whiteboard.
        </span>
      )}
      {failed && (
        <span className="lib-bar-save lib-sent-failed" data-testid="saved-board-send-failed" role="alert">
          {failed}
        </span>
      )}
    </>
  );
}
