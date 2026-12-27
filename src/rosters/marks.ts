import { read, shared, write } from "../widgets/shared";
import { foldName } from "../injuries/names";
import { closePageNote, tellPageNote, type NoteAction } from "../pages/dayLink";
import { addOwnStep, undoOwnStep, type OwnStep } from "../whiteboard/ownSteps";
import { applyChanges, changesOf, withoutMarks, type MarkChange } from "./mine";
import { STATUS_WORD, withMark, withNote, type DayMarks, type Mark, type Player } from "./rosters";

// GT-81: the owner's own statuses, in one place per player and day, for every widget and board of this browser: the
// Rosters and the Injuries widget (GT-86). A mark wins over ESPN's list until it is cleared.
// GT-141: every change is a step of the page's undo, and says so at the top with an "Undo".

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

/** Changes a day's marks (null: leaves them); returns what changed. */
function change(day: string, to: (marks: DayMarks) => DayMarks | null): MarkChange[] {
  // read again: another tab may have written since
  const all = load();
  const was = all[day] ?? NONE;
  const now = to(was);
  if (!now) return [];
  const next = { ...all, [day]: now };
  days.set(next);
  write(KEY, next);
  return changesOf(was, now);
}
const stepOf = (day: string, changes: readonly MarkChange[]): OwnStep => {
  const go = (to: "before" | "after") => change(day, (m) => applyChanges(m, changes, to)).length > 0;
  return { undo: () => go("before"), redo: () => go("after") };
};
/** The "Undo" of the last change's note. */
let shown: NoteAction | null = null;
/** One change: an undo step, and a note with "Undo" that goes when it is undone another way. */
function keep(day: string, changes: readonly MarkChange[], text: string) {
  if (!changes.length) return;
  const { undo, redo } = stepOf(day, changes);
  const step: OwnStep = {
    undo: () => {
      closePageNote(action);
      return undo();
    },
    redo,
  };
  const action: NoteAction = { label: "Undo", run: () => undoOwnStep(step) };
  addOwnStep(step);
  shown = action;
  tellPageNote(text, action);
}
/** Marks a player for a day; null: back to the list's own status. */
export const setMark = (day: string, team: string, p: Pick<Player, "full" | "name">, status: Mark | null) =>
  keep(
    day,
    change(day, (m) => withMark(m, team, p.full, status)),
    status ? `Marked ${p.name} ${STATUS_WORD(status === "playing" ? "" : status)}` : `${p.name} is back to what ESPN says`,
  );
/** GT-119: why he is marked, letter by letter; `noteTyping` makes the undo step. */
export const setNote = (day: string, full: string, text: string) => void change(day, (m) => withNote(m, full, text));
/** Called when "Why…" opens; what it returns, when it closes: all that was typed is one change. */
export function noteTyping(day: string, full: string): () => void {
  const key = foldName(full);
  const was = load()[day]?.[key]?.note ?? "";
  return () => {
    const mark = load()[day]?.[key];
    if (!mark) return;
    const now = { [key]: mark };
    keep(day, changesOf(withNote(now, full, was), now), mark.note ? `Wrote why you marked ${full}` : `Took away why you marked ${full}`);
  };
}
/** Takes these marks off the day; the step is the caller's to add. */
export function clearMarks(day: string, mine: DayMarks): OwnStep {
  if (shown) closePageNote(shown);
  return stepOf(day, change(day, (m) => withoutMarks(m, mine)));
}
