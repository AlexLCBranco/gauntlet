import { useLayoutEffect, useMemo, useRef, useState } from "react";

import type { BetKit } from "./betKit";
import type { DayCards } from "./betsDay";
import type { BetsLayout } from "./BetsShape";
import type { BetNotes, GameCard, Note, Slot } from "./gameNotes";

// GT-89: the Bets widget showing one game's bets only: each bet drawn by bettracker's kit as before, one after the
// other, with its notes in full under it (nothing to open, no scroll bar) and how sure he was at the end of its row.

export function OneGameBets({ kit, answer, cards, layout }: { kit: BetKit; answer: DayCards; cards: readonly GameCard[]; layout: BetsLayout }) {
  return (
    <div className="gb-game" data-testid="bets-game">
      {cards.map((c) => (
        <div key={c.key} className="gb-one" data-testid="game-bet" data-key={c.key}>
          <OneBet kit={kit} answer={answer} card={c} layout={layout} />
          {c.notes.map((n) => (
            <Notes key={`${n.of.kind}:${n.of.id}`} notes={n} />
          ))}
        </div>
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

function Notes({ notes }: { notes: BetNotes }) {
  if (!notes.pre.text.trim() && !notes.post.text.trim()) return null;
  return (
    <div className="gb-notes" data-testid="bet-notes">
      {notes.about && <div className="gb-about">{notes.about}</div>}
      <OneNote slot="pre" note={notes.pre} />
      <OneNote slot="post" note={notes.post} />
    </div>
  );
}

function OneNote({ slot, note }: { slot: Slot; note: Note }) {
  const text = note.text.trim();
  if (!text) return null;
  return (
    <div className="gb-note" data-testid={`bet-${slot}`}>
      {slot === "post" && <b>After </b>}
      {text}
    </div>
  );
}
