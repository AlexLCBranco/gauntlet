// GT-151: the pure parts of a football match's line on a Combined Slate (./FootyLine.tsx draws it).

/** Room right of footykit's part of the line: the "Board" button's (it shows on a hover) and the pencil's. */
export const LINE_ROOM = 78;
/** The narrowest footykit's part of a line is laid out (footyLine.css's columns); a narrower widget draws it smaller. */
export const LINE_MIN = 700;

/** How a line `width` px wide is drawn: footykit's part laid out `card` px wide, at `zoom`. */
export function lineBox(width: number): { zoom: number; card: number } {
  const own = Math.max(1, width - LINE_ROOM);
  const zoom = Math.min(1, own / LINE_MIN);
  return { zoom, card: own / zoom };
}

/** Whether a match's note has something in it: words in any of its three parts, or a mark (the eyes). */
export const hasNote = (n: { pre: string; live: string; post: string; marks?: readonly string[] }) => !!(n.pre.trim() || n.live.trim() || n.post.trim() || n.marks?.length);

/** The pieces of footykit's card a line is made of, in the order footyLine.css draws them (a class each; `side`: one per team). */
export const LINE_PIECES = [
  { name: "start time", cls: "fk-card-time" },
  { name: "home and away team, with place and score", cls: "fk-card-teamcell", side: true },
  { name: "the round", cls: "fk-card-chips" },
  { name: "last result", cls: "fk-card-streak", side: true },
  { name: "price", cls: "fk-card-odds", side: true },
] as const;
/** …and what the line's hover window shows instead. */
export const WINDOW_PIECES = [
  { name: "last games", cls: "fk-fgstrip", side: true },
  { name: "stadium", cls: "fk-card-venue-name" },
] as const;
