// Pure, no DOM, no tldraw; tested in list.test.ts.
//
// GT-32 step 2: what the "Saved boards" page shows of each copy in the
// library (format.ts): its day and name (GT-46 flips them, flip.ts).

/** One saved board in the list: what the page shows of a copy, without its content. */
export interface ListedBoard {
  /** The file's name in the library folder ("abc_1.json"). */
  readonly file: string;
  readonly page: string;
  /** The day its name says ("2026-12-08"), or null. */
  readonly day: string | null;
  readonly savedAt: string;
  /** How many things are on it. */
  readonly things: number;
  /** GT-44: its picture is in the folder. */
  readonly picture?: boolean;
  /** GT-45: the whiteboard page it is a copy of. */
  readonly pageId?: string;
  /** GT-163: a day's Extras or sport board: the whiteboard page it was made from. They go back to the whiteboard together. */
  readonly with?: string;
  /** GT-45: its place in the whiteboard's page order (tldraw's page index). */
  readonly order?: string;
  /** GT-45: set when its day is only the day it was saved: what "Fix days" guesses from. */
  readonly fix?: { readonly widgets: readonly string[]; readonly texts: readonly string[] };
  /** GT-48: the words on it, lowercase (words.ts boardWords), for the search. */
  readonly words?: string;
}

/** The day a board is listed under: the day its name says, else the day it was saved (in the owner's zone). */
export function listedDay(b: Pick<ListedBoard, "day" | "savedAt">, timeZone = "America/Sao_Paulo"): string {
  if (b.day) return b.day;
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(Date.parse(b.savedAt));
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "Tuesday 8 December 2026" for "2026-12-08". */
export function longDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${WEEKDAYS[weekday]} ${d} ${MONTHS[m - 1]} ${y}`;
}
