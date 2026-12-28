import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useEditor, useValue } from "tldraw";

import { askedAgain, watchBets } from "../bets/betsData";
import { fitWidget } from "../bets/fitWidget";
import { BETS_LOGIN_URL, BETS_PLANNED_URL } from "../bets/urls";
import { barGame, barNote } from "../games/barGame";
import { CURRENT_GAME, gameAddress, matchIdOf, readGameBoards, subscribeGameBoards } from "../games/gameBoards";
import { useButtonPress } from "../rosters/press";
import { useLinkPress } from "../slate/linkPress";
import { slateDayOf } from "../slate/today";
import { useInExport } from "../whiteboard/exportStyles";
import { doneTyping, TypeField } from "../widgets/TypeField";
import { cameOf, CELLS, CHOICES, linesOf, litOf, mlOdds, newPicks, oddsText, oneLine, paysText, readOdds, settled, stops, teamsOf, untold, whenNow, whenText, withAnswer, wonOf, type AnglePick, type Choice, type Side } from "./angle";
import { plan, refreshPick, takeBack, tellHeld, usePick, type Planned } from "./angleData";
import { ANGLE_TYPE, type AngleShape } from "./AngleShape";
import { IfPop, WatchPlayer } from "./IfPlayer";
import "./angle.css";

// GT-111: the Angle card's content. All it says is the shape's own (AngleShape.tsx); the odds and the note come from the
// game bar (../games/barGame.ts), and what became of its bets from bettracker (angleData.ts).

const SIDES = ["away", "home"] as const;
/** GT-145: football names the home team first. */
const FOOTBALL_SIDES = ["home", "away"] as const;
const SURE = [1, 2, 3, 4, 5];
const WHAT: Record<Choice, string> = { ML: "Moneyline: they win", Edge: "A bet on your reason", Both: "Two bets, one of each" };
const TROUBLE: Record<Exclude<Planned, "ok">, string> = {
  login: "bettracker wants your password first, so nothing was planned.",
  refused: "bettracker did not take it, so nothing was planned.",
  down: "bettracker did not answer, so nothing was planned. Try again.",
};
/** GT-113: his answer is on the card, but not on the bets. */
const NOT_TOLD: Record<Exclude<Planned, "ok">, string> = {
  login: "Your answer is saved on this card. bettracker wants your password before it takes it.",
  refused: "Your answer is saved on this card, but bettracker did not take it.",
  down: "Your answer is saved on this card. bettracker did not answer, so it is sent again when you come back to this tab.",
};
const YES_NO = [true, false];

