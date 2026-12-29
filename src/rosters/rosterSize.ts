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

/** GT-149: as wide as it is, whatever its lines say; only its height follows them. */
export function keepWidth(natural: Size, w: number): Size & { scale: number } {
  const scale = w / Math.max(1, natural.w);
  return { scale, w, h: natural.h * scale };
}

// rosters.css, at 100%. GT-149: every width is fixed, so nothing a line says makes the widget wider.
/** How wide it is drawn: Small and Full. */
export const DRAWN_W = { small: 448, full: 904 } as const;
/** How wide the place for a name is. */
export const NAME_W = { small: 96, full: 120 } as const;
/** The line over those who are out, and "Stats without…" under them: their room is kept when they are not there. */
export const [CUT, WITHOUT] = [7, 23];
const [TITLE, ROW, REST] = [27, 22, 32];

/** About how big it will be, before anything of it is drawn, from the players of each team: the longer list counts. */
export const guessSize = (away: number, home: number): Size => ({ w: DRAWN_W.small, h: TITLE + Math.max(away, home) * ROW + CUT + WITHOUT + REST });

/** GT-149: the longest way to write a name that is no wider than `room`; none is: the shortest one (its end is cut). */
export function nameThatFits(p: { readonly name: string; readonly full: string }, full: boolean, room: number, widthOf: (text: string) => number): string {
  const [first = "", ...rest] = p.full.split(" ");
  const ways = full && rest.length ? [p.full, `${first[0]}. ${rest.join(" ")}`, p.name] : [p.name];
  // "Gilgeous-Alexander" → "Gilgeous-A."
  if (/-\p{L}{2,}$/u.test(p.name)) ways.push(p.name.replace(/-(\p{L})\p{L}+$/u, "-$1."));
  return ways.find((t) => widthOf(t) <= room) ?? ways.reduce((a, b) => (widthOf(b) < widthOf(a) ? b : a));
}
