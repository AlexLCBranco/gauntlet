import { addOwnStep } from "../whiteboard/ownSteps";
import { setHidden } from "./hidden";
import { clearMarks } from "./marks";
import type { DayMarks } from "./rosters";

/** GT-141: "Undo my changes" of a Rosters widget: its marks of the day and its hidden players go, as one undo step. */
export function undoMine(day: string, mine: DayMarks, hidden: readonly { team: string; ids: readonly number[] }[]) {
  const teams = hidden.filter((h) => h.ids.length);
  const hide = (on: boolean) => teams.forEach((h) => setHidden(h.team, h.ids, on));
  const marks = clearMarks(day, mine);
  hide(false);
  const both = (marksDid: boolean, on: boolean) => {
    hide(on);
    return marksDid || teams.length > 0;
  };
  addOwnStep({ undo: () => both(marks.undo(), true), redo: () => both(marks.redo(), false) });
}
