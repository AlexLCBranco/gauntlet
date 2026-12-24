import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useEditor, useValue } from "tldraw";

import { watchBets } from "../bets/betsData";
import { fitWidget } from "../bets/fitWidget";
import { BETS_LOGIN_URL, BETS_PLANNED_URL } from "../bets/urls";
import { barGame, barNote } from "../games/barGame";
import { CURRENT_GAME, gameAddress } from "../games/gameBoards";
import { useButtonPress } from "../rosters/press";
import { useLinkPress } from "../slate/linkPress";
import { useInExport } from "../whiteboard/exportStyles";
import { doneTyping, TypeField } from "../widgets/TypeField";
import { CELLS, CHOICES, linesOf, mlOdds, newPicks, oddsText, oneLine, paysText, readOdds, settled, stops, teamsOf, withAnswer, type AnglePick, type Choice, type Side } from "./angle";
import { plan, refreshPick, takeBack, usePick, type Planned } from "./angleData";
import { ANGLE_TYPE, type AngleShape } from "./AngleShape";
import "./angle.css";

// GT-111: the Angle card's content. All it says is the shape's own (AngleShape.tsx); the odds and the note come from the
// game bar (../games/barGame.ts), and what became of its bets from bettracker (angleData.ts).

const SIDES = ["away", "home"] as const;
const SURE = [1, 2, 3, 4, 5];
const WHAT: Record<Choice, string> = { ML: "Moneyline: they win", Edge: "A bet on your reason", Both: "Two bets, one of each" };
const TROUBLE: Record<Exclude<Planned, "ok">, string> = {
  login: "bettracker wants your password first, so nothing was planned.",
  refused: "bettracker did not take it, so nothing was planned.",
  down: "bettracker did not answer, so nothing was planned. Try again.",
};

