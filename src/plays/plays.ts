// Pure, no tldraw, no fetch; tested in plays.test.ts. GT-92: what the Play check widget keeps and counts, from the
// site's short copy of ESPN's plays (api/_lib/plays.js).

export type Stat = "ast" | "reb" | "stl" | "blk";
export const STATS: readonly { readonly id: Stat; readonly label: string; readonly one: string }[] = [
  { id: "ast", label: "Assists", one: "assist" },
  { id: "reb", label: "Rebounds", one: "rebound" },
  { id: "stl", label: "Steals", one: "steal" },
  { id: "blk", label: "Blocks", one: "block" },
];

export interface GamePlayer {
  /** ESPN's player id. */
  readonly id: string;
  /** "Harden". */
  readonly name: string;
  readonly full: string;
  /** His numbers in the box score. */
  readonly n: Readonly<Record<Stat, number>>;
}
export interface GameTeam {
  /** ESPN's short name ("NY"). */
  readonly team: string;
  readonly players: readonly GamePlayer[];
}
export interface GamePlay {
  readonly id: string;
  readonly stat: Stat;
  /** The player it counted for. */
  readonly who: string;
  /** 1 to 4, then 5 for the first overtime. */
  readonly q: number;
  /** The game clock ("11:26"). */
  readonly clock: string;
  /** The real time it happened (ms); 0 = ESPN gave none. */
  readonly at: number;
  /** "Mobley 3-pointer, 24 ft". */
  readonly what: string;
}
export interface GamePlays {
  readonly api: 1;
  readonly stamp: string;
  /** ESPN's id of the game. */
  readonly event: string;
  /** "off": put off or called off. */
  readonly state: "before" | "live" | "final" | "off";
  readonly tip: number;
  /** When ESPN was read (ms, the server's clock). */
  readonly read: number;
  readonly away: GameTeam;
  readonly home: GameTeam;
  readonly plays: readonly GamePlay[];
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null;
const strings = (o: Obj, ...keys: string[]) => keys.every((k) => typeof o[k] === "string");
const numbers = (o: Obj, ...keys: string[]) => keys.every((k) => typeof o[k] === "number");
const isStat = (v: unknown): v is Stat => STATS.some((s) => s.id === v);
const isTeam = (v: unknown) => isObj(v) && strings(v, "team") && Array.isArray(v.players) && v.players.every((p) => isObj(p) && strings(p, "id", "name", "full") && isObj(p.n) && numbers(p.n, "ast", "reb", "stl", "blk"));

/** "2026-12-21/NY/CLE": the game's day (the NBA's) and ESPN's short names of the teams. */
export const playsKey = (day: string, away: string, home: string) => `${day}/${away}/${home}`;
export const isPlaysKey = (key: string) => /^\d{4}-\d{2}-\d{2}\/[A-Z]{2,4}\/[A-Z]{2,4}$/.test(key);

/** The site's answer when it is that game's plays, else null. */
export function usablePlays(v: unknown, key: string): GamePlays | null {
  if (!isObj(v) || v.api !== 1 || !strings(v, "stamp", "event") || !numbers(v, "tip", "read") || !["before", "live", "final", "off"].includes(v.state as string) || !isTeam(v.away) || !isTeam(v.home)) return null;
  const a = v as unknown as GamePlays;
  const [, away, home] = key.split("/");
  if (a.away.team !== away || a.home.team !== home) return null;
  return Array.isArray(v.plays) && v.plays.every((p) => isObj(p) && strings(p, "id", "who", "clock", "what") && numbers(p, "q", "at") && isStat(p.stat)) ? a : null;
}

// ---- What a widget keeps ----

export type Mark = "" | "good" | "shaky";
export interface PlayLine {
  readonly id: string;
  readonly q: number;
  readonly clock: string;
  readonly at: number;
  readonly what: string;
  readonly mark: Mark;
  /** It was on the list and ESPN has it no more. */
  readonly gone: boolean;
}
/** One player's plays of one stat, in ESPN's order. */
export interface PlayList {
  /** When ESPN was read for it. */
  readonly read: number;
  /** The game was over then: it is not read again. */
  readonly final: boolean;
  /** His number in the box score. */
  readonly box: number;
  readonly lines: readonly PlayLine[];
}
export const listKey = (player: string, stat: string) => `${player}:${stat}`;

/**
 * The lines with ESPN's list of now. A play is the same one when it says the same (ESPN may number its plays anew when
 * one is put in or taken out), or has the same number in the same quarter (its words or clock were put right). It keeps
 * its mark. One that is not there any more stays where it was, as gone.
 */
export function mergeLines(was: readonly PlayLine[], now: readonly GamePlay[]): PlayLine[] {
  const pair = new Map<GamePlay, PlayLine>();
  const used = new Set<PlayLine>();
  const match = (same: (l: PlayLine, p: GamePlay) => boolean) => {
    for (const p of now) {
      if (pair.has(p)) continue;
      const l = was.find((x) => !used.has(x) && same(x, p));
      if (!l) continue;
      used.add(l);
      pair.set(p, l);
    }
  };
  const says = (l: PlayLine, p: GamePlay) => l.q === p.q && l.clock === p.clock && l.what === p.what;
  match((l, p) => l.id === p.id && says(l, p));
  match(says);
  match((l, p) => l.id === p.id && l.q === p.q);

  const next: PlayLine[] = now.map((p) => ({ id: p.id, q: p.q, clock: p.clock, at: p.at, what: p.what, mark: pair.get(p)?.mark ?? "", gone: false }));
  const place = new Map([...pair].map(([p, l]) => [l, next[now.indexOf(p)]!]));
  // each gone line right after the line it stood under
  let above: PlayLine | null = null;
  for (const l of was) {
    const there = place.get(l);
    if (there) {
      above = there;
      continue;
    }
    const gone = { ...l, gone: true };
    next.splice(above ? next.indexOf(above) + 1 : 0, 0, gone);
    above = gone;
  }
  return next;
}

/** The kept list brought up to an answer, or null when it is right already, or was read later than the answer (by
    another tab): an old answer never takes plays away. */
export function nextList(was: PlayList | undefined, answer: GamePlays, player: string, stat: Stat): PlayList | null {
  if (was && (was.final || was.read > answer.read)) return null;
  const who = [...answer.away.players, ...answer.home.players].find((p) => p.id === player);
  const lines = mergeLines(was?.lines ?? [], answer.plays.filter((p) => p.who === player && p.stat === stat));
  const next = { read: answer.read, final: answer.state === "final", box: who?.n[stat] ?? 0, lines };
  const same = !!was && was.final === next.final && was.box === next.box && JSON.stringify(was.lines) === JSON.stringify(lines);
  return same ? null : next;
}

/** How many count now, and how many of those he trusts: all but the ones marked Shaky. */
export function counts(lines: readonly PlayLine[]) {
  const there = lines.filter((l) => !l.gone);
  return { sheet: there.length, trust: there.filter((l) => l.mark !== "shaky").length };
}

/** "Q1"; "OT", "OT2". */
export const quarter = (q: number) => (q <= 4 ? `Q${q}` : q === 5 ? "OT" : `OT${q - 4}`);
