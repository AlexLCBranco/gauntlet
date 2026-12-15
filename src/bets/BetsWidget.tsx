import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useEditor, useValue, type Editor } from "tldraw";

import { frozenMark } from "../archive/format";
import { getBundle } from "../archive/store";
import { fitBoard } from "../boards/fit";
import { arrivalRoom, arriveDeltaNow } from "../pages/arrive";
import { pageBox } from "../pages/keepFilled";
import { SHEET } from "../pages/sheet";
import { DateBar } from "../slate/DateBar";
import { useLinkPress } from "../slate/linkPress";
import { stepSlateDate } from "../slate/today";
import { useInExport } from "../whiteboard/exportStyles";
import { getBetKit, loadBetKit, subscribeBetKit, type BetKit } from "./betKit";
import { refreshDay, refreshNow, showKept, useDay, watchBets } from "./betsData";
import { dayMonthOf, dayResult, dayTitleOf, isBetsDay, MONEY_SIGN, signedMoney, usableDay, type DayCards, type MoneyKind } from "./betsDay";
import { BETS_TYPE, type BetsLayout, type BetsShape } from "./BetsShape";
import "./bets.css";

// The Bets widget's content (GT-27): loaded (lazily, by BetsShape.tsx) with the first one a page shows, and with it
// bettracker's betkit (betKit.ts) and the day's bets (betsData.ts). The cards are bettracker's own, the whole day
// drawn by the kit's `BetCards` as its "Copy cards" draws them, under a title line (the day) that opens bettracker.
// Read only: nothing is settled or edited from the whiteboard.
//
// Never an empty box: no bets that day, bettracker wanting its password, and bettracker not answering each say so;
// when bettracker does not answer, the last cards it gave are shown, marked as old.

