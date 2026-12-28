import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { useEditor, useValue, type Editor } from "tldraw";

import { frozenMark } from "../archive/format";
import { getBundle } from "../archive/store";
import { barGame, boardGame, matchNames } from "../games/barGame";
import { DateBar } from "../slate/DateBar";
import { useLinkPress } from "../slate/linkPress";
import { slateDayOf, stepSlateDate } from "../slate/today";
import { useInExport } from "../whiteboard/exportStyles";
import { useRightClick, type MenuItem } from "../widgets/rightClick";
import { getBetKit, loadBetKit, subscribeBetKit, type BetKit } from "./betKit";
import { askForWidget, refreshNow, useDay, watchBets } from "./betsData";
import { dayMonthOf, dayResult, dayTitleOf, isBetsDay, MONEY_SIGN, signedMoney, usableDay, type DayCards, type MoneyKind } from "./betsDay";
import { BETS_TYPE, type BetsLayout, type BetsShape } from "./BetsShape";
import { DrawBoundary } from "./DrawBoundary";
import { fitWidget, NEW_BETS } from "./fitWidget";
import { plannedOn } from "./gameBets";
import { OneGameBets, OneGamePlanned } from "./OneGameBets";
import { cardsOnGame } from "./gameNotes";
import { BETS_LOGIN_URL, BETS_URL } from "./urls";
import "./bets.css";

// The Bets widget's content (GT-27): loaded (lazily, by BetsShape.tsx) with the first one a page shows, and with it
// bettracker's betkit (betKit.ts) and the day's bets (betsData.ts). The whole day is drawn by the kit's `BetCards`: one list of
// even rows, each saying LIVE or PRE (GT-77), or bettracker's cards; over it a title line (the day) that opens bettracker.
// Nothing is settled or edited from the whiteboard but, on a game's board, a bet's Pre and Post notes (GT-90, noteSave.ts).
//
// Never an empty box: no bets that day, bettracker wanting its password, and bettracker not answering each say so;
// when bettracker does not answer, the last cards it gave are shown, marked as old.

/** What the widget shows (its `data-state`). */
export type BetsView = "loading" | "ready" | "empty" | "old" | "login" | "failed";

/** A frozen widget's bundle key (an opened board file: ../archive/), or undefined: a live one. */
const frozenKeyOf = (shape: BetsShape) => {
  const f = frozenMark(shape.meta);
  return f?.kind === "bets" && typeof f.bundle === "string" ? f.bundle : undefined;
};

export default function BetsWidget({ shape }: { shape: BetsShape }) {
  const ks = useSyncExternalStore(subscribeBetKit, getBetKit);
  useEffect(() => void loadBetKit(), []);
  const kit = ks.status === "ready" ? ks.kit : null;
  const frozen = frozenKeyOf(shape);
  const retryKit = ks.status === "failed" ? () => void loadBetKit() : undefined;
  return frozen ? (
    <FrozenBets key={`${kit?.kitKey} ${frozen}`} shape={shape} kit={kit} kitFailed={ks.status === "failed"} bundle={frozen} retryKit={retryKit} />
  ) : (
    <LiveBets key={kit?.kitKey} shape={shape} kit={kit} kitFailed={ks.status === "failed"} retryKit={retryKit} />
  );
}

type Shared = { shape: BetsShape; kit: BetKit | null; kitFailed: boolean; retryKit?: () => void };

function LiveBets({ shape, kit, kitFailed, retryKit }: Shared) {
  const { date } = shape.props;
  const d = useDay(date);
  useEffect(() => {
    if (!kit) return;
    // GT-28: drawn (its page opened, or the widget placed): the day is asked, at most once every 30 seconds
    askForWidget(kit, date);
  }, [kit, date]);
  useEffect(() => watchBets(), []);
  let view: BetsView;
  if (d.status === "login") view = "login";
  else if (!kit) view = kitFailed ? "failed" : "loading";
  else if (d.answer) view = d.status === "failed" ? "old" : d.answer.cards.length ? "ready" : "empty";
  else view = d.status === "failed" ? "failed" : "loading";
  const retry = retryKit ?? (kit ? () => refreshNow(kit, date) : undefined);
  const refresh = kit ? () => refreshNow(kit, date) : undefined;
  return <Bets shape={shape} kit={kit} view={view} answer={view === "login" ? null : d.answer} retry={retry} refresh={refresh} waiting={!!d.waiting} live />;
}

