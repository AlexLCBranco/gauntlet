import { obj, onMatch, pairsOf, str } from "./gameBets";

// Pure; tested in gameNotes.test.ts. GT-89: the Bets widget on a game's board: only the bets on that game, each with
// what the owner wrote before and after it and how sure he was (bettracker BT-157, BT-158: its src/lib/cardNotes.ts).

export type Slot = "pre" | "post";
export interface Note {
  readonly text: string;
  /** bettracker's mark of the note as it is now: sent back with a save. */
  readonly stamp: string;
}
export interface NoteOwner {
  readonly kind: string;
  readonly id: string;
}
/** The notes of one bet, or of a dutch as a whole. */
export interface BetNotes {
  /** Whose they are, as bettracker gave it. */
  readonly of: NoteOwner;
  /** The piece they are about, on a card with more than one with notes of its own (a rollover); "" = the whole card. */
  readonly about: string;
  readonly pre: Note;
  readonly post: Note;
}
export interface GameCard {
  /** bettracker's card, for its kit to draw. */
  readonly card: unknown;
  readonly key: string;
  /** How sure he was, "3/5", for each row the kit draws (the card's, then one per piece); "" = not said. */
  readonly sure: readonly string[];
  readonly notes: readonly BetNotes[];
}

/** The one NBA game this text names ("Knicks @ Cavaliers"), as a key; "" when it names none, or several. */
export function gameKey(game: string): string {
  const pairs = pairsOf(game);
  return pairs.size === 1 ? [...pairs][0]! : "";
}

const noteOf = (v: unknown): Note | null => {
  const n = obj(v);
  return typeof n.text === "string" && typeof n.stamp === "string" ? { text: n.text, stamp: n.stamp } : null;
};
export function notesOf(v: unknown, about = ""): BetNotes[] {
  const n = obj(v);
  const of = obj(n.of);
  const [pre, post] = [noteOf(n.pre), noteOf(n.post)];
  return pre && post && str(of.kind) && str(of.id) ? [{ of: { kind: str(of.kind), id: str(of.id) }, about, pre, post }] : [];
}
const sureOf = (v: unknown) => {
  const c = obj(v).confidence;
  return typeof c === "number" && c >= 1 && c <= 5 ? `${c}/5` : "";
};

/** GT-90: the day's cards with this one note saying something else, wherever it stands (a card's, or a piece's). */
export function withNote(cards: readonly unknown[], of: NoteOwner, slot: Slot, note: Note): unknown[] {
  const at = (v: unknown): unknown => {
    const n = obj(obj(v).notes);
    const o = obj(n.of);
    return o.kind === of.kind && o.id === of.id ? { ...obj(v), notes: { ...n, [slot]: note } } : v;
  };
  return cards.map((c) => {
    const card = at(c);
    const lines = obj(card).lines;
    return Array.isArray(lines) ? { ...obj(card), lines: lines.map(at) } : card;
  });
}

/** The day's cards on this game, matched as "Your bets" in the game bar matches them (gameBets.ts), in their order. GT-145: `names`, a football match's teams instead. */
export function cardsOnGame(cards: readonly unknown[], game: string, names?: readonly string[]): GameCard[] {
  const pair = gameKey(game);
  const on = names ? onMatch(names) : (text: string) => pairsOf(text).has(pair);
  if (!names && !pair) return [];
  return cards.flatMap((card) => {
    const c = obj(card);
    if (!str(c.key) || !on(str(c.game))) return [];
    const pieces = Array.isArray(c.lines) ? c.lines.map(obj) : [];
    // a rollover or a ladder: the notes are its pieces', and only the ones on this game are about it
    const here = pieces.filter((l) => on(str(l.game)));
    const notes = c.notes ? notesOf(c.notes) : (here.length ? here : pieces).flatMap((l) => notesOf(l.notes, pieces.length > 1 ? str(l.text) : ""));
    return [{ card, key: str(c.key), sure: [c, ...pieces].map(sureOf), notes }];
  });
}
