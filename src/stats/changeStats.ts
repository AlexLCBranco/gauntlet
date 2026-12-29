import type { TLShapeId } from "tldraw";

import type { Box } from "../pages/sheet";
import { DEFAULT_STATS, STAT_LABELS, teamOf, type OutPlayer, type StatsKind, type StatsQuestion } from "./espn";

// GT-125: "Change" on a stats card: the Stats window filled in from the card's question, and back. Pure but for the two
// small notes at the end; tested in changeStats.test.ts.

/** What the Stats window holds. */
export interface StatsFields {
  readonly kind: StatsKind;
  readonly player: { readonly espn: string; readonly name: string } | null;
  readonly team: string;
  readonly out: readonly OutPlayer[];
  readonly opp: string;
  /** The "How many games?" box, as typed. */
  readonly last: string;
  /** "All games this season"; null = nobody touched it. */
  readonly all: boolean | null;
  readonly stats: readonly string[];
}

export const EMPTY_FIELDS: StatsFields = { kind: "player", player: null, team: "", out: [], opp: "", last: "5", all: null, stats: DEFAULT_STATS };

/** The window filled in with a card's question; what an old card's question cannot tell is left empty. */
export function fieldsOf(q: StatsQuestion): StatsFields {
  const kind = q.kind ?? "player";
  return {
    kind,
    player: kind === "player" && q.espn ? { espn: q.espn, name: q.player } : null,
    team: kind !== "player" && teamOf(q.team ?? "") ? q.team! : "",
    out: q.out ?? [],
    opp: teamOf(q.opp) ? q.opp : "",
    last: q.last > 0 ? String(q.last) : EMPTY_FIELDS.last,
    all: q.last === 0,
    stats: q.stats,
  };
}

/** The numbers ticked, in the picker's order (`labels`: all it offers); a card with an order of its own keeps it, new
    ones at its end. */
export function orderStats(picked: readonly string[], card: readonly string[] = [], labels: readonly string[] = STAT_LABELS): string[] {
  const usual = labels.filter((l) => picked.includes(l));
  const had = card.filter((l) => labels.includes(l));
  const own = labels.filter((l) => had.includes(l));
  if (own.every((l, i) => l === had[i])) return usual;
  const kept = had.filter((l) => picked.includes(l));
  return [...kept, ...usual.filter((l) => !kept.includes(l))];
}

/** Which games a question is about, whatever numbers are shown of them: the same = no need to ask ESPN again. */
export const gamesKey = (q: Omit<StatsQuestion, "stats" | "statmuse" | "player">) =>
  JSON.stringify([q.kind ?? "player", q.team ?? "", (q.out ?? []).map((o) => o.espn), q.espn, q.opp, q.last]);

const GAP = 16;

/** Where a card of size `size` goes beside `card`: right, left, under or over it, the first that is whole inside one of
    `areas` (tried in turn). No room anywhere: to its right. */
export function besideSpot(card: Box, size: { w: number; h: number }, areas: readonly Box[]): { x: number; y: number } {
  const spots = [
    { x: card.x + card.w + GAP, y: card.y },
    { x: card.x - GAP - size.w, y: card.y },
    { x: card.x, y: card.y + card.h + GAP },
    { x: card.x, y: card.y - GAP - size.h },
  ];
  for (const a of areas)
    for (const s of spots) if (s.x >= a.x && s.y >= a.y && s.x + size.w <= a.x + a.w && s.y + size.h <= a.y + a.h) return s;
  return spots[0]!;
}

/** New cards made from another one: which. Its size is known only once drawn, so StatsWidget.tsx puts it beside then. */
export const madeFrom = new Map<TLShapeId, TLShapeId>();

let open: ((id: TLShapeId) => void) | null = null;
/** The whiteboard says how to open the window (Whiteboard.tsx): a card is also drawn where there are no windows. */
export const onChangeStats = (fn: (id: TLShapeId) => void) => void (open = fn);
export const changeStats = (id: TLShapeId) => open?.(id);
