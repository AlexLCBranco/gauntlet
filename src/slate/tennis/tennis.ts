// Pure, no DOM; tested in tennis.test.ts. GT-156: the Tennis Slate's ticks, and where a match leads in TennisKit.
import { KIT_SITES } from "../manifest";

const SITE = KIT_SITES.slatekit;

export const isTicked = (picked: readonly string[], id: string) => !picked.length || picked.includes(id);

/**
 * The ticks after a click on `id`, on a day with the tournaments `day`. No ticks kept = all of them, so ticking the last
 * one missing gives none. Null: nothing changes (the last tick of the day stays, or nothing would show).
 */
export function tick(picked: readonly string[], day: readonly string[], id: string): string[] | null {
  if (!isTicked(picked, id)) {
    const next = [...picked, id];
    return day.every((d) => next.includes(d)) ? [] : next;
  }
  const next = (picked.length ? picked : day).filter((d) => d !== id);
  return next.some((d) => day.includes(d)) ? next : null;
}

export interface MatchLink {
  /** "Jannik Sinner v Carlos Alcaraz" */
  readonly names: string;
  /** The match on TennisKit's Slate. */
  readonly open: string;
  /** Its draw there, when TennisKit has it. */
  readonly draw: string | null;
}

const page = (q: Record<string, string>) => `${SITE}/?${new URLSearchParams(q)}`;

/** Where each match of a day leads, from the day as TennisKit gives it (its src/app/kitDay.ts); what can't be read is left out. */
export function matchLinks(raw: unknown, day: string): Map<string, MatchLink> {
  const out = new Map<string, MatchLink>();
  const { matches, draws } = (raw ?? {}) as { matches?: unknown; draws?: unknown };
  const known = new Set(Array.isArray(draws) ? draws : []);
  for (const m of Array.isArray(matches) ? matches : []) {
    const { id, tournamentId, draw, sides } = (m ?? {}) as { id?: unknown; tournamentId?: unknown; draw?: unknown; sides?: { players?: { name?: string | null }[] }[] };
    if (typeof id !== "string") continue;
    const side = (i: number) => (sides?.[i]?.players ?? []).map((p) => p.name ?? "Player not known").join(" and ") || "Player not known";
    out.set(id, {
      names: `${side(0)} v ${side(1)}`,
      open: page({ page: "slate", day, at: `match:${id}` }),
      draw: typeof draw === "string" && typeof tournamentId === "string" && known.has(`${tournamentId} ${draw}`) ? page({ page: "draws", tournament: tournamentId, draw }) : null,
    });
  }
  return out;
}

export const dayUrl = (day: string) => `${SITE}/kit/slate/${day}.json`;
