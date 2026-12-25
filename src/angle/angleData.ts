import { askStore, visible } from "../bets/askStore";
import { read, write } from "../widgets/shared";
import { readAnswer, type PickAnswer, type PlanPick } from "./angle";

// GT-111: the Angle card's picks in bettracker, through this site's /bets: put on its plan, and asked what became of them
// (askStore.ts: at most every 30 seconds each, never on a timer).

const PLAN_URL = "/bets/api/planned-bets";
const ANSWER_MS = 15_000;

const answers = askStore<PickAnswer, true>({
  valid: (id) => !!id,
  address: (_, id) => `/bets/api/planned?pick=${encodeURIComponent(id)}`,
  usable: (v, id) => readAnswer(v, id),
  // the card itself keeps the last answer
  kept: () => null,
  keep: () => {},
  forget: () => {},
  readerNow: () => true,
});
export const usePick = answers.use;
export const refreshPick = (id: string) => answers.refresh(true, id);
/** Every pick on screen asked again (with the Bets widgets: ../bets/betsData.ts). */
export function refreshPicksShown() {
  void takeBack();
  answers.refreshShown();
}

const send = (method: "PUT" | "DELETE", body: object, url = PLAN_URL) =>
  fetch(url, { method, credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(ANSWER_MS) });

/**
 * Picks that may be on the plan though their click failed (bettracker went silent in the middle of it): taken off as soon
 * as it answers. Kept in this browser, so a closed tab forgets none.
 */
const BACK = "gauntlet:angle:take-back";
const back = () => {
  const ids = read<unknown>(BACK, []);
  return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : [];
};
let taking: Promise<void> | null = null;
export function takeBack(): Promise<void> {
  if (!visible() || !back().length) return Promise.resolve();
  return (taking ??= (async () => {
    for (const id of back()) {
      const r = await send("DELETE", { id }).catch(() => null);
      if (!r?.ok) return;
      write(BACK, back().filter((x) => x !== id));
    }
  })().finally(() => (taking = null)));
}

export type Planned = "ok" | "login" | "refused" | "down";

/** GT-113: did the reason hold (null: no answer any more), put on every bet placed from these picks (bettracker's BT-184). */
export async function tellHeld(picks: readonly string[], held: boolean | null): Promise<Planned> {
  try {
    const r = await send("PUT", { picks, held }, "/bets/api/planned");
    // its own answer repeats it; a site that is down may answer a page
    const said = (await r.json().catch(() => null)) as { held?: unknown } | null;
    return r.status === 401 ? "login" : r.status === 400 ? "refused" : r.ok && said?.held === held ? "ok" : "down";
  } catch {
    return "down";
  }
}

/**
 * Puts the picks on bettracker's plan: all of them or none. The ids are made here, so one whose answer got lost can still
 * be taken off again.
 */
export async function plan(picks: readonly PlanPick[]): Promise<Planned> {
  /** On the plan, or maybe. */
  const there: string[] = [];
  for (const p of picks) {
    let status = 0;
    try {
      const r = await send("PUT", p);
      // its own answer is the pick; a site that is down may answer a page
      const said = (await r.json().catch(() => null)) as { id?: unknown } | null;
      status = r.ok && said?.id !== p.id ? 0 : r.status;
    } catch {
      // no answer: it may have arrived
    }
    if (status !== 401 && status !== 400) there.push(p.id);
    if (status >= 200 && status < 300) continue;
    if (there.length) {
      write(BACK, [...back(), ...there]);
      await takeBack();
    }
    return status === 401 ? "login" : status === 400 ? "refused" : "down";
  }
  return "ok";
}
