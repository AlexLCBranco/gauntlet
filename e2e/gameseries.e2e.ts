import { answer, standIn, type Answer } from "./betsStandIn";
import { box, whiteboardSaved } from "./helpers";
import { BEFORE, DAY, feed, GAME, GAME_DB, openGameBoard } from "./rostersStandIn";
import { expect, test, type Page } from "./test";

/**
 * The season series on a game board. GT-131: always in the bar, as the squares of calendarkit's own pop-up, each a link,
 * with who leads beside them. GT-95: a click on who leads puts the pop-up on the board as a box that stays until its ✕. The game is the real Knicks @
 * Cavaliers of 21 December 2026, the fourth of four, with Hoop Rotations' saved files (Brunson is out).
 */

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1920, height: 950 } });
test.setTimeout(120_000);

const strip = (page: Page) => page.getByTestId("game-series");
const words = (page: Page) => page.getByTestId("game-series-words");
const squares = (page: Page) => strip(page).getByTestId("series-square");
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

test("GT-131: the bar shows the squares of every game, whole, at 72 px, without a hover; at 1900 px the note gives the room", async ({ page }, info) => {
  await page.setViewportSize({ width: 1900, height: 950 });
  await open(page);
  await expect(words(page)).toHaveText("Series split 2–2");
  await expect(squares(page)).toHaveCount(4);
  await expect(squares(page).locator(".ck-series-score")).toHaveText(["109–97", "115–107", "121–102", "107–100"]);
  await expect(squares(page).getByTestId("series-match").first()).toHaveText("NYK @ CLE");
  await expect(squares(page).nth(3)).toHaveClass(/ck-series-current/);
  await expect(page.locator(".gs-game-bar [data-gs-bets]")).toBeVisible();
  const bar = page.getByTestId("game-strip");
  expect((await box(bar)).height).toBe(72);
  // nothing cut: the bar does not scroll, its parts stand side by side, and each square holds its lines
  expect(await bar.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  const parts = await page.evaluate(() => [".gs-bar-where", ".ck-slate-info", ".ck-gnote", ".ck-gnote-head", ".ck-marks", ".ck-slate-underdog", ".gs-bar-series", ".gs-bar-links"].map((s) => document.querySelector(`.gs-game-bar ${s}`)!.getBoundingClientRect()).map((r) => [r.left, r.right, r.top, r.bottom]));
  for (let i = 1; i < parts.length; i++) expect(parts[i]![0], `part ${i}`).toBeGreaterThanOrEqual(parts[i - 1]![1]! - 1);
  for (const p of parts) expect(p[2]! >= 0 && p[3]! <= 72 && p[1]! <= 1900).toBe(true);
  for (const width of [1600, 1900]) {
    await page.setViewportSize({ width, height: 950 });
    // the last link of the bar is on screen
    expect(await page.getByTestId("game-bar-selfchat").evaluate((el) => el.getBoundingClientRect().right)).toBeLessThanOrEqual(width);
    expect(
      await squares(page).evaluateAll((els) =>
        els.every((el) => {
          const o = el.getBoundingClientRect();
          return o.top >= 0 && o.bottom <= 72 && [...el.querySelectorAll("span")].every((x) => ((i) => i.left >= o.left && i.right <= o.right && i.top >= o.top && i.bottom <= o.bottom)(x.getBoundingClientRect()));
        }),
      ),
    ).toBe(true);
  }
  // room to write: the note is still there
  expect(parts[2]![1]! - parts[2]![0]!).toBeGreaterThanOrEqual(70);
  await page.screenshot({ path: info.outputPath("bar.png"), clip: { x: 0, y: 0, width: 1900, height: 120 } });
  await squares(page).first().hover();
  await page.waitForTimeout(600);
  await expect(popup(page)).toHaveCount(0);

  // a hidden score is not told by the series
  await page.getByTestId("game-bar-scores").click();
  await expect(words(page)).toHaveText("NYK leads 2–1");
  await expect(squares(page).nth(3).locator(".ck-series-score")).toBeHidden();
  await expect(squares(page).nth(2).locator(".ck-series-score")).toBeVisible();
  await words(page).click();
  await expect(seriesBox(page).locator(".ck-series-current .ck-series-score")).toBeHidden();
  await expect(seriesBox(page).getByTestId("series-status")).toBeHidden();
  await page.getByTestId("game-bar-scores").click();
  await expect(seriesBox(page).locator(".ck-series-current .ck-series-score")).toBeVisible();
});

test("GT-131: one played and three to come; a square opens its game, or that game's board when it has one", async ({ page }) => {
  const FIRST = "0022600191";
  const raw = await (await page.request.get("/calendar/data/schedule.json")).json();
  const series = raw.leagueSchedule.gameDates.flatMap((d: any) => d.games).filter((g: any) => [g.awayTeam.teamTricode, g.homeTeam.teamTricode].sort().join() === "CLE,NYK");
  for (const g of series) {
    if (g.gameId === FIRST) continue;
    Object.assign(g, { gameStatus: 1, gameStatusText: "7:00 pm ET" });
    g.awayTeam.score = g.homeTeam.score = 0;
  }
  await page.context().route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }));
  await page.context().route("**/calendar/data/schedule.json**", (r) => r.fulfill({ json: raw }));
  await open(page);
  await expect(squares(page)).toHaveCount(4);
  await expect(words(page)).toHaveText("NYK leads 1–0");
  await expect(strip(page).locator(".ck-series-played")).toHaveCount(1);
  await expect(strip(page).locator(".ck-series-next")).toHaveCount(3);
  await expect(squares(page).nth(3)).toHaveClass(/ck-series-current/);
  expect((await box(page.getByTestId("game-strip"))).height).toBe(72);
  for (const [i, url] of [[0, "https://hoopsjunkie.io/games/2026-11-07/nyk-vs-cle"], [2, "https://hoopsjunkie.io/games/2026-11-25/cle-vs-nyk"]] as const) {
    const [tab] = await Promise.all([page.context().waitForEvent("page"), squares(page).nth(i).getByTestId("series-link").click()]);
    await tab.waitForLoadState("commit");
    expect(tab.url()).toBe(url);
    await tab.close();
  }

  // the first game gets a board (in another tab): a small mark on its square, and a click opens it here
  const mark = (i: number) => squares(page).nth(i).evaluate((el) => getComputedStyle(el, "::after").content);
  expect(await mark(0)).toBe("none");
  await page.evaluate(([id]) => {
    const key = "gauntlet:game-boards";
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), [id!]: { away: "Knicks", home: "Cavaliers", day: "2026-11-07", made: 2 } }));
    window.dispatchEvent(new StorageEvent("storage", { key }));
  }, [FIRST]);
  await expect.poll(() => mark(0)).toBe('""');
  expect([await mark(1), await mark(3)]).toEqual(["none", "none"]);
  await squares(page).first().getByTestId("series-link").hover();
  await expect(squares(page).first().getByTestId("series-link")).toHaveAttribute("title", "Open this game's board");
  await squares(page).first().getByTestId("series-link").click();
  await page.waitForURL(`**/?game=${FIRST}`);
  await expect(squares(page).first()).toHaveClass(/ck-series-current/, { timeout: 30_000 });
  expect([await mark(0), await mark(3)]).toEqual(["none", '""']);
});

test("GT-95: a click puts the box on the board: dragged, on every page, after a reload, until its ✕; it is no shape", async ({ page }, info) => {
  await open(page);
  await words(page).click();
  const b = seriesBox(page);
  await expect(b).toBeVisible();
  await expect(popup(page)).toHaveCount(0);
  await expect(b.getByTestId("series-square")).toHaveCount(4);
  await expect(b.getByTestId("series-box-played").filter({ hasText: "Brunson" })).toHaveText("Brunson played all 3", { timeout: 20_000 });
  // one a board: a second click makes no other, and the hover says nothing twice
  await words(page).click();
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
  await words(page).click();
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