/** bettracker itself, and its login page (through this site's /bets: vercel.json). */
export const BETS_URL = "/bets";
export const BETS_LOGIN_URL = "/bets/login";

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
    showKept(kit, date);
    // GT-28: drawn (its page opened, or the widget placed): the day is asked, at most once every 30 seconds
    refreshDay(kit, date);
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
  const { date, scale, layout } = shape.props;
  const links = useLinkPress("a.gb-title, a.gb-link");
  const drawn = view !== "loading";
  // GT-38: the Slate's date bar (‹ day ›) and ← / →, while this widget alone is selected (as a Slate's)
  const lone = useValue("bets alone selected", () => editor.getOnlySelectedShapeId() === shape.id && editor.isIn("select.idle") && !editor.getEditingShapeId(), [editor, shape.id]);

  // Keep the box the size of what is drawn (as a Slate): the first time (scale 0) it is fitted to the window.
  useLayoutEffect(() => {
    const el = content.current;
    if (!drawn || !el || inExport) return;
    const measure = () => fit(editor, shape.id, el);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, drawn, inExport]);

  // The same answer (its stamp unchanged) and kit: the cards are not drawn again.
  const cards = useMemo(() => {
    if (!kit || !answer?.cards.length) return null;
    const { BetCards } = kit;
    return <BetCards day={answer} />;
  }, [kit, answer]);
  // GT-53: the day's plus / minus beside the title, over the cards shown (none while they are not)
  const result = useMemo(() => (cards ? dayResult(answer!.cards) : null), [cards, answer]);
  const own = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    editor.markEventAsHandled(e as never);
  };
  const again = retry && (
    <button type="button" className="gb-retry" data-testid="bets-retry" disabled={waiting} onPointerDown={own} onPointerUp={own} onClick={retry}>
      {waiting ? "Trying again in a few seconds…" : "Try again"}
    </button>
  );
  const z = scale || 1;
  return (
    <div
      ref={content}
      className="gb-bets"
      data-testid="bets-widget"
      data-date={date}
      data-state={view}
      data-kit-version={kit?.kitVersion}
      data-stamp={answer?.stamp}
      data-layout={layout === "column" ? "column" : "row"}
      data-waiting={waiting || undefined}
      style={{ transform: `scale(${z})`, visibility: scale ? "visible" : "hidden" }}
      {...links}
    >
      <div className="gb-head">
        <a className="gb-title" href={BETS_URL} target="_blank" rel="noopener" draggable={false} title="Open bettracker in a new tab" data-testid="bets-title">
          Bets · {dayTitleOf(date)}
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
        <CardsBoundary key={`${kit?.kitKey} ${answer?.stamp}`} date={date} retry={retry} waiting={waiting} own={own}>
          {cards}
        </CardsBoundary>
      )}
      {view === "loading" && (
        <div className="gb-msg" data-testid="bets-message">
          Getting the bets…
        </div>
      )}
      {(view === "empty" || (view === "old" && !cards)) && (
        <div className="gb-msg" data-testid="bets-message">
          No bets on {dayMonthOf(date)}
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
        <DateBar editor={editor} id={shape.id} unit="day" step={(dir) => stepBets(editor, shape.id, dir)} cardLayout={{ value: layout === "column" ? "column" : "row", set: (v) => setBetsLayout(editor, shape.id, v) }} />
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

/** GT-53: the cards in a row or a column: one undo step; kept with the widget (copy, saved boards). */
export function setBetsLayout(editor: Editor, id: BetsShape["id"], layout: BetsLayout) {
  const cur = editor.getShape<BetsShape>(id);
  if (!cur || cur.props.layout === layout) return;
  editor.markHistoryStoppingPoint("bets layout");
  editor.updateShape<BetsShape>({ id, type: BETS_TYPE, props: { layout } });
}

/** GT-38: the day before or after, one undo step (as a Slate's). Every calendar day, with no end: bettracker has no
    season. The cards follow (betsData.ts: the day kept in this browser at once, then bettracker's answer). */
export function stepBets(editor: Editor, id: BetsShape["id"], dir: -1 | 1) {
  const cur = editor.getShape<BetsShape>(id);
  if (!cur || !isBetsDay(cur.props.date)) return;
  editor.markHistoryStoppingPoint("bets date");
  editor.updateShape<BetsShape>({ id, type: BETS_TYPE, props: { date: stepSlateDate(cur.props.date, dir) } });
}

/**
 * GT-36: whatever bettracker's answer or kit holds, the widget never crashes: when the kit cannot draw the day's
 * cards, the widget says so with the day, keeps its title (and ⟳), and "Try again" asks bettracker again and
 * draws again. A new answer or a new kit (the key) draws again by itself.
 */
class CardsBoundary extends Component<{ date: string; retry?: () => void; waiting?: boolean; own: (e: { stopPropagation: () => void }) => void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch(error: unknown) {
    console.error(`[gauntlet] The bets widget could not draw the bets of ${this.props.date}:`, error);
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    const { date, retry, waiting, own } = this.props;
    return (
      <div className="gb-msg" data-testid="bets-message" data-broken="">
        The bets of {dayMonthOf(date)} could not be drawn.
        <span>bettracker sent something this page cannot show.</span>
        {retry && (
          <button
            type="button"
            className="gb-retry"
            data-testid="bets-retry"
            disabled={waiting}
            onPointerDown={own}
            onPointerUp={own}
            onClick={() => {
              retry();
              this.setState({ failed: false });
            }}
          >
            {waiting ? "Trying again in a few seconds…" : "Try again"}
          </button>
        )}
      </div>
    );
  }
}

function fit(editor: Editor, id: BetsShape["id"], el: HTMLElement) {
  const cur = editor.getShape<BetsShape>(id);
  if (!cur || el.offsetWidth === 0) return;
  const p = cur.props;
  const page = pageBox.get() ?? SHEET;
  const natural = { w: el.offsetWidth, h: el.offsetHeight };
  if (!(p.scale > 0)) {
    // First sizing: bettracker's own size, or smaller when the day would not fit in the window; it grows from
    // where it was put, kept inside the window.
    const next = fitBoard(natural, 0, page, arrivalRoom(editor));
    const at = { x: cur.x + (p.w - next.w) / 2, y: cur.y + (p.h - next.h) / 2 };
    const d = arriveDeltaNow(editor, { ...at, w: next.w, h: next.h });
    editor.run(() => editor.updateShape<BetsShape>({ id, type: BETS_TYPE, x: at.x + d.x, y: at.y + d.y, props: next }), { history: "ignore" });
    return;
  }
  const f = fitBoard(natural, p.scale, page);
  if (Math.abs(f.w - p.w) < 0.5 && Math.abs(f.h - p.h) < 0.5 && f.scale === p.scale) return;
  editor.run(() => editor.updateShape<BetsShape>({ id, type: BETS_TYPE, props: f }), { history: "ignore" });
}
