import type { MenuItem } from "../widgets/rightClick";
import { setMark } from "./marks";
import { STATUS_WORD, type LineStatus, type Mark } from "./rosters";

const MARKS = ["playing", "questionable", "out"] as const;
/** "Click to mark …" */
export const MARK_TIP: Readonly<Record<Mark, string>> = { playing: "that he plays", questionable: "him Questionable", out: "him Out" };

export const WHY_TIP = "Write why you marked him";
/** What is said over a mark, before the rest: why it is there. */
export const whyTip = (note?: string) => (note ? `Why: ${note}\n` : "");

/** GT-84, GT-86: the statuses in a player's right-click menu, in the Rosters and in the Injuries. `team`: the NBA's short name;
    `why`: opens "Why…" (GT-119), offered once he is marked by hand. */
export function markItems(day: string, team: string, p: { full: string; name: string; status: LineStatus; mine?: boolean }, why: () => void): MenuItem[] {
  const items: MenuItem[] = MARKS.map((m, i) => ({ id: m, label: STATUS_WORD(m === "playing" ? "" : m), tip: `Mark ${MARK_TIP[m]}`, on: (p.status || "playing") === m, apart: !i, run: () => setMark(day, team, p, m) }));
  if (p.mine) items.push({ id: "why", label: "Why…", tip: WHY_TIP, run: why });
  if (p.mine) items.push({ id: "unmark", label: "Back to the list's", tip: "Go back to what ESPN says", run: () => setMark(day, team, p, null) });
  return items;
}
