import { askStore } from "./askStore";
import { checkBetKit, getBetKit, type BetKit } from "./betKit";
import { isBetsDay } from "./betsDay";
import { keepPlanned, keptPlanned, usablePlanned, type PlannedDay } from "./planned";

// GT-105: the days' planned picks the Planned widgets on screen draw (askStore.ts: one request per day for the whole
// page, at most every 30 seconds, never on a timer).

/** A kit that can draw planned picks (bettracker from v0.227.0). */
export type PlannedKit = BetKit & Required<Pick<BetKit, "PLANNED_API" | "PlannedCard" | "plannedUrl">>;
export const drawsPlanned = (kit: BetKit | null): kit is PlannedKit => !!kit?.PlannedCard && !!kit.plannedUrl && kit.PLANNED_API !== undefined;

const planned = askStore<PlannedDay, PlannedKit>({
  valid: isBetsDay,
  address: (kit, date) => kit.plannedUrl(date),
  usable: (v, date, kit) => usablePlanned(v, date, kit.PLANNED_API),
  kept: (date) => keptPlanned(date),
  keep: (_date, answer) => keepPlanned(answer),
  readerNow: () => {
    const now = getBetKit();
    return now.status === "ready" && drawsPlanned(now.kit) ? now.kit : null;
  },
});

/** A day's state, for a widget of that day. */
export const usePlanned = planned.use;
/** Every day on screen asked again (with the Bets widgets: betsData.ts). */
export const refreshPlannedShown = planned.refreshShown;

/** A Planned widget drawn: the answer kept in this browser at once, then bettracker asked, unless another widget of the
    same day has just got it. */
export function askForPlanned(kit: PlannedKit, date: string): void {
  planned.showKept(kit, date);
  if (planned.justAsked(date) && (planned.isAsking(date) || planned.get(date).status === "ready")) return;
  planned.refresh(kit, date);
}

/** The refresh mark: the day asked again, and a newer kit looked for. */
export function refreshPlanned(kit: PlannedKit, date: string): void {
  planned.refresh(kit, date);
  void checkBetKit();
}