/** A frozen copy (an opened board file): the cards kept in the file, never asked from bettracker again. */
function FrozenBets({ shape, kit, kitFailed, bundle, retryKit }: Shared & { bundle: string }) {
  const { date } = shape.props;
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
  const answer = useMemo(() => (kit && kept && kept !== "missing" ? usableDay(kept.answer, date, kit.DAY_CARDS_API) : null), [kit, kept, date]);
  let view: BetsView;
  if (!kept) view = "loading";
  else if (!kit) view = kitFailed ? "failed" : "loading";
  else if (!answer) view = "failed";
  else view = answer.cards.length ? "ready" : "empty";
  return <Bets shape={shape} kit={kit} view={view} answer={answer} retry={retryKit} missing={!!kit && !!kept && !answer} />;
}

function Bets({
  shape,
  kit,
  view,
  answer,
  retry,
  refresh,
  waiting,
  missing,
  live,
}: {
  shape: BetsShape;
  kit: BetKit | null;
  view: BetsView;
  answer: DayCards | null;
  retry?: () => void;
  /** GT-28: the refresh mark's click (a live widget only). */
  refresh?: () => void;
  /** GT-28: asked again too soon: bettracker is asked in a few seconds. */
  waiting?: boolean;
  missing?: boolean;
  /** GT-38: a live widget (not a frozen copy, which keeps one day only): its day can be changed. */
  live?: boolean;
}) {
  const editor = useEditor();
  const content = useRef<HTMLDivElement>(null);
  const inExport = useInExport();
  const { date, scale, layout, only } = shape.props;
  const links = useLinkPress("a.gb-title, a.gb-link");
  const drawn = view !== "loading";
  // GT-38: the Slate's date bar (‹ day ›) and ← / →, while this widget alone is selected (as a Slate's)
  const lone = useValue("bets alone selected", () => editor.getOnlySelectedShapeId() === shape.id && editor.isIn("select.idle") && !editor.getEditingShapeId(), [editor, shape.id]);

  // Keep the box the size of what is drawn (as a Slate): the first time (scale 0) it is fitted to the window.
  useLayoutEffect(() => {
    const el = content.current;
    if (!drawn || !el || inExport) return;
    const measure = () => fitWidget(editor, shape.id, el, NEW_BETS);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, drawn, inExport]);

  // GT-90: the notes are written here; the Post one once the game is over
  const readonly = useValue("readonly", () => editor.getIsReadonly(), [editor]);
  const edit = !!live && !readonly && !inExport;
  const bar = barGame.use();
  const over = date < slateDayOf() || (!!bar?.over && boardGame()?.game === only);
  // GT-89: only one game's bets
  const onGame = useMemo(() => (only && answer ? cardsOnGame(answer.cards, only, matchNames(only)) : null), [only, answer]);
  // GT-135: and the picks planned on it
  const picks = useMemo(() => (only && answer ? plannedOn(answer.planned, only, matchNames(only)) : []), [only, answer]);
  // The same answer (its stamp unchanged) and kit: the cards are not drawn again.
  const cards = useMemo(() => {
    if (!kit || !answer?.cards.length) return null;
    if (onGame) return onGame.length ? <OneGameBets kit={kit} answer={answer} cards={onGame} layout={layout} date={date} edit={edit} over={over} /> : null;
    const { BetCards } = kit;
    return <BetCards day={answer} look={layout} />;
  }, [kit, answer, layout, onGame, date, edit, over]);
  // GT-53: the day's plus / minus beside the title, over the cards shown (none while they are not)
  const result = useMemo(() => (cards ? dayResult(onGame ? onGame.map((c) => c.card) : answer!.cards) : null), [cards, answer, onGame]);
  // GT-89: "This game only": offered on a game's board, and to a widget that has it (a copy on the whiteboard)
  const canChoose = !!live && (!!only || !!boardGame());
  const toggleOnly = () => setBetsOnly(editor, shape.id, !only);
  // GT-85: the widget's own right-click items. A bet has no menu: a click on one does nothing.
  useRightClick(shape.id, !inExport, {
    widget: () => {
      const items: MenuItem[] = [];
      if (live) items.push({ id: "layout", label: layout === "rows" ? "Show as cards" : "Show as rows", run: () => setBetsLayout(editor, shape.id, layout === "rows" ? "cards" : "rows") });
      if (canChoose) items.push({ id: "only", label: only ? "Show every bet of the day" : "This game only", run: toggleOnly });
      if (refresh && !waiting) items.push({ id: "refresh", label: "Get the bets again", run: refresh });
      items.push({ id: "open", label: "Open bettracker", href: BETS_URL });
      return items;
    },
  });
  const own = (e: { stopPropagation: () => void; button?: number }) => {
    if (e.button === 2) return; // a right-click is not the button's (widgets/rightClick.tsx)
    e.stopPropagation();
    editor.markEventAsHandled(e as never);
  };
  const again = retry && (
    <button type="button" className="gb-retry" data-testid="bets-retry" disabled={waiting} onPointerDown={own} onPointerUp={own} onClick={retry}>
      {waiting ? "Trying again in a few seconds…" : "Try again"}
    </button>
  );
  const z = scale || 1;
  // GT-115: a new widget (not sized yet) and every one placed since; one from before keeps its width
  const small = !scale || shape.meta.small === true;
  return (
    <div
      ref={content}
      className="gb-bets"
      data-testid="bets-widget"
      data-date={date}
      data-state={view}
      data-kit-version={kit?.kitVersion}
      data-stamp={answer?.stamp}
      data-layout={layout}
      data-only={only || undefined}
      data-small={small || undefined}
      data-waiting={waiting || undefined}
      style={{ transform: `scale(${z})`, visibility: scale ? "visible" : "hidden", "--gb-cards": only ? 1 : Math.max(1, Math.min(4, answer?.cards.length ?? 1)) } as CSSProperties}
      {...links}
    >
      <div className="gb-head">
        <a className="gb-title" href={BETS_URL} target="_blank" rel="noopener" draggable={false} title="Open bettracker in a new tab" data-testid="bets-title">
          Bets · {only || dayTitleOf(date)}
        </a>
        {result && <DayTotal result={result} />}
        {refresh && !inExport && (
          <button
            type="button"
            className="gb-refresh"
            data-testid="bets-refresh"
            data-waiting={waiting || undefined}
            title={waiting ? "bettracker was asked a moment ago. It is asked again in a few seconds, by itself." : "Get the bets from bettracker again"}
            aria-label="Get the bets from bettracker again"
            onPointerDown={own}
            onPointerUp={own}
            onClick={refresh}
          >
            ⟳
          </button>
        )}
        {view === "old" && (
          <span className="gb-old" data-testid="bets-old" title="bettracker did not answer. These are the last bets it gave. They may have changed since.">
            Old: bettracker did not answer
          </span>
        )}
      </div>
      {cards && (
        <DrawBoundary key={kit?.kitKey} version={answer?.stamp} what={`The bets of ${dayMonthOf(date)}`} log={`The bets widget could not draw the bets of ${date}`} retry={retry} waiting={waiting} own={own}>
          {cards}
        </DrawBoundary>
      )}
      {picks.length > 0 && view !== "loading" && <OneGamePlanned picks={picks} />}
      {view === "loading" && (
        <div className="gb-msg" data-testid="bets-message">
          Getting the bets…
        </div>
      )}
      {(view === "empty" || ((view === "old" || (onGame && view === "ready")) && !cards)) && !picks.length && (
        <div className="gb-msg" data-testid="bets-message">
          {only ? "No bets on this game." : `No bets on ${dayMonthOf(date)}`}
        </div>
      )}
      {view === "login" && (
        <div className="gb-msg" data-testid="bets-message">
          <a className="gb-link" href={BETS_LOGIN_URL} target="_blank" rel="noopener" draggable={false} data-testid="bets-login">
            Log in to bettracker
          </a>
          <span>It opens in a new tab. Your bets show here after you log in.</span>
        </div>
      )}
      {live && lone && scale > 0 && !inExport && (
        <DateBar editor={editor} id={shape.id} unit="day" step={only ? undefined : (dir) => stepBets(editor, shape.id, dir)} betsLayout={{ value: layout, set: (v) => setBetsLayout(editor, shape.id, v) }}>
          {canChoose && (
            <span className="gs-slate-choice">
            <button
              type="button"
              aria-pressed={!!only}
              title={only ? "Show every bet of the day" : "Show only the bets on this board's game, with your notes"}
              data-testid="bets-only"
              onClick={() => {
                toggleOnly();
                editor.getContainer().focus({ preventScroll: true });
                editor.focus();
              }}
            >
              This game only
            </button>
            </span>
          )}
        </DateBar>
      )}
      {view === "failed" && (
        <div className="gb-msg" data-testid="bets-message">
          {missing ? "The bets kept in this board file are not in this browser" : "bettracker did not answer"}
          {again}
        </div>
      )}
    </div>
  );
}

