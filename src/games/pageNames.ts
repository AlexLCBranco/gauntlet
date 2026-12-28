// GT-130: the names the owner gives the pages of a game board, in the order of the game. Pure; tested in pageNames.test.ts.

export const HALFTIME = "Halftime";
/** Each name, and in plain words when that part of the game is. */
export const PAGE_NAMES: readonly { readonly name: string; readonly when: string }[] = [
  { name: "Pregame", when: "Before the game" },
  { name: "1H live", when: "While the first half is played" },
  { name: HALFTIME, when: "The break in the middle" },
  { name: "3Q live", when: "While the third quarter is played" },
  { name: "4Q", when: "Before the last quarter" },
  { name: "4Q live", when: "While the last quarter is played" },
];

/** GT-145: a football match has two halves and no quarters. */
export const MATCH_PAGE_NAMES: typeof PAGE_NAMES = [
  { name: "Pregame", when: "Before the match" },
  { name: "1H live", when: "While the first half is played" },
  { name: HALFTIME, when: "The break in the middle" },
  { name: "2H live", when: "While the second half is played" },
];

const plain = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();
export const sameName = (a: string, b: string) => plain(a) === plain(b);
/** The page that has this name already, big or small letters alike ("halftime"). */
export const pageNamed = <P extends { readonly name: string }>(pages: readonly P[], name: string): P | undefined => pages.find((p) => sameName(p.name, name));
