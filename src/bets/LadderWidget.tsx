import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useEditor } from "tldraw";

import { frozenMark } from "../archive/format";
import { getBundle } from "../archive/store";
import { useLinkPress } from "../slate/linkPress";
import { openLadderBoard } from "../games/ladderBoards";
import { OWN_LADDER } from "../games/ownBoard";
import { useInExport } from "../whiteboard/exportStyles";
import { useRightClick } from "../widgets/rightClick";
import { watchBets } from "./betsData";
import { DrawBoundary } from "./DrawBoundary";
import { fitWidget } from "./fitWidget";
import { ladderChat, usableLadder, type LadderAnswer } from "./ladder";
import { rungsOnly } from "./ladderRungs";
import { askForLadder, drawsLadders, refreshLadder, useLadder, type LadderKit } from "./ladderData";
import type { LadderShape } from "./LadderShape";
import { BETS_LOGIN_URL } from "./urls";
import { useKitThat } from "./useKitThat";
import "./bets.css";

// The Ladder widget's content (GT-79): loaded (lazily, by LadderShape.tsx) with the first one a page shows. The ladder
// is drawn by the kit's `LadderCard` (bettracker BT-147), with the refresh mark in its header (GT-136: no title line). A ladder that is
// over is drawn as it ended. Read only. Never an empty box, as the Bets widget (BetsWidget.tsx).

/** What the widget shows (its `data-state`). */
type LadderView = "loading" | "ready" | "old" | "login" | "gone" | "failed";

export default function LadderWidget({ shape }: { shape: LadderShape }) {
  const { kit, failed, again } = useKitThat(drawsLadders);
  const f = frozenMark(shape.meta);
  const frozen = f?.kind === "ladder" && typeof f.bundle === "string" ? f.bundle : undefined;
  const shared = { shape, kit, kitFailed: failed, retryKit: failed ? again : undefined };
  return frozen ? <FrozenLadder key={`${kit?.kitKey} ${frozen}`} {...shared} bundle={frozen} /> : <LiveLadder key={kit?.kitKey} {...shared} />;
}

type Shared = { shape: LadderShape; kit: LadderKit | null; kitFailed: boolean; retryKit?: () => void };

function LiveLadder({ shape, kit, kitFailed, retryKit }: Shared) {
  const id = shape.props.ladder;
  const d = useLadder(id);
  useEffect(() => {
    if (kit) askForLadder(kit, id);
  }, [kit, id]);
  useEffect(() => watchBets(), []);
  let view: LadderView;
  if (d.status === "login") view = "login";
  else if (d.status === "gone") view = "gone";
  else if (!kit) view = kitFailed ? "failed" : "loading";
  else if (d.answer) view = d.status === "failed" ? "old" : "ready";
  else view = d.status === "failed" ? "failed" : "loading";
  const refresh = kit ? () => refreshLadder(kit, id) : undefined;
  return <Ladder shape={shape} kit={kit} view={view} answer={view === "ready" || view === "old" ? d.answer : null} retry={retryKit ?? refresh} refresh={refresh} waiting={!!d.waiting} />;
}

/** A frozen copy (an opened board file): the ladder kept in the file, never asked from bettracker again. */
function FrozenLadder({ shape, kit, kitFailed, bundle, retryKit }: Shared & { bundle: string }) {
  const [kept, setKept] = useState<{ answer: unknown } | "missing" | null>(null);
  useEffect(() => {
    let on = true;
    getBundle<unknown>(bundle).then(
      (b) => on && setKept(b === undefined ? "missing" : { answer: b }),
      () => on && setKept("missing"),
    );
    return () => {
      on = false;
    };
  }, [bundle]);
  const answer = useMemo(() => (kit && kept && kept !== "missing" ? usableLadder(kept.answer, shape.props.ladder, kit.LADDER_API) : null), [kit, kept, shape.props.ladder]);
  const view: LadderView = !kept ? "loading" : !kit ? (kitFailed ? "failed" : "loading") : answer ? "ready" : "failed";
  return <Ladder shape={shape} kit={kit} view={view} answer={answer} retry={retryKit} missing={!!kit && !!kept && !answer} />;
}

