import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useEditor } from "tldraw";

import { frozenMark } from "../archive/format";
import { getBundle } from "../archive/store";
import { useLinkPress } from "../slate/linkPress";
import { useInExport } from "../whiteboard/exportStyles";
import { getBetKit, loadBetKit, startBetKitAgain, subscribeBetKit } from "./betKit";
import { watchBets } from "./betsData";
import { DrawBoundary } from "./DrawBoundary";
import { fitWidget } from "./fitWidget";
import { usableLadder, type LadderAnswer } from "./ladder";
import { askForLadder, drawsLadders, refreshLadder, useLadder, type LadderKit } from "./ladderData";
import type { LadderShape } from "./LadderShape";
import { BETS_LOGIN_URL } from "./urls";
import "./bets.css";

// The Ladder widget's content (GT-79): loaded (lazily, by LadderShape.tsx) with the first one a page shows. The ladder
// is drawn by the kit's `LadderCard` (bettracker BT-147), under a small line with the refresh mark. A ladder that is
// over is drawn as it ended. Read only. Never an empty box, as the Bets widget (BetsWidget.tsx).

/** What the widget shows (its `data-state`). */
type LadderView = "loading" | "ready" | "old" | "login" | "gone" | "failed";

/** The kit when it draws ladders; `failed`: there is none (bettracker did not give one, or only one from before BT-147). */
function useLadderKit(): { kit: LadderKit | null; failed: boolean; again: () => void } {
  const ks = useSyncExternalStore(subscribeBetKit, getBetKit);
  // the kit kept in this browser may be an older one: only once bettracker was asked for its own is there none
  const [asked, setAsked] = useState(false);
  const load = (start: () => Promise<void>) => {
    setAsked(false);
    void start().then(() => setAsked(true));
  };
  useEffect(() => load(loadBetKit), []);
  const kit = ks.status === "ready" && drawsLadders(ks.kit) ? ks.kit : null;
  return { kit, failed: asked && !kit, again: () => load(startBetKitAgain) };
}

export default function LadderWidget({ shape }: { shape: LadderShape }) {
  const { kit, failed, again } = useLadderKit();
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

  // The same answer (its stamp unchanged) and kit: the ladder is not drawn again.
  const card = useMemo(() => {
    if (!kit || !answer) return null;
    const { LadderCard } = kit;
    return <LadderCard ladder={answer} />;
  }, [kit, answer]);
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
      <div className="gb-head">
        <b>Ladder</b>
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
        {view === "old" && (
          <span className="gb-old" data-testid="ladder-old" title="bettracker did not answer. This is the ladder as it last gave it. It may have changed since.">
            Old: bettracker did not answer
          </span>
        )}
      </div>
      {card && (
        <DrawBoundary key={`${kit?.kitKey} ${answer?.stamp}`} what="This ladder" log={`The ladder widget could not draw the ladder ${ladder}`} retry={retry} waiting={waiting} own={own}>
          {card}
        </DrawBoundary>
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