export default function AngleWidget({ shape }: { shape: AngleShape }) {
  const editor = useEditor();
  const inExport = useInExport();
  const readonly = useValue("readonly", () => editor.getIsReadonly(), [editor]);
  const still = !readonly && !inExport;
  const content = useRef<HTMLDivElement>(null);
  const p = shape.props;
  const teams = teamsOf(p.name);
  const team = p.side ? teams[p.side] : "";
  /** What is being typed in. */
  const [open, setOpen] = useState<"reason" | "odds" | null>(null);
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState<{ text: string; login?: boolean } | null>(null);
  /** ⟳ was clicked: the bets that are over are asked for too. */
  const [all, setAll] = useState(false);

  // the bar on top, when it is this game's
  const shown = barGame.use();
  const bar = still && p.game === CURRENT_GAME ? shown : null;
  const live = useOn(bar?.tip ?? 0) && !bar?.over;
  const [barAway, barHome] = [bar?.odds.away ?? p.bar.away, bar?.odds.home ?? p.bar.home];
  const day = bar?.day || p.day;
  const quietly = (props: Partial<AngleShape["props"]>) => editor.run(() => editor.updateShape<AngleShape>({ id: shape.id, type: ANGLE_TYPE, props }), { history: "ignore" });
  useEffect(() => {
    if (bar && (barAway !== p.bar.away || barHome !== p.bar.home || day !== p.day)) quietly({ bar: { away: barAway, home: barHome }, day });
  });
  const oddsOf = (side: Side) => mlOdds(side, p.typed, { away: barAway, home: barHome });
  const odds = p.side ? oddsOf(p.side) : null;

  useLayoutEffect(() => {
    const el = content.current;
    if (!el || !still) return;
    const measure = () => fitWidget(editor, shape.id, el);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, still]);

  useEffect(() => {
    if (!still) return;
    void takeBack();
    return watchBets();
  }, [still]);

  const now = () => editor.getShape<AngleShape>(shape.id)?.props;
  const change = (props: Partial<AngleShape["props"]>, mark = true) => {
    if (mark) editor.markHistoryStoppingPoint("angle card");
    editor.updateShape<AngleShape>({ id: shape.id, type: ANGLE_TYPE, props });
  };

  const press = async (choice: Choice) => {
    const c = { game: p.name, day, team, odds, reason: p.reason, sure: p.sure, board: location.origin + gameAddress(p.game) };
    if (busy || stops(choice, c, p.picks)) return;
    setBusy(true);
    setTrouble(null);
    const picks = newPicks(choice, c, Date.now(), () => crypto.randomUUID());
    const got = await plan(picks.map((x) => x.plan));
    setBusy(false);
    if (got !== "ok") return setTrouble({ text: TROUBLE[got], login: got === "login" });
    const more = picks.map(({ bet, plan: x }): AnglePick => ({ id: x.id, bet, choice, text: x.selection, odds: x.odds ?? 0, state: "waiting", bets: [] }));
    // never an undo step: they are in bettracker (keepBets.ts)
    quietly({ picks: [...(now()?.picks ?? p.picks), ...more] });
    // what the edge bet is, is chosen there
    if (choice === "Edge") window.open(BETS_PLANNED_URL, "_blank", "noopener");
  };

  const presses = useButtonPress(editor, (what, button) => {
    if (!still) return;
    if (what === "side") return change({ side: button.dataset.side as Side });
    if (what === "sure") return change({ sure: Number(button.dataset.n) === p.sure ? 0 : Number(button.dataset.n) });
    if (what === "reason" || what === "odds") return setOpen(what);
    if (what === "choice") return void press(button.dataset.choice as Choice);
    if (what === "refresh") {
      setAll(true);
      return p.picks.forEach((x) => refreshPick(x.id));
    }
    if (what === "note") {
      const note = oneLine(barNote.now());
      setTrouble(note ? null : { text: "The note in the bar on top is empty." });
      if (note) change({ reason: note });
    }
  });
  const links = useLinkPress("a[href]");

  const lines = linesOf(p.picks, live);
  const why = CHOICES.map((c) => stops(c, { team, reason: p.reason }, p.picks));
  // what to do next, one thing at a time
  const hint = !team ? "Pick the team you like." : !oneLine(p.reason) ? "Write your reason to use Edge and Both." : why.find((w) => w.includes("too long"));
  const typing = still ? open : null;
  return (
    <div
      ref={content}
      className="gan"
      data-testid="angle-widget"
      data-side={p.side || undefined}
      style={{ transform: `scale(${p.scale || 1})`, visibility: p.scale ? "visible" : "hidden" }}
      {...links}
      onPointerDownCapture={(e) => {
        links.onPointerDownCapture(e);
        presses.onPointerDownCapture(e);
      }}
      onClickCapture={(e) => {
        links.onClickCapture(e);
        presses.onClickCapture(e);
      }}
    >
      <div className="gan-head">
        <b data-testid="angle-title">Angle{p.name && ` · ${p.name}`}</b>
        {still && lines.length > 0 && (
          <button type="button" className="gan-refresh" data-do="refresh" data-testid="angle-refresh" title="Ask bettracker how these bets are doing" aria-label="Ask bettracker how these bets are doing">
            ⟳
          </button>
        )}
      </div>

      <div className="gan-row">
        {SIDES.map((side) => (
          <button key={side} type="button" className="gan-team" data-do="side" data-side={side} data-testid={`angle-${side}`} aria-pressed={p.side === side} disabled={!still || !teams[side]} title={still ? "The team you like" : undefined}>
            {teams[side] || "Not known yet"}
          </button>
        ))}
        {p.side && (
          <span className="gan-odds">
            to win
            {typing === "odds" ? (
              <TypeField
                editor={editor}
                value={oddsText(odds)}
                className="gan-odds-type"
                testid="angle-odds-field"
                save={(v, first) => {
                  const n = readOdds(v);
                  if (n === null) return;
                  if (first) editor.markHistoryStoppingPoint("angle odds");
                  change({ typed: { ...(now()?.typed ?? p.typed), [p.side]: n } }, false);
                }}
                close={() => setOpen((o) => (o === "odds" ? null : o))}
                enter={() => doneTyping(editor, () => setOpen(null))}
              />
            ) : (
              <button type="button" data-do="odds" data-testid="angle-odds" data-typed={!!p.typed[p.side] || undefined} disabled={!still} title={p.typed[p.side] ? "Your own odds. Click to change them. Empty them to get the bar's odds back." : "The odds in the bar on top. Click to type your own."}>
                {oddsText(odds) || "add odds"}
              </button>
            )}
          </span>
        )}
      </div>

      <div className="gan-why">
        {typing === "reason" ? (
          <TypeField
            editor={editor}
            value={p.reason}
            className="gan-reason-type"
            placeholder="Why will they win?"
            testid="angle-reason-field"
            save={(v, first) => {
              if (first) editor.markHistoryStoppingPoint("angle reason");
              change({ reason: v }, false);
            }}
            close={() => setOpen((o) => (o === "reason" ? null : o))}
            over={() => {
              const was = now()?.reason;
              if (was !== undefined && was !== oneLine(was)) change({ reason: oneLine(was) }, false);
            }}
            enter={() => doneTyping(editor, () => setOpen(null))}
          />
        ) : (
          <button type="button" className={p.reason ? "gan-reason" : "gan-reason gan-none"} data-do="reason" data-testid="angle-reason" disabled={!still} title={still ? "Click to write" : undefined}>
            {p.reason || "Why will they win?"}
          </button>
        )}
        {still && (
          <button type="button" className="gan-note" data-do="note" data-testid="angle-note" title="Copy the note from the bar on top to here">
            From the note
          </button>
        )}
      </div>

      <div className="gan-grid" data-testid="angle-grid">
        <span />
        <b>{team || "Team"} wins</b>
        <b>{team || "Team"} loses</b>
        {CELLS.map((c) => (
          <Cell key={`${c.holds} ${c.wins}`} head={c.wins ? (c.holds ? "Reason holds" : "Reason fails") : ""} n={c.pays.length} text={paysText(c)} />
        ))}
      </div>

      <div className="gan-row gan-sure">
        <span>How sure are you?</span>
        {SURE.map((n) => (
          <button key={n} type="button" data-do="sure" data-n={n} data-testid={`angle-sure-${n}`} aria-pressed={n <= p.sure} disabled={!still} title={`${n} out of 5`}>
            {n}
          </button>
        ))}
      </div>

      {still && (
        <div className="gan-choices">
          {CHOICES.map((c, i) => (
            <button key={c} type="button" data-do="choice" data-choice={c} data-testid={`angle-${c.toLowerCase()}`} disabled={busy || !!why[i]} title={why[i] || (c === "Edge" ? "Plan it in bettracker. The plan opens in a new tab: choose the bet there." : "Plan it in bettracker")}>
              <b>{c}</b>
              <small>{WHAT[c]}</small>
            </button>
          ))}
        </div>
      )}
      {still && (busy || trouble || hint) && (
        <div className={trouble && !busy ? "gan-msg gan-trouble" : "gan-msg"} data-testid="angle-message">
          {busy ? "Asking bettracker…" : (trouble?.text ?? hint)}
          {!busy && trouble?.login && (
            <>
              {" "}
              <a href={BETS_LOGIN_URL} target="_blank" rel="noopener" draggable={false} data-testid="angle-login">
                Log in to bettracker
              </a>
            </>
          )}
        </div>
      )}

      {lines.length > 0 && (
        <div className="gan-list">
          {lines.map((l) => (
            <div key={l.key} className="gan-line" data-testid="angle-line" data-bet={l.bet}>
              <i>{l.bet}</i>
              {l.url ? (
                <a href={l.url} target="_blank" rel="noopener" draggable={false} title={l.tip} data-testid="angle-link">
                  {l.text}
                </a>
              ) : (
                <span>{l.text}</span>
              )}
              <span className="gan-num">{l.odds}</span>
              <em data-tone={l.tone} data-testid="angle-state">
                {l.label}
              </em>
            </div>
          ))}
        </div>
      )}
      {still && p.picks.filter((x) => all || !settled(x)).map((x) => <Follow key={x.id} id={x.id} found={(to) => {
        const next = withAnswer(now()?.picks ?? [], x.id, to);
        if (next) quietly({ picks: next });
      }} />)}
    </div>
  );
}

