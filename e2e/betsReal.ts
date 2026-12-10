import { expect, type Page } from "./test";

/**
 * GT-36 / GT-37: throwaway bets in the real local bettracker at /bets (scripts/local-e2e.mjs starts it on an empty
 * database of its own, and passes its password as BETS_PASSWORD). Log in, make bets of every kind, and delete
 * them all at the end, even when the test fails.
 */

export type BetIn = Record<string, unknown>;

/** A plain bet on `day`; `more` overrides any field (money, result, dutchId, rolloverId…). */
export const bet = (day: string, text: string, more: BetIn = {}): BetIn => ({
  stake: 10,
  odds: 2,
  result: "pending",
  placedDate: day,
  gameDate: day,
  book: "E2E Book",
  betText: text,
  legs: [],
  ...more,
});

export interface RealBets {
  /** Makes the bets together (all or none), and returns their ids. */
  make(bets: BetIn[]): Promise<string[]>;
  /** A dutch's own label and notes (bettracker BT-73). */
  dutchNotes(dutchId: string, patch: Record<string, string>): Promise<void>;
  /** Deletes everything made here. */
  cleanUp(): Promise<void>;
}

export async function realBets(page: Page): Promise<RealBets> {
  const password = process.env.BETS_PASSWORD!;
  await expect(async () => {
    const r = await page.request.post("/bets/api/login", { data: { password } });
    expect(r.status(), await r.text()).toBe(200);
  }).toPass({ timeout: 30_000 });
  const ids: string[] = [];
  const dutches: string[] = [];
  return {
    async make(bets) {
      const r = await page.request.post("/bets/api/bets", { data: bets });
      expect(r.status(), await r.text()).toBe(201);
      const made = ((await r.json()) as { id: string }[]).map((b) => b.id);
      ids.push(...made);
      return made;
    },
    async dutchNotes(dutchId, patch) {
      dutches.push(dutchId);
      const r = await page.request.put("/bets/api/dutch-notes", { data: { dutchId, ...patch } });
      expect(r.ok(), await r.text()).toBe(true);
    },
    async cleanUp() {
      const failed: string[] = [];
      for (const id of ids) if (!(await page.request.delete(`/bets/api/bets/${id}`)).ok()) failed.push(id);
      for (const dutchId of dutches) await page.request.delete("/bets/api/dutch-notes", { data: { dutchId } });
      expect(failed, "every throwaway bet was deleted").toEqual([]);
    },
  };
}
