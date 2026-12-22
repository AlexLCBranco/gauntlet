import { answer, standIn, type Answer } from "./betsStandIn";
import { box } from "./helpers";
import { DAY, feed, openGameBoard } from "./rostersStandIn";
import { expect, test } from "./test";

/** GT-93: the SelfChat link in a game board's bar (Knicks @ Cavaliers, 21 Dec 2026); SelfChat itself is caught. */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const AT = "https://selfchat.alexlcb.workers.dev/?ramble=game%3A2026-12-21%3A";

test("GT-93: the SelfChat link is in the bar, whole, and opens SelfChat on this game; a bet's own words for the game win", async ({ page }) => {
  await page.context().route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ json: { date: DAY, games: {}, finals: {}, live: false } }));
  await feed(page);
  const s = await standIn(page);
  await openGameBoard(page);
  const link = page.getByTestId("game-bar-selfchat");
  await expect(link).toHaveText("SelfChat ↗", { timeout: 30_000 });
  await expect(link).toHaveAttribute("href", `${AT}cavaliers+vs+knicks`);
  const [l, both, bar] = [await box(link), await box(page.getByTestId("game-bar-both")), await box(page.getByTestId("game-strip"))];
  expect([l.x >= both.x + both.width, l.x + l.width <= 1600, l.y >= 0, l.y + l.height <= bar.height, bar.height]).toEqual([true, true, true, true, 72]);
  const [tab] = await Promise.all([page.context().waitForEvent("page"), link.click()]);
  await tab.waitForLoadState("commit");
  expect(tab.url()).toBe(`${AT}cavaliers+vs+knicks`);
  await tab.close();

  // SelfChat lists a game with a bet by the bet's words
  const a = answer(DAY, 1) as Answer & { cards: any[] };
  a.cards[0].game = "NYK @ Cavs";
  s.days[DAY] = a;
  await page.reload();
  await expect(link).toHaveAttribute("href", `${AT}cavs+vs+nyk`, { timeout: 30_000 });
});
