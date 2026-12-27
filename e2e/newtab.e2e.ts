import { expect, test } from "./test";

import { box } from "./helpers";

/**
 * Owner, 2026-12-19: nothing on a Slate card was clickable. His Chrome refuses every `window.open` (null, no message)
 * but follows links. Here the browser is made to refuse it the same way: every link still opens its tab.
 */

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1920, height: 1080 } });

const DATE = "2026-12-18";
const FINALS = { date: DATE, games: {}, finals: { "PHX@MIL": { away: 119, home: 113, statusText: "Final" } }, inPlay: {}, live: false };

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.open = () => null;
  });
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ json: FINALS }));
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
});

for (const kind of ["nba", "nba+football"] as const)
  test(`${kind} Slate: a finished game's links open their tabs where window.open is refused`, async ({ page }) => {
    // the pages themselves are not needed
    await page.context().route(/hoopsjunkie\.io/, (r) => r.fulfill({ contentType: "text/html", body: "ok" }));
    await page.evaluate(
      ({ kind, DATE }) =>
        void (window as any).editor.createShape({ id: "shape:s", type: kind === "nba" ? "calendarkit-slate" : "sport-slate", x: 40, y: 40, props: kind === "nba" ? { date: DATE } : { date: DATE, sports: kind } }),
      { kind, DATE },
    );
    await page.evaluate(() => void (window as any).editor.selectNone());
    const card = page.locator(".ck-slate-card[data-game-id]", { hasText: "Bucks" });
    await expect(card).toContainText("119", { timeout: 30_000 }); // its score: a finished card has no "Final" since CK-189
    await page.waitForTimeout(500);
    for (const [what, sel, url] of [
      ["the @", '[data-side="home"] .ck-slate-at', /view=matchup/],
      ["the arrow", '[data-testid="game-link"]', /hoopsjunkie\.io/],
      ["the score", '[data-side="home"] .ck-slate-score', /hoopsjunkie\.io/],
      ["the team", '[data-side="home"] .ck-slate-name', /view=team/],
      ["the record", '[data-side="home"] .ck-slate-rec', /view=team/],
    ] as const) {
      const b = await box(card.locator(sel));
      const tab = page.context().waitForEvent("page", { timeout: 5_000 }).catch(() => null);
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      const t = await tab;
      expect(t, `${what} opens a tab`).not.toBeNull();
      await t!.waitForURL(url);
      expect(await t!.evaluate(() => window.opener)).toBeNull();
      await t!.close();
    }
    expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds())).toEqual([]);
  });

test("the menu's Saved boards opens its tab where window.open is refused", async ({ page }) => {
  await page.getByTestId("main-menu.button").click();
  const tab = page.context().waitForEvent("page", { timeout: 5_000 });
  await page.getByTestId("main-menu.saved-boards").click();
  await (await tab).waitForURL(/\/library\//);
});
