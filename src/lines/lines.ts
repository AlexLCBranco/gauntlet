import { shortDay } from "../games/gameBoards";
import { slateDayOf, SLATE_TIME_ZONE } from "../slate/today";

// Pure; tested in lines.test.ts. GT-88: the lines the owner types by hand, each with the time it was first typed.

export interface TypedLine {
  readonly id: string;
  /** What he wants to remember ("Cavs ML 1.80"). */
  readonly text: string;
  /** Why he cares; "" = none. */
  readonly why: string;
  /** When it was first typed (ms): never changed by an edit. */
  readonly at: number;
}
export type Part = "text" | "why";

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: SLATE_TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** "15:09"; "20 Dec 15:09" when that is not the board's day (a day runs until 5:00, as everywhere here). */
export function typedAt(at: number, boardDay: string): string {
  const day = slateDayOf(at);
  return day === boardDay ? clock.format(at) : `${shortDay(day)} ${clock.format(at)}`;
}

/** The lines with one part typed: a line not there yet is added at the end, first typed `now`. */
export function typed(lines: readonly TypedLine[], id: string, part: Part, value: string, now: number): TypedLine[] {
  // a line is one line of text, also when several are pasted
  const v = part === "text" ? value.replace(/\s*\n\s*/g, " ") : value;
  if (lines.some((l) => l.id === id)) return lines.map((l) => (l.id === id ? { ...l, [part]: v } : l));
  return part === "text" && v.trim() ? [...lines, { id, text: v, why: "", at: now }] : [...lines];
}

/**
 * The typing in one part is over. `before`: what it said when it was opened. An emptied line gets its words back (only
 * × deletes one); one that never had any is taken out; an emptied "why" is gone.
 */
export function typingOver(lines: readonly TypedLine[], id: string, part: Part, before: string): TypedLine[] {
  return lines.flatMap((l) => {
    if (l.id !== id) return [l];
    const v = l[part].trim();
    if (part === "text" && !v) return before ? [{ ...l, text: before }] : [];
    return [{ ...l, [part]: v }];
  });
}
