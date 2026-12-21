import { answer, cardsOf, openBoard, place, standIn, titles, widget, type Answer } from "./betsStandIn";
import { bet, realBets } from "./betsReal";
import { whiteboardSaved } from "./helpers";
import { expect, test, type Page } from "./test";

/**
 * GT-36: the Bets widget showed "This bets widget failed" on the owner's first live test (2026-12-10 02:26).
 * Cause found: a deploy at 01:54 renamed the widget's code file; his tab, opened before, asked for the old name, the
 * live site answered 404, and "Try again" reused that failed load, so it crashed again. Now: that case says to reload
 * the page; "Try again" really starts over; and nothing bettracker sends can crash the widget.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1600, height: 1000 } });

const NOON = new Date("2026-12-08T15:00:00Z");
const DAY = "2026-12-07";
const crashed = (page: Page) => page.getByTestId("widget-failed");

test("days of every kind from the real bettracker: none crashes the widget", async ({ page }) => {
  test.skip(!process.env.BETS_PASSWORD, "needs the local bettracker's test password (npm run e2e)");
  const days = { none: "2000-02-01", solo: "2000-02-02", dutch: "2000-02-03", rollover: "2000-02-04", ladder: "2000-02-05", cashout: "2000-02-06" } as const;
  await openBoard(page);
  // not logged in: it says so
  await place(page, days.solo, "shape:solo", { x: 100, y: 100 });
  await expect(widget(page, "shape:solo")).toHaveAttribute("data-state", "login");

  const real = await realBets(page);
  try {
    await real.make([bet(days.solo, "E2E solo won", { result: "won" }), bet(days.solo, "E2E solo lost", { result: "lost", odds: 1.8 })]);
    const dutchId = `e2e-dutch-${Date.now()}`;
    await real.make([bet(days.dutch, "E2E dutch A", { dutchId, odds: 3 }), bet(days.dutch, "E2E dutch B", { dutchId, odds: 3.2 })]);
    await real.dutchNotes(dutchId, { label: "E2E dutch label", preAnalysis: "Why this dutch" });
    const rolloverId = `e2e-roll-${Date.now()}`;
    await real.make([bet(days.rollover, "E2E rollover 1", { rolloverId, result: "won", banked: true }), bet(days.rollover, "E2E rollover 2", { rolloverId, stake: 20 })]);
    const ladderId = `e2e-ladder-${Date.now()}`;
    const ladder = { goalRungs: 3, goalAmount: null, taken: false };
    await real.make([bet(days.ladder, "E2E rung 1", { rolloverId: ladderId, ladder, result: "won", banked: true }), bet(days.ladder, "E2E rung 2", { rolloverId: ladderId, ladder, stake: 20 })]);
    await real.make([bet(days.cashout, "E2E cashed out", { result: "cash-out", cashout: 15, wouldHave: "lost" })]);

    await page.reload();
    await page.waitForFunction(() => "editor" in window);
    let y = 100;
    for (const [kind, date] of Object.entries(days)) {
      if (kind !== "solo") await place(page, date, `shape:${kind}`, { x: 100, y: (y += 400) });
      const w = widget(page, `shape:${kind}`);
      await expect(w, kind).toHaveAttribute("data-state", kind === "none" ? "empty" : "ready", { timeout: 20_000 });
      if (kind === "none") await expect(w.getByTestId("bets-message")).toHaveText("No bets on 01/02");
      else await expect(cardsOf(page, `shape:${kind}`).first(), kind).toBeVisible();
      await expect(w.locator("[data-broken]"), kind).toHaveCount(0);
    }
    await expect(widget(page, "shape:dutch")).toContainText("E2E dutch label", { ignoreCase: true });
    await expect(crashed(page)).toHaveCount(0);
  } finally {
    await real.cleanUp();
  }
});

test("an answer the kit cannot draw: the widget says so with the day, keeps its title, and Try again draws the next answer", async ({ page }) => {
  await page.clock.install({ time: NOON });
  // a card with no pill: the kit reads card.pill.label, and throws
  const broken: Answer = answer(DAY, 2, "Bad");
  delete (broken.cards[1] as Partial<Answer["cards"][number]>).pill;
  const s = await standIn(page, { [DAY]: broken });
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await openBoard(page);
  await place(page, DAY);
  const msg = widget(page).getByTestId("bets-message");
  await expect(msg).toContainText("The bets of 07/12 could not be drawn.");
  await expect(msg).toContainText("bettracker sent something this page cannot show.");
  await expect(widget(page).getByTestId("bets-title")).toHaveText("Bets · 07/12/2026");
  await expect(crashed(page)).toHaveCount(0);
  expect(errors.join("\n")).toContain("[gauntlet] The bets widget could not draw the bets of 2026-12-07");

  // bettracker's answer is fixed: Try again asks again (after the 30-second gap, GT-28) and draws it
  s.days[DAY] = answer(DAY, 3, "Good");
  await page.clock.fastForward(31_000);
  await widget(page).getByTestId("bets-retry").click();
  await expect(widget(page)).toHaveAttribute("data-state", "ready");
  await expect.poll(() => titles(page)).toEqual(["Good 1", "Good 2", "Good 3"]);
  await expect(widget(page).locator("[data-broken]")).toHaveCount(0);
});

test("the widget's code is gone (the site was updated since the page was opened): it says to reload, and a reload draws it", async ({ page }) => {
  await standIn(page, { [DAY]: answer(DAY, 2) });
  // as on the live site after a deploy: the old code file answers 404
  await page.route(/\/assets\/BetsWidget-[\w-]+\.js$/, (r) => r.fulfill({ status: 404, body: "The page could not be found" }));
  await openBoard(page);
  await page.evaluate((date) => void (window as any).editor.createShape({ id: "shape:bets", type: "bets-day", x: 200, y: 150, props: { date } }), DAY);
  const failed = page.locator('[data-testid="widget-failed"][data-kind="bets"]');
  await expect(failed).toBeVisible();
  await expect(failed).toContainText("The whiteboard was updated.");
  await expect(failed).toContainText("Reload the page to see this bets widget.");

  await whiteboardSaved(page);
  await page.unroute(/\/assets\/BetsWidget-[\w-]+\.js$/);
  await failed.getByTestId("widget-reload").click();
  await page.waitForFunction(() => "editor" in window);
  await expect(widget(page)).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
  await expect(crashed(page)).toHaveCount(0);
});

test("Try again on the crash screen really starts over: the code drawn again, bettracker's kit looked for and the day asked again", async ({ page }) => {
  await page.clock.install({ time: NOON });
  const s = await standIn(page, { [DAY]: answer(DAY, 2) });
  await openBoard(page);
  await place(page, DAY);
  await expect(widget(page)).toHaveAttribute("data-state", "ready");
  const manifests = () => s.requests.filter((r) => r === "/bets/betkit/manifest.json").length;
  const kitAsks = manifests();
  expect(s.asked).toEqual([DAY]);

  // a bug while drawing (the test hook of e2e/widgetfail.e2e.ts): the crash screen
  await page.evaluate(() => ((window as any).__gkFailWidgets = ["bets"]));
  await page.evaluate(() => void (window as any).editor.updateShape({ id: "shape:bets", type: "bets-day", meta: { poke: 1 } }));
  const failed = page.locator('[data-testid="widget-failed"][data-kind="bets"]');
  await expect(failed).toBeVisible();
  await expect(failed).toContainText("This bets widget failed");

  s.days[DAY] = answer(DAY, 3, "Again");
  await page.clock.fastForward(31_000);
  await page.evaluate(() => ((window as any).__gkFailWidgets = []));
  await failed.getByTestId("widget-retry").click();
  await expect(widget(page)).toHaveAttribute("data-state", "ready");
  await expect.poll(() => titles(page)).toEqual(["Again 1", "Again 2", "Again 3"]);
  expect(s.asked).toEqual([DAY, DAY]);
  expect(manifests()).toBe(kitAsks + 1);
});
