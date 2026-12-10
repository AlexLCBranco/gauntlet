import { openBoard, place, widget } from "./betsStandIn";
import { bet, realBets } from "./betsReal";
import { expect, test } from "./test";

/**
 * GT-37: the Bets widget shows every bet of the day, whatever money it was made with. It asked bettracker for the
 * real-money cards only, so a day of hypothetical bets said "No bets" (the owner's 09/12, 2026-12-10). Against the
 * real local bettracker and its own kit; throwaway bets, deleted at the end.
 */

test.use({ viewport: { width: 1600, height: 1000 } });

test("a day with a real, a bonus and a hypothetical bet shows three cards, each saying its money; a day with none says No bets", async ({ page }) => {
  test.skip(!process.env.BETS_PASSWORD, "needs the local bettracker's test password (npm run e2e)");
  const DAY = "2000-03-01";
  const NONE = "2000-03-02";
  await openBoard(page);
  const asked: string[] = [];
  page.on("request", (r) => r.url().includes("/bets/api/cards") && asked.push(new URL(r.url()).search));
  const real = await realBets(page);
  try {
    await real.make([
      bet(DAY, "E2E real", { money: "real", stake: 11 }),
      bet(DAY, "E2E bonus", { money: "bonus", stake: 12 }),
      bet(DAY, "E2E hypothetical", { money: "hypothetical", stake: 13 }),
    ]);
    await place(page, DAY);
    const w = widget(page);
    await expect(w).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
    const cards = w.getByTestId("bet-card");
    await expect(cards).toHaveCount(3);
    const text = (await cards.allTextContents()).join(" | ");
    expect(text).toContain("R$ 11,00");
    expect(text).toContain("B$ 12,00");
    expect(text).toContain("H$ 13,00");
    // told apart at a glance: each money's stake has its own colour (bettracker's own: plain, amber, violet)
    const colours = await cards.evaluateAll((els) =>
      els.map((el) => {
        const stake = [...el.querySelectorAll("span")].find((s) => /[RBH]\$\s/.test(s.textContent ?? "") && s.children.length === 0)!;
        return getComputedStyle(stake).color;
      }),
    );
    expect(new Set(colours).size, colours.join(", ")).toBe(3);
    expect(asked.every((q) => q.includes("money=both")), asked.join(", ")).toBe(true);

    await place(page, NONE, "shape:none", { x: 200, y: 700 });
    await expect(widget(page, "shape:none")).toHaveAttribute("data-state", "empty");
    await expect(widget(page, "shape:none").getByTestId("bets-message")).toHaveText("No bets on 02/03");
  } finally {
    await real.cleanUp();
  }
});
