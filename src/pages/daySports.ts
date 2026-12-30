// Pure; tested in daySports.test.ts (what asks for it: daySportsLive.ts).
//
// GT-162: which sports play on a day: a day's board has one button for each. NBA and football from the two files their
// Slates are drawn from, by the Slates' own day rules; tennis from TennisKit on this PC, for the one day asked.

import { matchDay, type Snap } from "../games/matchBoards";

/** In the order of the buttons. */
export const SPORTS = ["nba", "football", "tennis"] as const;
export type Sport = (typeof SPORTS)[number];
export const SPORT_NAMES: Readonly<Record<Sport, string>> = { nba: "NBA", football: "Football", tennis: "Tennis" };
export const isSport = (v: unknown): v is Sport => (SPORTS as readonly unknown[]).includes(v);

const sorted = (days: Iterable<string>) => [...new Set(days)].sort();

/** calendarkit's Slate shows neither the preseason (ids 001…) nor the All-Star game (003…). */
const NOT_SHOWN = /^00[13]/;
/** The days with an NBA game, from calendarkit's schedule file. */
export function nbaDays(schedule: unknown): string[] {
  const dates = (schedule as { leagueSchedule?: { gameDates?: { games?: { gameId?: string; gameDateEst?: string }[] }[] } } | null)?.leagueSchedule?.gameDates ?? [];
  return sorted(dates.flatMap((d) => (d.games ?? []).flatMap((g) => (g.gameDateEst && !NOT_SHOWN.test(g.gameId ?? "") ? [g.gameDateEst.slice(0, 10)] : []))));
}

/** The days with a football match on the Slate: one of a club footykit follows (its `clubs`). */
export function footballDays(snap: Pick<Snap, "matches"> & { readonly clubs?: readonly { readonly id: string }[] }): string[] {
  const followed = new Set((snap.clubs ?? []).map((c) => c.id));
  const shown = snap.matches.filter((m) => followed.has(m.h) || followed.has(m.a));
  // one kick-off time, many matches: its day is worked out once
  const days = new Map(shown.map((m) => [`${m.t} ${m.tbd ?? ""}`, m]));
  return sorted([...days.values()].map(matchDay));
}

/** Whether TennisKit has a match on the day, from its answer for that day. */
export const hasTennis = (answer: unknown): boolean => {
  const { matches } = (answer ?? {}) as { matches?: unknown };
  return Array.isArray(matches) && matches.length > 0;
};

/** What this browser knows of the sports' days. */
export interface SportDays {
  readonly nba?: readonly string[];
  readonly football?: readonly string[];
  /** Only the days asked for. */
  readonly tennis?: Readonly<Record<string, boolean>>;
}
/** The sports of a day, in the buttons' order. */
export const sportsOn = (known: SportDays, day: string): Sport[] =>
  SPORTS.filter((s) => (s === "tennis" ? known.tennis?.[day] === true : !!known[s]?.includes(day)));