/** A cell of the grid, with its row's name before the first of a row. */
function Cell({ head, n, text }: { head: string; n: number; text: string }) {
  return (
    <>
      {head && <b className="gan-side">{head}</b>}
      <span data-n={n} data-testid="angle-cell">
        {text}
      </span>
    </>
  );
}

/** One pick followed in bettracker while the card is on screen. */
function Follow({ id, found }: { id: string; found: (to: Pick<AnglePick, "state" | "bets">) => void }) {
  const d = usePick(id);
  useEffect(() => refreshPick(id), [id]);
  useEffect(() => {
    if (d.status === "gone") found({ state: "gone", bets: [] });
    else if (d.status === "ready" && d.answer) found({ state: d.answer.state, bets: d.answer.bets });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only what bettracker says counts
  }, [d]);
  return null;
}

/** Whether the start time has passed. */
function useOn(tip: number): boolean {
  const [, again] = useState(0);
  const wait = tip - Date.now();
  useEffect(() => {
    // a longer wait than a day does not fit a timer, and the page is opened again before
    if (!tip || wait <= 0 || wait > 86_400_000) return;
    const t = setTimeout(() => again((n) => n + 1), wait + 50);
    return () => clearTimeout(t);
  });
  return tip > 0 && wait <= 0;
}