const MONEY_WORDS: Record<MoneyKind, string> = {
  real: "real money",
  bonus: "bonus bets (what they won is paid as real money)",
  hypothetical: "hypothetical bets (picks you did not place)",
};

/** GT-53: "+R$ 120,50  −H$ 30,00 · 2 pending": one number per kind of money, green when up, red when down. */
function DayTotal({ result }: { result: NonNullable<ReturnType<typeof dayResult>> }) {
  const { totals, pending } = result;
  if (!totals.length && !pending) return null;
  return (
    <span className="gb-total" data-testid="bets-total">
      {totals.map(({ money, net }) => (
        <span
          key={money}
          className="gb-net"
          data-testid={`bets-total-${money}`}
          data-sign={net > 0 ? "up" : net < 0 ? "down" : "even"}
          title={`${net > 0 ? "Won" : net < 0 ? "Lost" : "Came out even"} today with ${MONEY_WORDS[money]} (${MONEY_SIGN[money]}). Only bets that are settled count.`}
        >
          {signedMoney(net, money)}
        </span>
      ))}
      {pending > 0 && (
        <span className="gb-pending" data-testid="bets-pending" title={`${pending} bet${pending > 1 ? "s are" : " is"} not settled yet, so not counted`}>
          {pending} pending
        </span>
      )}
    </span>
  );
}

