// Pure: telling whether two names are the same player (GT-81, GT-86). Tested in ../rosters/rosters.test.ts.

const LETTERS: Readonly<Record<string, string>> = { ø: "o", œ: "oe", æ: "ae", ß: "ss", ł: "l", đ: "d" };
/** A name for telling "the same player" between ESPN and the NBA: no accents, no "Jr.", no signs, small letters. */
export function foldName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[øœæßłđ]/g, (c) => LETTERS[c]!)
    .replace(/[-‐–]/g, " ")
    .replace(/[^a-z0-9 ]/g, "")
    .trim()
    .replace(/\s+(jr|sr|ii|iii|iv|v)$/, "")
    .replace(/\s+/g, " ");
}

/** The same player: the same id, or the same name on the same team (a player the owner marked has no ESPN id). */
export const samePlayer = (a: { id: string; full: string; team: string }, b: { id: string; full: string; team: string }) =>
  a.id === b.id || (a.team === b.team && foldName(a.full) === foldName(b.full));
