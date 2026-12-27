import { lazy, Suspense, useSyncExternalStore } from "react";
import type { Editor } from "tldraw";

import { WidgetBoundary } from "../widgets/WidgetBoundary";
import { ladderBoardsText, readLadderBoards, subscribeLadderBoards } from "./ladderBoards";
import "./games.css";

/** What bettracker says of the ladder: loaded once the bar is there. */
const LadderBarInfo = lazy(() => import("./LadderBarInfo"));

/**
 * GT-137: the bar across the top of a ladder's board, the same on every page of it, as high as a game board's
 * (GameBar.tsx): the way back, the ladder's name, how it stands, its goal, what started it, and its links.
 */
export function LadderBar({ ladder, editor }: { ladder: string; editor: Editor | null }) {
  useSyncExternalStore(subscribeLadderBoards, ladderBoardsText);
  const board = readLadderBoards()[ladder];
  return (
    <header className="gs-game-bar gs-ladder-bar" data-testid="ladder-bar" data-ladder={ladder}>
      <div className="gs-bar-where">
        <a href="/" data-testid="ladder-bar-back">
          ‹ Back to whiteboard
        </a>
        <span className="gs-game-title" data-testid="ladder-bar-name" title={board?.picks || undefined}>
          {board?.name ?? "Ladder"}
        </span>
      </div>
      {editor && (
        <WidgetBoundary kind="ladder">
          <Suspense fallback={<p className="gs-bar-note">Getting the ladder…</p>}>
            <LadderBarInfo ladder={ladder} over={board?.over} editor={editor} />
          </Suspense>
        </WidgetBoundary>
      )}
    </header>
  );
}

/** "Gauntlet · To 20k · Ladder": the tab's title on a ladder's board. */
export function ladderTabTitle(ladder: string): string {
  const name = readLadderBoards()[ladder]?.name;
  return `Gauntlet · ${name && !/^ladder\b/i.test(name) ? `${name} · Ladder` : (name ?? "Ladder board")}`;
}
