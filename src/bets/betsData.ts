import { refreshPicksShown } from "../angle/angleData";
import { askStore, visible, type Asked } from "./askStore";
import { checkBetKit, getBetKit, type BetKit } from "./betKit";
import { dayCardsAddress, isBetsDay, keepDay, keptDay, usableDay, type DayCards } from "./betsDay";
import { refreshLaddersShown } from "./ladderData";
import { refreshPlannedShown } from "./plannedData";

// GT-27: the days' bets the Bets widgets on screen draw (askStore.ts: one entry per day, asked once however many
// widgets show it, at most every 30 seconds, never on a timer).
//
// GT-28, staying live: the days on screen are asked again when the tab comes back, when their page is opened and
// on a widget's refresh mark. GT-79, GT-105: the ladders and planned picks on screen are asked again with them.

export type DayState = Asked<DayCards>;
export { ASK_GAP_MS } from "./askStore";

/** What asking a day needs of the kit. */
export type BetsReader = Pick<BetKit, "dayCardsUrl" | "DAY_CARDS_API">;
/** GT-71: how a Slate reads a day on a page with no betkit (it draws no cards, so it loads none): the kit's own address. */
const PLAIN_READER: BetsReader = { DAY_CARDS_API: 1, dayCardsUrl: (date, _units, money = "real") => `/bets/api/cards?date=${encodeURIComponent(date)}${money === "real" ? "" : `&money=${money}`}` };
const readerNow = (): BetsReader => {
  const now = getBetKit();
  return now.status === "ready" ? now.kit : PLAIN_READER;
};

const days = askStore<DayCards, BetsReader>({
  valid: isBetsDay,
  address: (kit, date) => dayCardsAddress(kit.dayCardsUrl, date),
  usable: (v, date, kit) => usableDay(v, date, kit.DAY_CARDS_API),
  kept: (date) => keptDay(date),
  keep: (_date, answer) => keepDay(answer),
  readerNow,
});

/** A day's state, for a widget of that day. */
export const useDay = days.use;
/** What a day has now, without asking (the archive file keeps it: ../archive/archive.ts). */
export const dayNow = days.now;

/** GT-90: a note saved in bettracker, in the day's cards at once. */
export const patchDay = (date: string, change: (cards: readonly unknown[]) => readonly unknown[]): void => days.patch(date, (d) => ({ ...d, cards: change(d.cards) }));

/** Called with the days asked again (the tab back, ⟳): the notes that wait (noteSave.ts). */
export const askedAgain = new Set<() => void>();

/** The days a Slate asked, until a Bets widget has used the answer. */
const bySlate = new Set<string>();

/** GT-71: a Slate drawn: its day's bets, from this browser at once, then asked, unless they were asked a moment ago. */
export function askForSlate(date: string): void {
  const reader = readerNow();
  days.showKept(reader, date);
  if (days.justAsked(date) || days.isAsking(date) || !visible()) return;
  bySlate.add(date);
  days.refresh(reader, date);
}

/** A Bets widget drawn: its day asked, unless a Slate on the page has just got it (GT-71). */
export function askForWidget(kit: BetKit, date: string): void {
  days.showKept(kit, date);
  if (bySlate.delete(date) && days.justAsked(date) && (days.isAsking(date) || days.get(date).status === "ready")) return;
  days.refresh(kit, date);
}

// While any Bets, Ladder or Planned widget (or a Slate with NBA games, GT-71) is on screen: when the tab comes back, every day and
// ladder on screen is asked again (so the cards show after logging in to bettracker in another tab, or settling a bet
// there) and a newer kit is looked for.
let watching = 0;
function tabBack() {
  if (!visible()) return;
  askedAgain.forEach((f) => f());
  days.refreshShown();
  refreshLaddersShown();
  refreshPlannedShown();
  refreshPicksShown();
  void checkBetKit();
}
/** Call while a live Bets, Ladder or Planned widget is on screen (its effect); returns the stop. */
export function watchBets(): () => void {
  if (watching++ === 0) document.addEventListener("visibilitychange", tabBack);
  return () => {
    if (--watching === 0) document.removeEventListener("visibilitychange", tabBack);
  };
}

/** The refresh mark: the day asked again, the ladders and planned picks on screen with it (GT-79, GT-105), and a newer kit looked for. */
export function refreshNow(kit: BetKit, date: string): void {
  askedAgain.forEach((f) => f());
  days.refresh(kit, date);
  refreshLaddersShown();
  refreshPlannedShown();
  void checkBetKit();
}
