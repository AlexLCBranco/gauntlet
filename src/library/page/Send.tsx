import { useEffect, useState } from "react";

import { openInNewTab } from "../../links/newTab";
import type { GroupBoard } from "../sendGroup";
import { askWhiteboard, inWhiteboard, readSendNote, readSends, readWhiteboardPages, SEND_NOTE, SENDS_KEY, WHITEBOARD_PAGES, WHITEBOARD_TAB, type SendNote } from "../sends";

/**
 * GT-50: "Send to whiteboard". The board goes to the whiteboard (its tab, or
 * the next time it opens: ../sends.ts) and this tab stays on Saved boards.
 * Then: "It's in the whiteboard now", with Undo and "Go to whiteboard".
 * A board the whiteboard already has says "In the whiteboard".
 * GT-163: a day's board, its sport boards and its Extras go (and are undone) together: `group`, this board in it.
 */
export function SendToWhiteboard({ file, pageId, group, before }: { file: string; pageId: string; group: readonly GroupBoard[]; before: () => Promise<void> }) {
  const [pages, setPages] = useState(readWhiteboardPages);
  const [sends, setSends] = useState(readSends);
  const [note, setNote] = useState<SendNote | null>(null);
  /** The board sent from here, for its Undo (only while it is the one shown). */
  const [sent, setSent] = useState<{ file: string; at: number; all: readonly GroupBoard[] } | null>(null);
  const [undone, setUndone] = useState<string | null>(null);

  useEffect(() => {
    const on = (e: StorageEvent) => {
      if (e.key === WHITEBOARD_PAGES) setPages(readWhiteboardPages());
      else if (e.key === SENDS_KEY) setSends(readSends());
      else if (e.key === SEND_NOTE) {
        // one of a group that failed is not hidden by the next one that went well
        const next = readSendNote();
        setNote((was) => (was?.state === "failed" && next?.state === "done" && next.at - was.at < 10_000 ? was : next));
      }
    };
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, []);
  useEffect(() => {
    setSent(null);
    setUndone(null);
  }, [file]);

  const ask = async (want: "in" | "out", all: readonly GroupBoard[]) => {
    await before();
    setNote(null);
    await askWhiteboard(all.map((b) => ({ ...b, want, ...(b.pageId === pageId ? {} : { along: true as const }) })));
    setSends(readSends());
  };
  const send = async () => {
    const at = Date.now();
    setUndone(null);
    const along = group.filter((b) => b.pageId === pageId || !inWhiteboard(b.pageId, pages, sends));
    const all = along.length ? along : [{ file, pageId }];
    await ask("in", all);
    setSent({ file, at, all });
  };
  const undo = async () => {
    await ask("out", sent!.all);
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
  const failed = note && group.some((b) => b.file === note.file) && note.state === "failed" && note.at >= (mine ? sent.at : 0) ? note.text : null;
  const others = mine ? sent.all.length - 1 : 0;

  return (
    <>
      {mine && there && (
        <span className="lib-sent" data-testid="saved-board-sent" role="status">
          {others ? `It is in the whiteboard now, with ${others} more ${others === 1 ? "board" : "boards"} of its day.` : "It's in the whiteboard now."}{" "}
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
