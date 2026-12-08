import { answer, cardsOf, openBoard, place, standIn, titles, widget } from "./betsStandIn";
import { expect, test, type Page } from "./test";

/**
 * GT-28: the Bets widget stays live (src/bets/betsData.ts). The widgets on the page in view ask bettracker again
 * when the tab comes back, when their page is opened and on the widget's refresh mark; never on a timer, at most
 * one request per day every 30 seconds whatever asked for it, nothing while the tab is hidden; an answer with the
 * same stamp draws nothing again; a newer betkit is picked up. bettracker is a stand-in (e2e/betsStandIn.ts) and
 * the clock is the test's, so 30 seconds take no time. Fresh browser profile.
 */

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1600, height: 1000 } });

const DAY = "2026-12-07";
/** 12:00 in São Paulo on 8 Dec 2026. */
const NOON = new Date("2026-12-08T15:00:00Z");

/** The tab goes to the background, or comes back (as the browser tells the page). */
const tab = (page: Page, state: "hidden" | "visible") =>
  page.evaluate((state) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
    document.dispatchEvent(new Event("visibilitychange"));
  }, state);
const manifests = (s: { requests: string[] }) => s.requests.filter((r) => r.startsWith("/bets/betkit/manifest.json")).length;
const draws = (page: Page) => page.evaluate(() => (globalThis as any).__betkitDraws as number);

test("a bet settled in bettracker shows when the tab comes back; nothing is asked while the tab is hidden, and no timer asks", async ({ page }) => {
  await page.clock.install({ time: NOON });
  const s = await standIn(page, { [DAY]: answer(DAY, 3, "Open") });
  await openBoard(page);
  await place(page, DAY);
  expect(await titles(page)).toEqual(["Open 1", "Open 2", "Open 3"]);
  expect(s.asked).toEqual([DAY]);

  // on screen for ten minutes: nothing is asked by itself (no timer), the kit's manifest neither
  await page.clock.fastForward("10:00");
  expect(s.asked).toEqual([DAY]);
  expect(manifests(s)).toBe(1);

  // the owner goes to bettracker's tab and settles a bet; this tab is hidden meanwhile
  await tab(page, "hidden");
  s.days[DAY] = answer(DAY, 3, "Settled");
  await page.clock.fastForward("05:00");
  expect(s.asked).toEqual([DAY]);

  await tab(page, "visible");
  await expect.poll(() => titles(page)).toEqual(["Settled 1", "Settled 2", "Settled 3"]);
  expect(s.asked).toEqual([DAY, DAY]);
  await expect(widget(page)).toHaveAttribute("data-state", "ready");
});

test("the refresh mark asks again; an unchanged answer draws nothing again; at most one request per day every 30 seconds, whatever asks", async ({ page }) => {
  await page.clock.install({ time: NOON });
  const s = await standIn(page, { [DAY]: answer(DAY, 4, "Bet") });
  await openBoard(page);
  await place(page, DAY);
  await expect(cardsOf(page)).toHaveCount(4);
  const mark = widget(page).getByTestId("bets-refresh");
  await expect(mark).toHaveAttribute("title", "Get the bets from bettracker again");

  // 31 seconds later, a click: asked again; the same stamp back, so not one card is drawn again
  const before = await draws(page);
  await cardsOf(page).first().evaluate((el) => void ((el as any).__same = true));
  await page.clock.fastForward(31_000);
  await mark.click();
  await expect.poll(() => s.asked.length).toBe(2);
  await page.waitForTimeout(400);
  expect(await draws(page)).toBe(before);
  expect(await cardsOf(page).first().evaluate((el) => (el as any).__same)).toBe(true);
  await expect(widget(page)).not.toHaveAttribute("data-waiting", /.*/);

  // the bets change; clicks, the tab coming back and the page opened again, all within 30 seconds: no request yet
  s.days[DAY] = answer(DAY, 5, "New");
  await mark.click();
  await mark.click();
  await tab(page, "hidden");
  await tab(page, "visible");
  await page.evaluate(() => {
    const e = (window as any).editor;
    const first = e.getCurrentPageId();
    e.createPage({ id: "page:two", name: "Two" });
    e.setCurrentPage("page:two");
    e.setCurrentPage(first);
  });
  await expect(cardsOf(page)).toHaveCount(4);
  await page.clock.fastForward(25_000);
  await page.waitForTimeout(300);
  expect(s.asked.length).toBe(2);
  await expect(widget(page)).toHaveAttribute("data-waiting", "true");
  await expect(widget(page).getByTestId("bets-refresh")).toHaveAttribute("title", /asked again in a few seconds/);

  // once the 30 seconds are over it is asked, once, by itself: the new bets
  await page.clock.fastForward(6_000);
  await expect(cardsOf(page)).toHaveCount(5);
  expect(await titles(page)).toContain("New 5");
  expect(s.asked.length).toBe(3);
  await expect(widget(page)).not.toHaveAttribute("data-waiting", /.*/);
  await page.clock.fastForward("02:00");
  expect(s.asked.length).toBe(3);
});

