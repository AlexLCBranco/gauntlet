import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useEditor, type Editor } from "tldraw";

import { useButtonPress } from "../rosters/press";
import { doneTyping, TypeField } from "../widgets/TypeField";
import type { BetKit } from "./betKit";
import { askedAgain } from "./betsData";
import type { DayCards } from "./betsDay";
import type { BetsLayout } from "./BetsShape";
import type { PlannedPick } from "./gameBets";
import { BETS_PLANNED_URL, PLANNED_TIP } from "./urls";
import type { BetNotes, GameCard, Note, NoteOwner, Slot } from "./gameNotes";
import { dropTyped, noteKey, noteTyped, openNote, sendWaiting, typeNote, useUnsaved, type Unsaved } from "./noteSave";

// GT-89: the Bets widget showing one game's bets only: each bet drawn by bettracker's kit as before, one after the
// other, with its notes in full under it (nothing to open, no scroll bar; GT-90: a click types in one) and how sure he was at the end of its row.

export function OneGameBets({ kit, answer, cards, layout, date, edit, over }: { kit: BetKit; answer: DayCards; cards: readonly GameCard[]; layout: BetsLayout } & Edit) {
  // GT-90: the notes bettracker has not taken yet, sent again now, when the tab comes back and on ⟳
  useEffect(() => {
    if (!edit) return;
    const again = () => sendWaiting();
    again();
    askedAgain.add(again);
    return () => void askedAgain.delete(again);
  }, [edit]);
  return (
    <div className="gb-game" data-testid="bets-game">
      {cards.map((c) => (
        <div key={c.key} className="gb-one" data-testid="game-bet" data-key={c.key}>
          <OneBet kit={kit} answer={answer} card={c} layout={layout} />
          {c.notes.map((n) => (
            <Notes key={`${n.of.kind}:${n.of.id}`} notes={n} date={date} edit={edit} over={over} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** GT-135: the picks planned on the game, under its bets: the same lines as in "Your bets" (../slate/CardBets.tsx). */
export function OneGamePlanned({ picks }: { picks: readonly PlannedPick[] }) {
  return (
    <div className="gb-planned-picks" data-testid="bets-planned-picks">
      {picks.map((p) => (
        <a key={p.id} href={BETS_PLANNED_URL} target="_blank" rel="noopener" draggable={false} title={PLANNED_TIP} data-testid="bets-planned-pick">
          <span className="gb-planned-tag">Planned</span>
          <span>{p.text}</span>
          {p.odds && <b>{p.odds}</b>}
          {p.over && <i>Not placed</i>}
        </a>
      ))}
    </div>
  );
}

/** One bet as the kit draws it, with "3/5" at the end of each of its rows. */
function OneBet({ kit, answer, card, layout }: { kit: BetKit; answer: DayCards; card: GameCard; layout: BetsLayout }) {
  const { BetCards } = kit;
  const box = useRef<HTMLDivElement>(null);
  const drawn = useMemo(() => <BetCards day={{ ...answer, cards: [card.card] }} look={layout} />, [BetCards, answer, card, layout]);
  /** Where each row's middle is (the kit draws the rows: the card's, then one per piece). */
  const [rows, setRows] = useState<readonly number[]>([]);
  const any = card.sure.some(Boolean);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !any) return;
    const measure = () => {
      const top = el.getBoundingClientRect();
      const z = top.height / (el.offsetHeight || 1) || 1;
      const next = [...el.querySelectorAll('[data-testid="bet-row"]')].map((r) => {
        const b = r.getBoundingClientRect();
        return Math.round((b.top + b.height / 2 - top.top) / z);
      });
      setRows((was) => (was.join() === next.join() ? was : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [any, drawn]);
  // as cards there are no rows: the card's own, or its pieces', beside its top
  const marks = rows.length === card.sure.length ? card.sure.map((text, i) => ({ text, y: rows[i]! })) : [{ text: card.sure[0] || card.sure.filter(Boolean).join(" · "), y: 14 }];
  return (
    <div ref={box} className="gb-one-bet">
      {drawn}
      {marks.map(
        (m, i) =>
          m.text && (
            <span key={i} className="gb-sure" style={{ top: m.y }} title={`How sure you were: ${m.text.replace("/", " out of ")}`} data-testid="bet-sure">
              {m.text}
            </span>
          ),
      )}
    </div>
  );
}

type Edit = { date: string; edit: boolean; over: boolean };

/** The bet's (or the piece's) notes. GT-90: a click on one types in it. */
export function Notes({ notes, date, edit, over }: { notes: BetNotes } & Edit) {
  const [pre, post] = [useUnsaved(noteKey(notes.of, "pre")), useUnsaved(noteKey(notes.of, "post"))];
  const slots = ([["pre", notes.pre, pre, edit], ["post", notes.post, post, edit && over]] as const).filter(([, n, u, write]) => write || n.text.trim() || u);
  if (!slots.length) return null;
  return (
    <div className="gb-notes" data-testid="bet-notes">
      {notes.about && <div className="gb-about">{notes.about}</div>}
      {slots.map(([slot, note, unsaved]) => (
        <OneNote key={slot} of={notes.of} slot={slot} note={note} unsaved={unsaved} date={date} edit={edit} />
      ))}
    </div>
  );
}

const TROUBLE: Partial<Record<Unsaved["state"], string>> = {
  waiting: "Not saved in bettracker yet. Trying again.",
  login: "Not saved in bettracker yet. Log in to bettracker first.",
  refused: "bettracker did not take this note. Your words are still here.",
  changed: "This note was changed in bettracker.",
};

function OneNote({ of, slot, note, unsaved, date, edit }: { of: NoteOwner; slot: Slot; note: Note; unsaved: Unsaved | undefined; date: string; edit: boolean }) {
  const editor = useEditor();
  const key = noteKey(of, slot);
  const [typing, setTyping] = useState(false);
  const changed = unsaved?.state === "changed";
  // bettracker's note, or what it has not taken yet
  const text = (unsaved && !changed ? unsaved.text : note.text).trim();
  const presses = useButtonPress(editor, (what) => {
    if (!edit) return;
    if (what === "write") {
      openNote(key, note);
      setTyping(true);
    } else dropTyped(key);
  });
  const close = () => setTyping(false);
  const after = slot === "post" && <b>After </b>;
  const mine = changed ? unsaved.text : unsaved?.mine;
  const trouble = unsaved && !typing && TROUBLE[unsaved.state];
  return (
    <div className="gb-note" data-testid={`bet-${slot}`} data-state={unsaved?.state} {...presses}>
      {edit && typing ? (
        <NoteField editor={editor} of={of} slot={slot} date={date} text={text} close={close} after={after} />
      ) : edit ? (
        <button type="button" data-do="write" className={text ? "gb-write" : "gb-write gb-none"} title="Click to write. It is saved in bettracker too." data-testid={`bet-${slot}-write`}>
          {text ? after : null}
          {text || (slot === "pre" ? "Write why" : "Write what happened")}
        </button>
      ) : (
        <>
          {after}
          {text}
        </>
      )}
      {mine && (
        <div className="gb-mine" data-testid="bet-note-mine">
          You wrote: {mine}
        </div>
      )}
      {trouble && (
        <div className="gb-trouble" data-testid="bet-note-trouble">
          {trouble}
          {changed && edit && (
            <button type="button" data-do="ok" className="gb-ok" title="Take away this line and what you wrote" data-testid="bet-note-ok">
              OK
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function NoteField({ editor, of, slot, date, text, close, after }: { editor: Editor; of: NoteOwner; slot: Slot; date: string; text: string; close: () => void; after: ReactNode }) {
  return (
    <>
      {after}
      <TypeField
        editor={editor}
        value={text}
        className="gb-type"
        placeholder={slot === "pre" ? "Write why" : "Write what happened"}
        testid={`bet-${slot}-field`}
        save={(v) => typeNote(of, slot, date, v)}
        close={close}
        over={() => noteTyped(of, slot)}
        // Enter on an empty line ends it; on any other it starts the next line
        enter={(v, at) => {
          const [a, b] = [v.slice(0, at.selectionStart), v.slice(at.selectionEnd)];
          return (!a || a.endsWith("\n")) && (!b || b.startsWith("\n")) ? doneTyping(editor, close) : false;
        }}
      />
    </>
  );
}
