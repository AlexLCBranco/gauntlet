// Pure, no DOM, no tldraw; tested in cups.test.ts. GT-155: the list LinkKit's bracket is filled in from, out of a football
// cup's knockout as FootyKit hands it over (its FK-149).

import type { FilledBracket, FilledMatch, FilledSlot, FilledTeam } from "../maps/linkkit";

// FootyKit's own shapes (its src/data/cupBracket.ts), the parts used here: the pinned copy is older than they are.
export interface CupTeam {
  readonly id: string;
  readonly name: string;
  readonly short: string;
}
export interface CupTie {
  /** Missing: not known yet. */
  readonly a?: CupTeam;
  readonly b?: CupTeam;
  readonly legs: readonly { readonly score?: readonly [number, number] }[];
  /** Goals [a, b] over the games played so far. */
  readonly score?: readonly [number, number];
  /** The shootout [a, b]. */
  readonly pens?: readonly [number, number];
  /** The id of the team that went through. */
  readonly winner?: string;
}
export interface CupRound {
  readonly name: string;
  /** Games a tie is played over. */
  readonly legs: 1 | 2;
  /** Every place of the round: tie `j` comes after `2j` and `2j + 1` of the round before, or after `j` where that one has as many. */
  readonly ties: readonly CupTie[];
}
export interface CupBracket {
  readonly comp: string;
  readonly name: string;
  readonly season: string;
  readonly rounds: readonly CupRound[];
}

export const cupTitle = (cup: Pick<CupBracket, "name" | "season">): string => `${cup.name} ${cup.season}`.trim();

/** Whether any team is known: without one there is nothing to play. */
export const hasTeams = (cup: CupBracket): boolean => cup.rounds.some((r) => r.ties.some((t) => t.a || t.b));

const NOT_DRAWN = "Who plays whom here is not known yet. The real games can be different.";

/** What happened in a tie, the winner first. */
function resultOf(t: CupTie, winner: string | undefined, legs: 1 | 2): string | undefined {
  if (!t.a || !t.b || !t.score) return undefined;
  const first = winner === t.b.id ? 1 : 0;
  const [one, two] = first ? [t.b.short, t.a.short] : [t.a.short, t.b.short];
  const of = (s: readonly [number, number]) => `${s[first]}-${s[1 - first]}`;
  const over = legs === 2 ? " over two games" : "";
  if (!winner) return legs === 2 && t.legs.filter((l) => l.score).length === 1 ? `After the first of two games: ${one} ${of(t.score)} ${two}` : `${one} ${of(t.score)} ${two}${over}`;
  if (t.pens) return `${one} beat ${two} ${of(t.pens)} on penalties, after ${of(t.score)}${over}`;
  // level or behind and through all the same (an old away-goals rule, a game given to a team)
  return t.score[first]! > t.score[1 - first]! ? `${one} beat ${two} ${of(t.score)}${over}` : `${one} went on, after ${of(t.score)}${over}`;
}

/**
 * The cup up to its final, the ties already played filled in. Made from the final back, so that each tie leads somewhere:
 * a side whose team is known comes from the tie that team was in, or starts there; one not known comes from the tie at
 * its place, which is only a guess where the draw is still to be made (its hover says so).
 */
export function footballCupList(cup: CupBracket): FilledBracket {
  const teams: FilledTeam[] = [];
  const rounds: FilledMatch[][] = cup.rounds.map(() => []);
  const key = (r: number, j: number) => `${r}-${j}`;
  const add = (r: number, j: number, wentOn: string | undefined) => {
    const tie = cup.rounds[r]!.ties[j]!;
    const before = cup.rounds[r - 1]?.ties;
    const places = !before ? [] : before.length === cup.rounds[r]!.ties.length ? [j] : [2 * j, 2 * j + 1];
    const left = new Set(places.filter((p) => before![p]));
    const sides = [tie.a, tie.b];
    const from = sides.map((team) => {
      const p = team && [...left].find((x) => [before![x]!.a?.id, before![x]!.b?.id].includes(team.id));
      if (p !== undefined) left.delete(p);
      return p;
    });
    const slots = sides.map((team, side): FilledSlot => {
      let p = from[side];
      if (p === undefined && !team) {
        // the best teams on top, where they wait a round for the others
        p = places.length === 1 && side === 0 && !sides[1] ? undefined : left.has(places[side]!) ? places[side] : [...left][0];
        if (p !== undefined) left.delete(p);
      }
      if (p !== undefined) {
        add(r - 1, p, team?.id);
        return { winnerOf: key(r - 1, p) };
      }
      const id = team?.id ?? `${key(r, j)}-${side}`;
      teams.push({ key: id, name: team?.short ?? "" });
      return { team: id };
    }) as [FilledSlot, FilledSlot];
    // in the next round already: it went through, whatever is missing here
    const winner = tie.a && tie.b ? (wentOn ?? tie.winner) : undefined;
    const guess = r > 0 && (!tie.a || !tie.b) && cup.rounds[r]!.ties.length > 1;
    const hover = guess ? NOT_DRAWN : resultOf(tie, winner, cup.rounds[r]!.legs);
    rounds[r]!.push({ key: key(r, j), slots, ...(winner ? { winner } : {}), ...(hover ? { hover } : {}) });
  };
  add(cup.rounds.length - 1, 0, undefined);
  return { name: cupTitle(cup), teams, rounds: rounds.flatMap((matches, i) => (matches.length ? [{ name: cup.rounds[i]!.name, matches }] : [])) };
}
