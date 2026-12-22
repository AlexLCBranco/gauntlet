import { nickname, type Line } from "./rosters";

// Pure; tested in links.test.ts. GT-82: where the Rosters widget's links go. Both apps take these addresses already
// (read 2026-12-22): statmuse-builder src/domain/url.ts (every box has a name in the address; a team's nickname in the
// Player box makes a team question, query.ts playerBoxTeam), rotationkit src/app/route.ts (a player by full name).

const STATMUSE = "https://statmuse-builder.vercel.app/";
const ROTATIONS_PLAYER = "https://rotationkit.vercel.app/player";

/** The most names StatMuse builder takes in one box (its query.ts MAX_NAMES). */
export const MAX_WITHOUT = 3;
/** Its PERIOD_OPTIONS (options.ts) values for a season. */
export const SEASONS = [
  { value: "this season", label: "This season" },
  { value: "last season", label: "Last season" },
] as const;
export type Season = (typeof SEASONS)[number]["value"];

const address = (base: string, pairs: readonly (readonly [string, string])[]) => `${base}?${pairs.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;

/** StatMuse builder's page about a player or a team, "without" some players. */
export const statmuseUrl = (who: string, without: readonly string[] = [], season?: Season) =>
  address(STATMUSE, [["player", who], ...without.map((n) => ["without", n] as const), ...(season ? [["period", season] as const] : [])]);
export const rotationsUrl = (full: string) => address(ROTATIONS_PLAYER, [["name", full]]);

/** "Brunson", "Brunson and Hart", "Brunson, Hart and Towns". */
export const andList = (names: readonly string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

const byMinutes = (lines: readonly Line[]) => [...lines].sort((a, b) => b.min - a.min);
/** A team's players who are Out or may not play, most minutes first. */
export const missing = (lines: readonly Line[]) => byMinutes(lines.filter((l) => l.status));
/** Those ticked at first in "Stats without…": whoever is Out, at most three, most minutes first. */
export const tickedFirst = (lines: readonly Line[]) => byMinutes(lines.filter((l) => l.status === "out")).slice(0, MAX_WITHOUT);

export interface MenuLink {
  readonly id: "statmuse" | "rotations" | "without";
  readonly label: string;
  readonly url: string;
}
/** What a click on a player's name offers. */
export function playerLinks(line: Line, team: string, lines: readonly Line[]): MenuLink[] {
  const links: MenuLink[] = [
    { id: "statmuse", label: "StatMuse builder", url: statmuseUrl(line.full) },
    { id: "rotations", label: "Hoop Rotations", url: rotationsUrl(line.full) },
  ];
  const out = tickedFirst(lines);
  if (line.status) links.push({ id: "without", label: `${nickname(team)} without ${line.name}`, url: statmuseUrl(nickname(team), [line.full]) });
  else if (out.length) links.push({ id: "without", label: `${line.name} without ${andList(out.map((l) => l.name))}`, url: statmuseUrl(line.full, out.map((l) => l.full)) });
  return links;
}
