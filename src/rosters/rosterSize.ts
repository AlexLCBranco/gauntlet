// Pure, no tldraw; tested in rosterSize.test.ts. GT-143: how big a Rosters widget is on the page.

type Size = { readonly w: number; readonly h: number };

/** How wide a new one is (the owner's picture, at 100% zoom). */
export const NEW_W = 555;

/** As tall as its lines at the width `most.w`; a list too long for the page (`most.h`) is scaled down, so it is narrower too. */
export function autoSize(natural: Size, most: Size): Size & { scale: number } {
  const scale = Math.min(most.w / Math.max(1, natural.w), most.h / Math.max(1, natural.h));
  return { scale, w: natural.w * scale, h: natural.h * scale };
}

/** Sized by hand: the box stays, and all that is in it fits. */
export const scaleIn = (natural: Size, box: Size) => Math.min(box.w / Math.max(1, natural.w), box.h / Math.max(1, natural.h));

/** One team's list: its players, and how many of them stand under the line because they are out. */
type List = { readonly lines: number; readonly out: number };
// rosters.css, at 100%
const NATURAL_W = 345;
const [TITLE, ROW, CUT, WITHOUT, REST] = [27, 20, 7, 23, 32];

/** About how big it will be, before anything of it is drawn: the longer of the two lists counts. */
export function guessSize(away: List, home: List): Size {
  const tall = (t: List) => TITLE + t.lines * ROW + (t.out ? CUT + WITHOUT : 0);
  return { w: NATURAL_W, h: Math.max(tall(away), tall(home)) + REST };
}
