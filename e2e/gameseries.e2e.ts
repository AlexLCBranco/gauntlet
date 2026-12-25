import { answer, standIn, type Answer } from "./betsStandIn";
import { box, whiteboardSaved } from "./helpers";
import { BEFORE, DAY, feed, GAME, GAME_DB, openGameBoard } from "./rostersStandIn";
import { expect, test, type Page } from "./test";

/**
 * GT-95: the season series on a game board: always in the bar (which game, who leads, a square a game), calendarkit's own
 * pop-up on hover, and a click puts it on the board as a box that stays until its ✕. The game is the real Knicks @
 * Cavaliers of 21 December 2026, the fourth of four, with Hoop Rotations' saved files (Brunson is out).
 */

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1920, height: 950 } });
test.setTimeout(120_000);

const strip = (page: Page) => page.getByTestId("game-series");
const seriesBox = (page: Page) => page.getByTestId("series-box");
const popup = (page: Page) => page.getByTestId("slate-popups").getByTestId("series-popup");
const near = (a: { x: number; y: number }, b: { x: number; y: number }) => expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.x},${a.y} is at ${b.x},${b.y}`).toBeLessThan(2);

/** As full as the bar gets: odds, a bet on the game, its chat. */
async function open(page: Page) {
  const f = await feed(page);
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ json: { date: new URL(r.request().url()).searchParams.get("date"), games: { "NYK@CLE": { away: 12.15, home: 11.72, provider: "Test" } }, finals: {}, live: false } }));
  const a = answer(DAY, 1);
  await standIn(page, { [DAY]: { ...a, cards: [{ ...a.cards[0]!, game: "NYK @ CLE" }] } as unknown as Answer });
  await openGameBoard(page, BEFORE);
  await expect(strip(page)).toBeVisible({ timeout: 30_000 });
  return f;
}

test("GT-95: the bar says the series and shows a square a game, whole, at 72 px; the hover is calendarkit's pop-up", async ({ page }, info) => {
  await open(page);
  await expect(page.getByTestId("game-series-words")).toHaveText("Game 4 of 4 · Series split 2–2");
  await expect(page.getByTestId("game-series-square")).toHaveText(["NYK", "CLE", "NYK", "CLE"]);
  await expect(page.getByTestId("game-series-square").nth(3)).toHaveAttribute("data-here");
  await expect(page.locator(".gs-game-bar [data-gs-bets]")).toBeVisible();
  const bar = page.getByTestId("game-strip");
  expect((await box(bar)).height).toBe(72);
  // nothing cut: the bar does not scroll, and its parts stand side by side
  expect(await bar.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  const parts = await page.evaluate(() => [".gs-bar-where", ".ck-slate-info", ".ck-gnote", ".ck-gnote-head", ".ck-marks", ".ck-slate-underdog", ".gs-bar-series", ".gs-bar-links"].map((s) => document.querySelector(`.gs-game-bar ${s}`)!.getBoundingClientRect()).map((r) => [r.left, r.right, r.top, r.bottom]));
  for (let i = 1; i < parts.length; i++) expect(parts[i]![0], `part ${i}`).toBeGreaterThanOrEqual(parts[i - 1]![1]! - 1);
  for (const p of parts) expect(p[2]! >= 0 && p[3]! <= 72 && p[1]! <= 1920).toBe(true);
  await strip(page).hover();
  await expect(popup(page)).toBeVisible();
  await expect(popup(page).getByTestId("series-square")).toHaveCount(4);
  await info.attach("bar", { body: await page.screenshot({ path: info.outputPath("hover.png") }), contentType: "image/png" });
  await page.mouse.move(900, 700, { steps: 4 });
  await expect(popup(page)).toHaveCount(0);

  // a hidden score is not told by the series
  await page.getByTestId("game-bar-scores").click();
  await expect(page.getByTestId("game-series-words")).toHaveText("Game 4 of 4 · NYK leads 2–1");
  await expect(page.getByTestId("game-series-square").nth(3)).toHaveText("");
  await strip(page).click();
  await expect(seriesBox(page).locator(".ck-series-current .ck-series-score")).toBeHidden();
  await expect(seriesBox(page).getByTestId("series-status")).toBeHidden();
  await page.getByTestId("game-bar-scores").click();
  await expect(seriesBox(page).locator(".ck-series-current .ck-series-score")).toBeVisible();
});

test("GT-95: a click puts the box on the board: dragged, on every page, after a reload, until its ✕; it is no shape", async ({ page }, info) => {
  await open(page);
  await strip(page).click();
  const b = seriesBox(page);
  await expect(b).toBeVisible();
  await expect(popup(page)).toHaveCount(0);
  await expect(b.getByTestId("series-square")).toHaveCount(4);
  await expect(b.getByTestId("series-box-played").filter({ hasText: "Brunson" })).toHaveText("Brunson played all 3", { timeout: 20_000 });
  // one a board: a second click makes no other, and the hover says nothing twice
  await strip(page).click();
  await expect(b).toHaveCount(1);
  await expect(popup(page)).toHaveCount(0);

  // dragged, also by a game's square, which then opens nothing
  let tabs = 0;
  page.context().on("page", () => tabs++);
  const from = await box(b.getByTestId("series-square").nth(1));
  const was = await box(b);
  await page.mouse.move(from.x + 40, from.y + 40);
  await page.mouse.down();
  await page.mouse.move(700, 500, { steps: 8 });
  await page.mouse.up();
  const at = await box(b);
  near(at, { x: was.x + 700 - from.x - 40, y: was.y + 500 - from.y - 40 });
  await page.waitForTimeout(300);
  expect(tabs).toBe(0);
  await page.screenshot({ path: info.outputPath("box.png") });

  // no shape: nothing on the page, not picked by Ctrl+A or a marquee drawn round it, and not deleted
  await page.mouse.move(at.x - 60, at.y - 40);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width + 40, at.y + at.height + 40, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Delete");
  expect(await page.evaluate(() => [(window as any).editor.getCurrentPageShapes().length, (window as any).editor.getSelectedShapeIds().length])).toEqual([0, 0]);
  await expect(b).toBeVisible();

  // a game that is over opens on Hoop Rotations, in a new tab, and says so
  const href = "https://rotationkit.vercel.app/?game=0022600191";
  await b.getByTestId("series-link").first().hover();
  await expect(b.getByTestId("series-link").first()).toHaveAttribute("title", "Open on Hoop Rotations");
  await page.context().route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }));
  const [tab] = await Promise.all([page.context().waitForEvent("page"), b.getByTestId("series-link").first().click()]);
  await tab.waitForLoadState("commit");
  expect(tab.url()).toBe(href);
  await tab.close();

  // every page, and after a reload
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByTestId("page-position")).toContainText("2 / 2");
  near(await box(b), at);
  await whiteboardSaved(page, GAME_DB);
  await page.reload();
  await expect(b.getByTestId("series-square")).toHaveCount(4, { timeout: 30_000 });
  near(await box(b), at);
  // a smaller window: still whole in it, and back in its place after
  await page.setViewportSize({ width: 1000, height: 600 });
  await expect.poll(async () => { const r = await box(b); return r.x + r.width <= 1000 && r.y + r.height <= 600; }).toBe(true);
  await page.setViewportSize({ width: 1920, height: 950 });
  await expect.poll(async () => Math.round((await box(b)).x)).toBe(Math.round(at.x));

  await page.getByTestId("series-box-close").click();
  await expect(b).toHaveCount(0);
  await page.reload();
  await expect(strip(page)).toBeVisible({ timeout: 30_000 });
  await expect(b).toHaveCount(0);
});

test("GT-95: who is out: the owner's marks count, no roster says nothing, and from the start on it stays as it was", async ({ page }) => {
  const f = await open(page);
  await strip(page).click();
  const played = seriesBox(page).getByTestId("series-box-played");
  await expect(played.filter({ hasText: "Brunson" })).toHaveCount(1, { timeout: 20_000 });
  const mark = (status: string) =>
    page.evaluate(([day, s]) => {
      localStorage.setItem("gauntlet:player-marks", JSON.stringify({ [day!]: { "jalen brunson": { status: s, full: "Jalen Brunson", team: "NYK" }, "josh hart": { status: "out", full: "Josh Hart", team: "NYK" } } }));
      window.dispatchEvent(new StorageEvent("storage", { key: "gauntlet:player-marks" }));
    }, [DAY, status]);
  await mark("playing");
  await expect(played).toHaveText([/^Hart played/]);
  await mark("out");
  await expect(played).toHaveCount(2);

  // the game has started; ESPN's list has nobody any more: the box still says who was out
  f.hurt = [];
  const asked = f.injuriesAsked;
  await page.clock.setFixedTime(new Date("2026-12-22T15:00:00Z"));
  await page.reload();
  await expect(played).toHaveCount(2, { timeout: 30_000 });
  expect(f.injuriesAsked).toBe(asked);

  // Hoop Rotations is down and nothing is kept: no line, never a guess
  f.down = true;
  await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("gauntlet:rosters:list")).forEach((k) => localStorage.removeItem(k)));
  await page.reload();
  await expect(seriesBox(page).getByTestId("series-square")).toHaveCount(4, { timeout: 30_000 });
  await expect(played).toHaveCount(0);
});

test("GT-95: the main whiteboard has neither the series nor the box", async ({ page }) => {
  await feed(page);
  await page.clock.install({ time: BEFORE });
  await page.goto("/library/");
  await page.evaluate(([id, day]) => localStorage.setItem("gauntlet:game-boards", JSON.stringify({ [id!]: { away: "Knicks", home: "Cavaliers", day, made: 1, series: { x: 300, y: 300 } } })), [GAME, DAY]);
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(strip(page)).toHaveCount(0);
  await expect(seriesBox(page)).toHaveCount(0);
});
