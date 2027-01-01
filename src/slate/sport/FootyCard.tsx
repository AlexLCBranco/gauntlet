import { useEffect, useMemo, useRef } from "react";

import { cardLines } from "../../bets/gameBets";
import { matchInfo } from "../../games/matchBoards";
import { useMatchBets } from "../CardBets";
import { SLATE_TIME_ZONE } from "../today";
import type { FootyGrid } from "./footyGrid";
import type { FootyKit } from "./footyKit";
import { openNote } from "./footyNotes";
import type { FootyData, NotesStore } from "./footyPinned";

// GT-165 (owner, 2026-12-31): a football match on a Combined Slate is footykit's small card again, the one of the
// Football Slate (between 2026-12-29 and then it was a line: GT-151). Always the card without its note box, whatever
// the Slate's "Show notes" says (that switch is the NBA cards'): footykit then draws on it the eyes, the note in one
// line, and the owner's bets given here (its FK-163). A click on that line opens the note box on the card, footykit's own.
// A match with no note has no such line: "Write a note" in its right-click menu opens the box (`write`).

const NO_NAMES: readonly string[] = [];

type Props = {
  kit: FootyKit;
  data: FootyData;
  id: string;
  store: NotesStore;
  size: FootyGrid;
  /** The Slate's day. */
  date: string;
  teamLink: (teamId: string, day: string) => string;
  /** This match's score is hidden: how its bets came out is too. */
  secret: boolean;
  /** When another game of a bet starts, in words. */
  start: (gameId: string) => string;
  /** Its note is being written (a new object each time it is asked for). */
  write: object | undefined;
  /** …and is left. */
  onWritten: () => void;
};

export function FootyCard({ kit, data, id, store, size, date, teamLink, secret, start, write, onWritten }: Props) {
  const { SlateMatchCard } = kit;
  const root = useRef<HTMLDivElement>(null);
  const names = useMemo(() => matchInfo(data.snap, id)?.names ?? NO_NAMES, [data, id]);
  const { lines } = useMatchBets(date, names);
  const bets = useMemo(() => cardLines(lines, start, secret), [lines, start, secret]);

  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (!write) return;
    clearTimeout(leaving.current);
    // after the whiteboard's own handling of the press (it takes the focus back to its canvas)
    const t = setTimeout(() => openNote(root.current?.querySelector<HTMLElement>('.fk-gnote [data-testid="note-text"]') ?? null));
    return () => clearTimeout(t);
  }, [write]);
  useEffect(() => () => clearTimeout(leaving.current), []);
  // Not while its marks menu is open, nor when the browser's window lost the focus.
  const left = () => {
    clearTimeout(leaving.current);
    leaving.current = setTimeout(() => {
      if (!document.hasFocus() || root.current?.querySelector(".fk-card-note")?.contains(document.activeElement)) return;
      if (document.querySelector('[data-testid="marks-menu"]')) return left();
      onWritten();
    }, 200);
  };

  return (
    <div ref={root} className="gs-sport-zoom" data-gs-zoom={size.zoom} style={{ zoom: size.zoom }} onBlur={write && left}>
      <SlateMatchCard data={data} matchId={id} timeZone={SLATE_TIME_ZONE} teamLink={teamLink} live notes={write ? store : undefined} width={size.card} bets={bets} />
    </div>
  );
}