test("opening the widget's page asks again: back on its page after a while, the cards are the new ones", async ({ page }) => {
  await page.clock.install({ time: NOON });
  const s = await standIn(page, { [DAY]: answer(DAY, 2, "Old") });
  await openBoard(page);
  await place(page, DAY);
  await expect(cardsOf(page)).toHaveCount(2);
  const first = await page.evaluate(() => {
    const e = (window as any).editor;
    const first = e.getCurrentPageId() as string;
    e.createPage({ id: "page:two", name: "Two" });
    e.setCurrentPage("page:two");
    return first;
  });
  s.days[DAY] = answer(DAY, 3, "Fresh");
  // on the other page the widget is not drawn: nothing is asked, however long
  await page.clock.fastForward("10:00");
  expect(s.asked).toEqual([DAY]);
  await page.evaluate((id) => void (window as any).editor.setCurrentPage(id), first);
  await expect(cardsOf(page)).toHaveCount(3);
  expect(await titles(page)).toEqual(["Fresh 1", "Fresh 2", "Fresh 3"]);
  expect(s.asked).toEqual([DAY, DAY]);
});

test("after logging in to bettracker from \"Log in to bettracker\", coming back to the tab shows the cards", async ({ page, context }) => {
  await page.clock.install({ time: NOON });
  const s = await standIn(page, { [DAY]: 401 });
  await openBoard(page);
  await place(page, DAY);
  await expect(widget(page)).toHaveAttribute("data-state", "login");

  // the login page opens in a new tab; the owner logs in there, which takes a while, and comes back
  const popup = context.waitForEvent("page");
  await widget(page).getByTestId("bets-login").click();
  const login = await popup;
  expect(new URL(login.url()).pathname).toBe("/bets/login");
  await tab(page, "hidden");
  s.days[DAY] = answer(DAY, 3, "Mine");
  await login.close();
  await page.bringToFront();
  await page.clock.fastForward(40_000);
  await tab(page, "visible");
  await expect(cardsOf(page)).toHaveCount(3);
  await expect(widget(page)).toHaveAttribute("data-state", "ready");

  // a quick login (back within 30 seconds of the last request): the cards come by themselves when the 30 seconds are over
  s.days[DAY] = 401;
  await page.clock.fastForward(31_000);
  await widget(page).getByTestId("bets-refresh").click();
  await expect(widget(page)).toHaveAttribute("data-state", "login");
  await tab(page, "hidden");
  s.days[DAY] = answer(DAY, 2, "Quick");
  await page.clock.fastForward(5_000);
  await tab(page, "visible");
  await expect(widget(page)).toHaveAttribute("data-state", "login");
  await page.clock.fastForward(26_000);
  await expect(cardsOf(page)).toHaveCount(2);
  expect(await titles(page)).toEqual(["Quick 1", "Quick 2"]);
});

test("a newer betkit is picked up when the tab comes back (looked for at most every 5 minutes): the widgets draw again with it", async ({ page }) => {
  await page.clock.install({ time: NOON });
  const s = await standIn(page, { [DAY]: answer(DAY, 3) });
  await openBoard(page);
  await place(page, DAY);
  await expect(widget(page)).toHaveAttribute("data-kit-version", "9.9.9");
  await expect(widget(page).locator('[data-kit-mark="A"]')).toHaveCount(1);
  expect(manifests(s)).toBe(1);

  // bettracker deploys a new card design
  s.kit = { version: "9.9.10", file: "fixture-kit-B", mark: "B" };
  // back within 5 minutes: the kit is not looked for yet
  await page.clock.fastForward("01:00");
  await tab(page, "hidden");
  await tab(page, "visible");
  await expect.poll(() => s.asked.length).toBe(2);
  expect(manifests(s)).toBe(1);
  await expect(widget(page)).toHaveAttribute("data-kit-version", "9.9.9");

  await page.clock.fastForward("05:00");
  await tab(page, "hidden");
  await tab(page, "visible");
  await expect(widget(page)).toHaveAttribute("data-kit-version", "9.9.10");
  await expect(widget(page).locator('[data-kit-mark="B"]')).toHaveCount(1);
  await expect(cardsOf(page)).toHaveCount(3);
  await expect(page.locator("link[data-betkit]")).toHaveAttribute("href", "/bets/betkit/fixture-kit-B.css");
  await expect(page.locator("[data-betkit][data-href]")).toHaveCount(1);
  expect(manifests(s)).toBe(2);
  // the new kit is the one this browser starts with next time
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("gauntlet:betkit")!).js)).toBe("/bets/betkit/fixture-kit-B.js");
});
