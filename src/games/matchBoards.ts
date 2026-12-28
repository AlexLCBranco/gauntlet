import { slateDayOf, slateToday } from "../slate/today";
import type { GameBoard } from "./gameBoards";

// GT-145: what a football match's board needs to know of it, from footykit's own data (its snapshot, the one its Slate
// is drawn from). Pure, but for `loadSnap` and `dayScores`; tested in matchBoards.test.ts. Nothing of footykit is
// imported: the whiteboard's start reads this file.

export const SNAP_URL = "/football/data/snapshot.json";

/** footykit's data, as much of it as is read here (its src/data/snapshot.ts). */
export interface SnapMatch {
  readonly id: string;
  /** The kick-off (ISO). */
  readonly t: string;
  /** Its time is not decided yet (the date holds). */
  readonly tbd?: 1;
  readonly c: string;
  /** "pre", "in" (being played), "post" (over), or called off. */
  readonly st: string;
  readonly h: string;
  readonly a: string;
  readonly hs?: number;
  readonly as?: number;
}
interface SnapTeam {
  readonly name: string;
  readonly short?: string;
  readonly abbr?: string;
}
export interface Snap {
  readonly teams: Readonly<Record<string, SnapTeam>>;
  readonly comps: Readonly<Record<string, { readonly name: string }>>;
  readonly matches: readonly SnapMatch[];
}

const byId = new WeakMap<Snap, Map<string, SnapMatch>>();
/** A match by footykit's id. */
export function matchOf(snap: Snap, id: string): SnapMatch | undefined {
  let all = byId.get(snap);
  if (!all) byId.set(snap, (all = new Map(snap.matches.map((m) => [m.id, m]))));
  return all.get(id);
}

/** The Slate's day of a match: footykit's rule (its src/slate/matches.ts, matchSlateDay). */
export const matchDay = (m: Pick<SnapMatch, "t" | "tbd">): string => (m.tbd ? slateToday(Date.parse(m.t)) : slateDayOf(Date.parse(m.t)));

const nameOf = (t: SnapTeam | undefined) => t?.short || t?.name || "TBD";

/** What a match's board is called, and every way its teams are written (null: footykit does not have the match). */
export function matchInfo(snap: Snap, id: string): Omit<GameBoard, "made"> | null {
  const m = matchOf(snap, id);
  if (!m) return null;
  const teams = [snap.teams[m.h], snap.teams[m.a]];
  const names = [...new Set(teams.flatMap((t) => [t?.name, t?.short, t?.abbr]).filter((n): n is string => !!n))];
  return { home: nameOf(teams[0]), away: nameOf(teams[1]), day: matchDay(m), football: true, names };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** The first page a search of one site finds: bettracker's way to a match on Sofascore and FotMob (neither can be addressed by its teams). */
const firstOn = (site: string, words: string) => `https://duckduckgo.com/?q=${encodeURIComponent(`!ducky site:${site} ${words}`).replace(/%20/g, "+")}`;

/** The match on other sites, and its day in footykit. */
export function matchLinks(snap: Snap, id: string): { id: string; label: string; href: string }[] {
  const m = matchOf(snap, id);
  if (!m) return [];
  const day = matchDay(m);
  const [y, mo, d] = day.split("-");
  const words = `${snap.teams[m.h]?.name ?? ""} ${snap.teams[m.a]?.name ?? ""} ${MONTHS[Number(mo) - 1]} ${Number(d)} ${y}`;
  return [
    { id: "sofascore", label: "Sofascore", href: firstOn("sofascore.com", words) },
    { id: "fotmob", label: "FotMob", href: firstOn("fotmob.com", words) },
    { id: "footykit", label: "FootyKit", href: `/football/?day=${day}` },
  ];
}

/** footykit's data, asked for when a board has to be named without its Slate (a link to a match). */
export async function loadSnap(): Promise<Snap | null> {
  const res = await fetch(SNAP_URL);
  return res.ok ? ((await res.json()) as Snap) : null;
}

const eastern = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
/** The dates footykit's live scores are asked by (US Eastern, "20261121") for these matches. */
export const scoreDates = (matches: readonly Pick<SnapMatch, "t">[]): string[] => [...new Set(matches.map((m) => eastern.format(Date.parse(m.t)).replace(/-/g, "")))].sort();

/** The scores as they are now of the matches of these dates (scoreDates), by id; a date that does not answer is left out. */
export async function dayScores(dates: readonly string[]): Promise<Map<string, SnapMatch>> {
  const out = new Map<string, SnapMatch>();
  await Promise.all(
    dates.map(async (date) => {
      try {
        const res = await fetch(`/football/api/day?date=${date}`);
        if (!res.ok) return;
        for (const m of ((await res.json()) as { matches?: SnapMatch[] }).matches ?? []) out.set(m.id, m);
      } catch {
        // the list keeps the scores it has
      }
    }),
  );
  return out;
}

/** A match's score, home first; null: not started, not known, or `hidden`. `over`: false while it is being played. */
export function matchScore(m: Pick<SnapMatch, "st" | "hs" | "as">, hidden: boolean): { home: number; away: number; over: boolean } | null {
  if (hidden || (m.st !== "in" && m.st !== "post") || typeof m.hs !== "number" || typeof m.as !== "number") return null;
  return { home: m.hs, away: m.as, over: m.st === "post" };
}
