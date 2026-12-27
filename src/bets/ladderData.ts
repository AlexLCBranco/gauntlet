import { askStore } from "./askStore";
import { checkBetKit, getBetKit, type BetKit } from "./betKit";
import { noteLadder, noteLadderGone } from "../games/ladderBoards";
import { forgetLadder, keepLadder, keptLadder, ladderFacts, ladderList, laddersUrl, usableLadder, type LadderAnswer, type LadderList } from "./ladder";

// GT-79: the ladders the Ladder widgets on screen draw (askStore.ts: one request per ladder for the whole page, at most
// every 30 seconds, never on a timer), and the list the Ladder button shows.

/** A kit that can draw a ladder (bettracker from v0.205.0). */
export type LadderKit = BetKit & Required<Pick<BetKit, "LADDER_API" | "LadderCard" | "ladderUrl">>;
export const drawsLadders = (kit: BetKit | null): kit is LadderKit => !!kit?.LadderCard && !!kit.ladderUrl && kit.LADDER_API !== undefined;

const ladders = askStore<LadderAnswer, LadderKit>({
  valid: (id) => id !== "",
  address: (kit, id) => kit.ladderUrl(id),
  usable: (v, id, kit) => usableLadder(v, id, kit.LADDER_API),
  kept: (id) => keptLadder(id),
  keep: (id, answer) => {
    keepLadder(answer);
    noteLadder(id, ladderFacts(answer));
  },
  forget: (id) => {
    forgetLadder(id);
    noteLadderGone(id);
  },
  readerNow: () => {
    const now = getBetKit();
    return now.status === "ready" && drawsLadders(now.kit) ? now.kit : null;
  },
});

/** A ladder's state, for a widget of that ladder. */
export const useLadder = ladders.use;
/** What a ladder has now, without asking (board files and saved boards keep it). */
export const ladderNow = ladders.now;
/** GT-138: a ladder's answer with a note in it that was just saved. */
export const patchLadder = ladders.patch;
/** Every ladder on screen asked again (with the Bets widgets: betsData.ts). */
export const refreshLaddersShown = ladders.refreshShown;

/** A Ladder widget drawn: the answer kept in this browser at once, then bettracker asked, unless another widget of the
    same ladder has just got it. */
export function askForLadder(kit: LadderKit, id: string): void {
  ladders.showKept(kit, id);
  if (ladders.justAsked(id) && (ladders.isAsking(id) || ladders.get(id).status === "ready")) return;
  ladders.refresh(kit, id);
}

/** The refresh mark: the ladder asked again, and a newer kit looked for. */
export function refreshLadder(kit: LadderKit, id: string): void {
  ladders.refresh(kit, id);
  void checkBetKit();
}

/** The ladders, asked now (the Ladder button's list, on a click only); GT-123: with `words`, those with these words. */
export async function listLadders(words = ""): Promise<LadderList | "login" | "failed"> {
  try {
    const r = await fetch(laddersUrl(words), { cache: "no-cache", credentials: "same-origin" });
    if (r.status === 401) return "login";
    const list = r.ok ? ladderList(await r.json()) : null;
    // GT-137: the ladders with a board: which are over now
    for (const l of list?.open ?? []) noteLadder(l.id, { name: l.title, picks: l.picks, day: "", ending: "" });
    for (const l of list?.finished ?? []) noteLadder(l.id, { name: l.title, picks: l.picks, day: l.day, ending: l.result || "Finished" });
    return list ?? "failed";
  } catch {
    return "failed";
  }
}