function Ladder({
  shape,
  kit,
  view,
  answer,
  retry,
  refresh,
  waiting,
  missing,
}: {
  shape: LadderShape;
  kit: LadderKit | null;
  view: LadderView;
  answer: LadderAnswer | null;
  retry?: () => void;
  /** The refresh mark's click (a live widget only). */
  refresh?: () => void;
  /** Asked again too soon: bettracker is asked in a few seconds. */
  waiting?: boolean;
  missing?: boolean;
}) {
  const editor = useEditor();
  const content = useRef<HTMLDivElement>(null);
  const inExport = useInExport();
  const { ladder, name, scale } = shape.props;
  const links = useLinkPress("a[href]");
  const drawn = view !== "loading";
  // GT-137: the ladder's own board; there is nothing to open on that board itself (GT-73's rule)
  const hasBoard = ladder !== "" && ladder !== OWN_LADDER && view !== "gone";
  // GT-142: beside "Board", so not on that board either: its bar has it
  const chat = hasBoard && answer ? ladderChat(answer) : "";
  const openBoard = () => {
    editor.selectNone();
    openLadderBoard(ladder, { name: answer?.ladder.title || name });
  };
  useRightClick(shape.id, !inExport, { widget: () => (hasBoard ? [{ id: "ladder-board", label: "Board", tip: "Open this ladder's board", run: openBoard }] : []) });

  // Keep the box the size of what is drawn: the first time (scale 0) it is fitted to the window.
  useLayoutEffect(() => {
    const el = content.current;
    if (!drawn || !el || inExport) return;
    const measure = () => fitWidget(editor, shape.id, el);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, drawn, inExport]);

  // GT-138: on page 1 of its own board, what is planned and skipped stands beside it
  const short = shape.meta.rungsOnly === true;
  // The same answer (its stamp unchanged) and kit: the ladder is not drawn again.
  const card = useMemo(() => {
    if (!kit || !answer) return null;
    const { LadderCard } = kit;
    return <LadderCard ladder={short ? rungsOnly(answer) : answer} />;
  }, [kit, answer, short]);
  const own = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    editor.markEventAsHandled(e as never);
  };
  return (
    <div
      ref={content}
      className="gb-bets gb-ladder"
      data-testid="ladder-widget"
      data-ladder={ladder}
      data-state={view}
      data-kit-version={kit?.kitVersion}
      data-stamp={answer?.stamp}
      data-waiting={waiting || undefined}
      style={{ transform: `scale(${scale || 1})`, visibility: scale ? "visible" : "hidden" }}
      {...links}
    >
      {view === "old" && (
        <span className="gb-old" data-testid="ladder-old" title="bettracker did not answer. This is the ladder as it last gave it. It may have changed since.">
          Old: bettracker did not answer
        </span>
      )}
      {card && (
        <div className="gb-ladder-card" data-board={hasBoard || undefined} data-chat={!!chat || undefined}>
          <DrawBoundary key={`${kit?.kitKey} ${answer?.stamp}`} what="This ladder" log={`The ladder widget could not draw the ladder ${ladder}`} retry={retry} waiting={waiting} own={own}>
            {card}
          </DrawBoundary>
          {hasBoard && !inExport && (
            <div className="gb-ladder-links">
              <button type="button" className="gb-ladder-board" data-testid="ladder-board-button" title="Open this ladder's board" onPointerDown={own} onPointerUp={own} onClick={openBoard}>
                Board
              </button>
              {chat && (
                <a className="gb-ladder-chat" href={chat} target="_blank" rel="noopener" title="This ladder's messages in SelfChat" data-testid="ladder-chat">
                  Chat
                </a>
              )}
            </div>
          )}
          {refresh && !inExport && (
            <button
              type="button"
              className="gb-refresh"
              data-testid="ladder-refresh"
              data-waiting={waiting || undefined}
              title={waiting ? "bettracker was asked a moment ago. It is asked again in a few seconds, by itself." : "Get the ladder from bettracker again"}
              aria-label="Get the ladder from bettracker again"
              onPointerDown={own}
              onPointerUp={own}
              onClick={refresh}
            >
              ⟳
            </button>
          )}
        </div>
      )}
      {!card && (
        <div className="gb-msg" data-testid="ladder-message">
          {view === "loading" && "Getting the ladder…"}
          {view === "gone" && (
            <>
              This ladder was deleted in bettracker.
              {name && <span>It was called “{name}”. You can delete this box.</span>}
            </>
          )}
          {view === "login" && (
            <>
              <a className="gb-link" href={BETS_LOGIN_URL} target="_blank" rel="noopener" draggable={false} data-testid="ladder-login">
                Log in to bettracker
              </a>
              <span>It opens in a new tab. Your ladder shows here after you log in.</span>
            </>
          )}
          {view === "failed" && (
            <>
              {missing ? "The ladder kept in this board file is not in this browser" : "bettracker did not answer"}
              {retry && (
                <button type="button" className="gb-retry" data-testid="ladder-retry" disabled={waiting} onPointerDown={own} onPointerUp={own} onClick={retry}>
                  {waiting ? "Trying again in a few seconds…" : "Try again"}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