/** GT-77: the bets as rows or as cards: one undo step; kept with the widget (copy, saved boards). */
export function setBetsLayout(editor: Editor, id: BetsShape["id"], layout: BetsLayout) {
  const cur = editor.getShape<BetsShape>(id);
  if (!cur || cur.props.layout === layout) return;
  editor.markHistoryStoppingPoint("bets layout");
  editor.updateShape<BetsShape>({ id, type: BETS_TYPE, props: { layout } });
}

/** GT-89: only the bets on this board's game, or every bet of the day again: one undo step. */
export function setBetsOnly(editor: Editor, id: BetsShape["id"], on: boolean) {
  const game = boardGame();
  if (on && !game) return;
  editor.markHistoryStoppingPoint("bets this game only");
  editor.updateShape<BetsShape>({ id, type: BETS_TYPE, props: on ? { only: game!.game, date: game!.day } : { only: "" } });
}

/** GT-38: the day before or after, one undo step (as a Slate's). Every calendar day, with no end: bettracker has no
    season. The cards follow (betsData.ts: the day kept in this browser at once, then bettracker's answer). */
export function stepBets(editor: Editor, id: BetsShape["id"], dir: -1 | 1) {
  const cur = editor.getShape<BetsShape>(id);
  if (!cur || !isBetsDay(cur.props.date)) return;
  editor.markHistoryStoppingPoint("bets date");
  editor.updateShape<BetsShape>({ id, type: BETS_TYPE, props: { date: stepSlateDate(cur.props.date, dir) } });
}
