import { foldName } from "../injuries/names";
import { read, shared, write } from "../widgets/shared";
import type { DayMarks, Mark, Player } from "./rosters";

// GT-81: the owner's own statuses, in one place per player and day, for every widget and board of this browser: the
// Rosters and the Injuries widget (GT-86). A mark wins over ESPN's list until it is cleared.

const KEY = "gauntlet:player-marks";
type Days = Readonly<Record<string, DayMarks>>;
const NONE: DayMarks = {};

const load = (): Days => {
  const v = read<unknown>(KEY, {});
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Days) : {};
};
const days = shared<Days>(load);
// marked in another tab
window.addEventListener("storage", (e) => (e.key === KEY || e.key === null) && days.set(load()));

export const useDayMarks = (day: string): DayMarks => days.use()[day] ?? NONE;

/** Marks a player for a day; null: back to the list's own status. */
export function setMark(day: string, team: string, p: Pick<Player, "full">, status: Mark | null) {
  // read again: another tab may have written since
  const all = load();
  const { [foldName(p.full)]: _was, ...others } = all[day] ?? {};
  const next = { ...all, [day]: status ? { ...others, [foldName(p.full)]: { status, full: p.full, team } } : others };
  days.set(next);
  write(KEY, next);
}