export default function AngleWidget({ shape }: { shape: AngleShape }) {
  const editor = useEditor();
  const inExport = useInExport();
  const readonly = useValue("readonly", () => editor.getIsReadonly(), [editor]);
  const still = !readonly && !inExport;
  const content = useRef<HTMLDivElement>(null);
  const p = shape.props;
  const teams = teamsOf(p.name);
  // GT-145: a football match can end in a draw, and has no list of players
  const football = !!matchIdOf(p.game);
  const sides = football ? FOOTBALL_SIDES : SIDES;
  const team = p.side ? teams[p.side] : "";
  /** What is being typed in. */
  const [open, setOpen] = useState<"reason" | "odds" | null>(null);
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState<{ text: string; login?: boolean } | null>(null);
  /** ⟳ was clicked: the bets that are over are asked for too. */
  const [all, setAll] = useState(false);
  /** GT-112: the button that opened "If…". */
  const [asking, setAsking] = useState<HTMLElement | null>(null);

  // the bar on top, when it is this game's
  const shown = barGame.use();
  const bar = still && p.game === CURRENT_GAME ? shown : null;
  const when = p.when;
  const tip = bar ? bar.tip : (when?.tip ?? 0);
  const on = useOn(tip);
  const live = !!bar && on && !bar.over;
  const [barAway, barHome] = [bar?.odds.away ?? p.bar.away, bar?.odds.home ?? p.bar.home];
  const day = bar?.day || p.day;
  const quietly = (props: Partial<AngleShape["props"]>) => editor.run(() => editor.updateShape<AngleShape>({ id: shape.id, type: ANGLE_TYPE, props }), { history: "ignore" });
  useEffect(() => {
    if (bar && (barAway !== p.bar.away || barHome !== p.bar.home || day !== p.day)) quietly({ bar: { away: barAway, home: barHome }, day });
    const s = bar?.score;
    if (s && (football || s.away !== s.home) && (s.away !== p.final?.away || s.home !== p.final?.home)) quietly({ final: { ...s } });
    if (bar && when && when.tip !== bar.tip) quietly({ when: { ...when, tip: bar.tip } });
  });
  // GT-112: his status is followed until the game starts, then it stays, as on the Rosters
  const started = on || (!tip && !!day && day < slateDayOf());
  const follow = still && !!when && (!started || !when.saw) && (p.game !== CURRENT_GAME || !!bar || tip > 0);
  const lit = litOf(when);
  // GT-113: the score, unless he hid this game's; then nothing here may tell who won
  const hidden = useSyncExternalStore(subscribeGameBoards, () => !!readGameBoards()[p.game]?.hideScore);
  const won = hidden ? null : wonOf(p.side, p.final, football);
  const held = p.held?.is ?? null;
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

  // GT-113: the bets that have not been told his answer are: at once, when one is placed later, and again when the tab
  // comes back. One at a time, so the last answer is the one that stays.
  const owed = untold(p.picks, p.held);
  const owes = owed.bets.join(" ");
  const telling = useRef(false);
  const [notTold, setNotTold] = useState<Exclude<Planned, "ok"> | null>(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!still || !owes || telling.current) return;
    telling.current = true;
    void tellHeld(owed.picks, held).then((got) => {
      telling.current = false;
      const h = now()?.held;
      const last = h?.is === held;
      if (last && got === "ok") quietly({ held: { is: held, told: [...new Set([...h.told, ...owes.split(" ")])] } });
      setNotTold(got === "ok" ? null : got);
      // another answer, or another bet, came in the meantime
      if (!last || (got === "ok" && untold(now()?.picks ?? [], now()?.held).bets.length)) setTurn((n) => n + 1);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sent for another answer, another bet or another try only
  }, [still, owes, held, turn]);
  useEffect(() => {
    if (!still) return;
    const again = () => setTurn((n) => n + 1);
    askedAgain.add(again);
    return () => void askedAgain.delete(again);
  }, [still]);

  const presses = useButtonPress(editor, (what, button) => {
    if (!still) return;
    if (what === "side") return change({ side: button.dataset.side as Side });
    if (what === "sure") return change({ sure: Number(button.dataset.n) === p.sure ? 0 : Number(button.dataset.n) });
    if (what === "held") {
      const is = button.dataset.held === "yes";
      // never an undo step: the bets are told (keepBets.ts); a click on the lit one takes the answer back
      return quietly({ held: { is: held === is ? null : is, told: [] } });
    }
    if (what === "reason" || what === "odds") return setOpen(what);
    if (what === "if") return setAsking(asking === button ? null : button);
    if (what === "choice") return void press(button.dataset.choice as Choice);
    if (what === "refresh") {
      setAll(true);
      setTurn((n) => n + 1);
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
  const said = busy ? "Asking bettracker…" : trouble ? trouble.text : notTold && owes ? NOT_TOLD[notTold] : hint;
  const login = !busy && (trouble ? trouble.login : notTold === "login" && !!owes);
  return (
    <div
      ref={content}
      className="gan"
      data-testid="angle-widget"
      data-side={p.side || undefined}
      data-lit={lit}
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
        {still && !when && !football && (
          <button type="button" className="gan-if-add" data-do="if" data-testid="angle-if" title="Make this card count only if a player is out, or only if he plays">
            If…
          </button>
        )}
        {still && lines.length > 0 && (
          <button type="button" className="gan-refresh" data-do="refresh" data-testid="angle-refresh" title="Ask bettracker how these bets are doing" aria-label="Ask bettracker how these bets are doing">
            ⟳
          </button>
        )}
      </div>

      {when && (
        <div className="gan-row gan-if">
          <button type="button" data-do="if" data-testid="angle-if" disabled={!still} title={still ? "Click to change or remove it" : undefined}>
            {whenText(when)}
          </button>
          <span data-testid="angle-if-now">{whenNow(when)}</span>
        </div>
      )}

      <div className="gan-row">
        {sides.map((side) => (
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

      {p.final && (
        <div className="gan-final" data-testid="angle-final">
          {hidden ? "The game is over. You hid its score." : `Final score: ${sides.map((s) => `${teams[s]} ${p.final![s]}`).join(", ")}`}
        </div>
      )}
      <div className="gan-grid" data-testid="angle-grid">
        <span />
        {YES_NO.map((wins) => (
          <b key={String(wins)} data-testid="angle-column" data-came={won === null ? undefined : won === wins ? "yes" : "no"}>
            {won === wins ? `✓ ${team} ${wins ? "won" : football ? "did not win" : "lost"}` : `${team || "Team"} ${wins ? "wins" : football ? "does not win" : "loses"}`}
          </b>
        ))}
        {CELLS.map((c) => (
          <Cell key={`${c.holds} ${c.wins}`} head={c.wins ? (c.holds ? "Reason holds" : "Reason fails") : ""} n={c.pays.length} text={paysText(c)} came={cameOf(c, won, held)} />
        ))}
      </div>
      {p.final && team && oneLine(p.reason) && (
        <div className="gan-row gan-held" data-testid="angle-held">
          <b>Did the reason hold?</b>
          {YES_NO.map((v) => (
            <button key={String(v)} type="button" data-do="held" data-held={v ? "yes" : "no"} data-testid={`angle-held-${v ? "yes" : "no"}`} aria-pressed={held === v} disabled={!still} title={!still ? undefined : held === v ? "Click to take your answer back" : v ? "Yes, my reason came true" : "No, my reason did not come true"}>
              {v ? "Yes" : "No"}
            </button>
          ))}
        </div>
      )}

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
      {still && said && (
        <div className={!busy && said !== hint ? "gan-msg gan-trouble" : "gan-msg"} data-testid="angle-message">
          {said}
          {login && (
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
      {follow && <WatchPlayer when={when} day={day} started={started} found={(saw) => {
        const w = now()?.when;
        if (w && w.full === when.full && w.saw !== saw) quietly({ when: { ...w, saw } });
      }} />}
      {still && asking && (
        <IfPop editor={editor} button={asking} game={p.game} teams={[teams.away, teams.home]} when={when} close={() => setAsking(null)} pick={(to) => {
          // the same player keeps his status
          change({ when: to && { ...to, saw: when?.full === to.full ? when.saw : "", tip } });
          setAsking(null);
        }} />
      )}
    </div>
  );
}

/** A cell of the grid, with its row's name before the first of a row. */
function Cell({ head, n, text, came }: { head: string; n: number; text: string; came: ReturnType<typeof cameOf> }) {
  return (
    <>
      {head && <b className="gan-side">{head}</b>}
      <span data-n={n} data-came={came} data-testid="angle-cell">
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
