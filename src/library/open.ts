// Pure, no DOM, no tldraw; tested in open.test.ts.
//
// GT-32 step 2: a saved board opens alive: its widgets show the live boards,
// maps and nights. An NBA Slate shows its day with what is known now (final
// scores); only when the live schedule no longer has that day (or can't be
// read) does it draw from what the copy holds (its `slate` bundle).

import type { SlateBundle } from "../archive/format";

type RawSchedule = { leagueSchedule?: { gameDates?: { games?: { gameDateEst?: string }[] }[] } };

/** The days a schedule snapshot has games on ("2026-12-08"). */
export function daysWithGames(schedule: unknown): Set<string> {
  const days = new Set<string>();
  for (const d of (schedule as RawSchedule | null)?.leagueSchedule?.gameDates ?? []) for (const g of d.games ?? []) if (g.gameDateEst) days.add(String(g.gameDateEst).slice(0, 10));
  return days;
}

interface ShapeLike {
  readonly type: string;
  readonly props: unknown;
  readonly meta: unknown;
}

/**
 * The copy's shapes, each NBA Slate (`slateType`) whose day the live
 * schedule lacks, and the copy's bundle has, marked to draw from the bundle
 * (`bundleKey`, the same mark an opened GT-10 file uses). `live` is the live
 * schedule, or null when it could not be read.
 */
export function withSlateFallback<T extends ShapeLike>(shapes: readonly T[], slateType: string, copy: SlateBundle | null, live: unknown, bundleKey: string, savedAt: string): T[] {
  if (!copy) return [...shapes];
  const liveDays = live === null ? new Set<string>() : daysWithGames(live);
  const copyDays = daysWithGames(copy.schedule);
  return shapes.map((s) => {
    if (s.type !== slateType) return s;
    const meta = (s.meta ?? {}) as Record<string, unknown>;
    if (meta.frozen) return s;
    const date = (s.props as { date?: string }).date;
    if (!date || liveDays.has(date) || !copyDays.has(date)) return s;
    return { ...s, meta: { ...meta, frozen: { kind: "slate", savedAt, bundle: bundleKey } } };
  });
}
