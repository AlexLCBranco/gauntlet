// Pure but for localStorage; tested in planned.test.ts. GT-105: a day's planned picks as bettracker answers them
// (GET /bets/api/planned?date=, its BT-171), the last answer of each day kept in this browser, and the days' lines a
// widget keeps.
import { keepAnswer, keptAnswer } from "./keptAnswers";

/** bettracker's answer for one day, as far as the whiteboard reads it: its lines are the betkit's to draw. */
export interface PlannedDay {
  readonly api: number;
  /** The day asked for, "YYYY-MM-DD". */
  readonly date: string;
  readonly picks: readonly unknown[];
  /** Changes only when something in the answer changed. */
  readonly stamp: string;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** The answer when it is one this kit can draw, for this day, else null. */
export function usablePlanned(v: unknown, date: string, api: number): PlannedDay | null {
  if (!isObj(v) || v.api !== api || v.date !== date || typeof v.stamp !== "string" || !Array.isArray(v.picks)) return null;
  return v.picks.every((p) => isObj(p) && typeof p.id === "string" && typeof p.text === "string" && isObj(p.pill)) ? (v as unknown as PlannedDay) : null;
}

/** How many days' lines one widget keeps. */
export const KEEP_PLANNED_DAYS = 7;

/** A widget's kept days with this day's answer in: past KEEP_PLANNED_DAYS the oldest days go, never the one shown. */
export function keepLines<V>(kept: Readonly<Record<string, V>>, date: string, answer: V): Record<string, V> {
  const others = Object.entries(kept)
    .filter(([d]) => d !== date)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .slice(0, KEEP_PLANNED_DAYS - 1);
  return Object.fromEntries([[date, answer], ...others]);
}

const PREFIX = "gauntlet:bets-planned:";
/** How many days' answers are kept in this browser: the ones kept longest ago go first. */
const KEPT_ANSWERS = 60;

export const keptPlanned = (date: string, storage?: Pick<Storage, "getItem">): unknown => keptAnswer(PREFIX, date, storage);
export const keepPlanned = (answer: PlannedDay, now?: number, storage?: Storage): void => keepAnswer(PREFIX, answer.date, answer, KEPT_ANSWERS, now, storage);
