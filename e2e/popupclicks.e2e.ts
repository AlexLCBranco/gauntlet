import { expect, test, type Locator, type Page } from "./test";

import { box } from "./helpers";

/**
 * GT-67: what can be clicked inside a Slate's pop-up works on the whiteboard as on the sites. The pointer goes from the
 * chip straight to the thing in its pop-up, as a hand does (crossing the cards and chips on the way); the pop-up is
 * still there 500 ms later; a click asks for a new tab with that thing's link; the Slate is not picked or moved; with
 * the draw tool in hand nothing is drawn. NBA: a "4in6"-style stretch's day squares (calendarkit lets the pointer
 * through all of that tip but its squares: on the way the pointer fell on other chips, whose tips replaced it) and the
 * streak pop-up's top link (a diagonal trip that crosses the next chips: GT-67's aiming, src/slate/popupAim.ts).
 * Football: the streak's games, the season series' squares, the "⋯" links. Sizes 0.6, 1 and 1.6, and page zooms.
 * (The Bets and Stats widgets have no pop-ups: only the browser's own hover titles.)
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

const EMPTY = { x: 1900, y: 1060 };
const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

type Game = { gameId: string; gameDateEst: string; gameStatus: number; homeTeam: { teamTricode: string }; awayTeam: { teamTricode: string } };

/** A finished night past the season's first two weeks with a team on its 3rd game in 4 days (a stretch chip with day squares). */
async function stretchNight(page: Page) {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as { leagueSchedule: { gameDates: { games: Game[] }[] } };
  const games = raw.leagueSchedule.gameDates.flatMap((d) => d.games).filter((g) => g.gameId.startsWith("002"));
  const on = (date: string) => games.filter((g) => g.gameDateEst.startsWith(date));
  const dates = [...new Set(games.map((g) => g.gameDateEst.slice(0, 10)))].sort();
  const plays = (tri: string, date: string) => on(date).some((g) => g.homeTeam.teamTricode === tri || g.awayTeam.teamTricode === tri);
  for (const date of dates.slice(14).reverse()) {
    if (![0, 1, 2, 3, 4, 5, 6].every((n) => on(addDays(date, -n)).every((g) => g.gameStatus === 3))) continue;
    for (const g of on(date))
      for (const tri of [g.awayTeam.teamTricode, g.homeTeam.teamTricode]) if ([1, 2, 3].filter((n) => plays(tri, addDays(date, -n))).length >= 2) return { date, gameId: g.gameId };
  }
  throw new Error("no night with a 3-in-4 stretch in the schedule");
}

/** The busiest football day of the served snapshot. */
async function footballDay(page: Page) {
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as { matches: { t: string; tbd?: boolean }[] };
  const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);
  const by: Record<string, number> = {};
  for (const m of snap.matches) if (!m.tbd) by[slateDay(m.t)] = (by[slateDay(m.t)] ?? 0) + 1;
  return Object.keys(by).sort((a, b) => by[b]! - by[a]! || a.localeCompare(b))[0]!;
}

/** The whiteboard with one Slate (`sports`: undefined = the NBA Slate) drawn at `scale`, the page at `zoom`, nothing selected. */
async function open(page: Page, date: string, scale: number, sports?: string, zoom = 1) {
  await page.context().route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }));
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate(
    ({ date, sports }) =>
      void (window as any).editor.createShape(
        sports ? { id: "shape:s", type: "sport-slate", x: 40, y: 40, props: { date, sports }, meta: { corner: true } } : { id: "shape:s", type: "calendarkit-slate", x: 40, y: 40, props: { date } },
      ),
    { date, sports },
  );
  const w = page.locator(`[id="shape:s"] [data-testid="${sports ? "sport-slate-widget" : "slate-widget"}"]`);
  await expect(w).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => (window as any).editor.getShape("shape:s").props.scale > 0)).toBe(true);
  // A Slate bigger than the window comes from a bigger window (a corner stops at the page's edge): sized in one that
  // holds it, then the window is made smaller. The page stays as big as the Slate, so the view can scroll to all of it.
  const { width, height } = page.viewportSize()!;
  const size = await page.evaluate((scale) => {
    const { w, h, scale: was } = (window as any).editor.getShape("shape:s").props;
    return { w: (w / was) * scale, h: (h / was) * scale };
  }, scale);
  const pageWidth = () => page.evaluate(() => (window as any).editor.getCameraOptions().constraints.bounds.w as number);
  const big = { width: Math.max(width, Math.ceil(size.w) + 80), height: Math.max(height, Math.ceil(size.h) + 80) };
  await page.setViewportSize(big);
  await expect.poll(pageWidth).toBeGreaterThanOrEqual(big.width);
  await page.evaluate(
    ({ scale, size }) => {
      const e = (window as any).editor;
      const s = e.getShape("shape:s");
      e.updateShape({ id: s.id, type: s.type, props: { scale, ...size } });
    },
    { scale, size },
  );
  await page.setViewportSize({ width, height });
  await expect.poll(() => page.evaluate(() => (window as any).editor.getViewportScreenBounds().w as number)).toBe(width);
  await page.evaluate((zoom) => {
    const e = (window as any).editor;
    e.setCamera({ x: 0, y: 0, z: zoom });
    e.selectNone();
  }, zoom);
  await page.waitForTimeout(400);
  return w;
}

const shapeState = (page: Page) =>
  page.evaluate(() => {
    const e = (window as any).editor;
    const s = e.getShape("shape:s");
    return { x: s.x as number, y: s.y as number, selected: e.getSelectedShapeIds() as string[], shapes: e.getCurrentPageShapeIds().size as number };
  });

/**
 * The view scrolled so `chip` is inside the window, when it is not, as a person would. The test's night is the newest
 * one that fits, so its game's card can be in the right-hand column: at size 1.6 (or the page zoomed to 1.6) that chip
 * starts past the window's right edge. (Not by moving the Slate: keepInside.ts puts it back on the page.)
 */
async function intoView(page: Page, chip: Locator) {
  const c = await box(chip);
  const vw = page.viewportSize()!.width;
  const vh = page.viewportSize()!.height;
  if (c.x >= 0 && c.y >= 0 && c.x + c.width <= vw && c.y + c.height <= vh) return;
  await page.evaluate(
    ({ dx, dy }) => {
      const e = (window as any).editor;
      const c = e.getCamera();
      e.setCamera({ x: c.x + dx / c.z, y: c.y + dy / c.z, z: c.z });
    },
    { dx: vw / 2 - (c.x + c.width / 2), dy: vh / 2 - (c.y + c.height / 2) },
  );
  await page.waitForTimeout(250);
  const d = await box(chip);
  expect(d.x >= 0 && d.x + d.width <= vw && d.y >= 0 && d.y + d.height <= vh, "the chip is inside the window").toBe(true);
}

/**
 * Pointer onto `chip`, then straight to `target` (in the pop-up `pop`) in 10 steps; after 500 ms the pop-up and the
 * target are still there; a click asks for one new tab, with `href`; the Slate is not picked or moved, nothing drawn.
 */
async function clickInPopup(page: Page, chip: Locator, pop: Locator, target: Locator, href: (t: Locator) => Promise<string>, what: string) {
  await page.mouse.move(EMPTY.x, EMPTY.y, { steps: 2 });
  await page.waitForTimeout(250);
  await intoView(page, chip);
  const before = await shapeState(page);
  const c = await box(chip);
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2, { steps: 4 });
  await expect(target, `${what}: its pop-up opens`).toBeVisible();
  const want = await href(target);
  const t = await box(target);
  await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2, { steps: 10 });
  await page.waitForTimeout(500);
  await expect(pop, `${what}: the pop-up is still open with the pointer on it`).toBeVisible();
  await expect(target, `${what}: still there`).toBeVisible();
  const tabs: string[] = [];
  const seen = (p: Page) => void tabs.push(p.url());
  page.context().on("page", seen);
  const [tab] = await Promise.all([page.context().waitForEvent("page", { timeout: 10_000 }), (async () => (await page.mouse.down(), await page.mouse.up()))()]);
  await tab.waitForLoadState();
  await page.waitForTimeout(300);
  page.context().off("page", seen);
  expect(tab.url(), `${what}: the new tab is its link`).toBe(want);
  expect(tabs.length, `${what}: one tab`).toBe(1);
  await tab.close();
  const after = await shapeState(page);
  expect(after, `${what}: the Slate is not picked or moved, nothing drawn`).toEqual({ ...before, selected: [] });
  await page.keyboard.press("Escape");
  await page.mouse.move(EMPTY.x, EMPTY.y, { steps: 2 });
}

const attr = (name: string) => (l: Locator) => l.evaluate((e, n) => (e.closest(`[${n}]`) as HTMLAnchorElement).href, name);

async function nbaChecks(page: Page, w: Locator, gameId: string) {
  const pops = page.getByTestId("slate-popups");
  // the stretch chip ("4in6"): a day square of its tip
  const tip = pops.getByTestId("tooltip");
  await clickInPopup(page, w.locator(`[data-game-id="${gameId}"] [data-testid="fatigue"][data-tip-days]`).first(), tip, tip.getByTestId("tip-game").first(), attr("href"), "a stretch's day square");
  // the streak pop-up's top link, right of the chip: the trip crosses the next chips
  const streak = pops.getByTestId("streak-popup");
  await clickInPopup(page, w.locator('[data-testid="slate-streak"][data-streak]').first(), streak, streak.getByTestId("popup-injuries"), attr("href"), "the streak pop-up's injuries link");
  // a game of the season series
  const series = pops.getByTestId("series-popup");
  await clickInPopup(page, w.locator('[data-testid="series-chip"]').first(), series, series.locator("a[data-testid=series-link], a[data-testid=series-past-link]").first(), attr("href"), "a season-series game");
}

async function footballChecks(page: Page, w: Locator) {
  const streak = page.getByTestId("streak-popup");
  // (a streak row has no box of its own: its cells sit in the pop-up's grid)
  await clickInPopup(page, w.locator('.fk-card [data-testid="streak"][data-streak]').first(), streak, streak.getByTestId("streak-row").first().locator(".fk-streak-opp"), attr("href"), "a game of the streak");
  const series = page.getByTestId("series-popup");
  await clickInPopup(page, w.locator('.fk-card [data-testid="series-chip"]').first(), series, series.locator("a.fk-series-sq").first(), attr("href"), "a season-series square");
  const links = page.getByTestId("game-links-popup");
  await clickInPopup(page, w.locator('.fk-card [data-testid="game-menu"]').first(), links, links.locator("a.fk-game-link").first(), attr("href"), "a link of the ⋯ pop-up");
}

for (const scale of [0.6, 1, 1.6]) {
  test(`GT-67: NBA Slate at size ${scale}: a stretch's day square, the streak pop-up's link and a season-series game open from their pop-ups; the Slate is not picked or moved`, async ({ page }) => {
    const n = await stretchNight(page);
    const w = await open(page, n.date, scale);
    await nbaChecks(page, w, n.gameId);
  });

  test(`GT-67: Football Slate at size ${scale}: a streak game, a season-series square and a ⋯ link open from their pop-ups; the Slate is not picked or moved`, async ({ page }) => {
    const w = await open(page, await footballDay(page), scale, "football");
    await footballChecks(page, w);
  });
}

for (const zoom of [0.6, 1.6])
  test(`GT-67: NBA Slate on a page zoomed to ${zoom}: the pop-ups' links still open`, async ({ page }) => {
    const n = await stretchNight(page);
    const w = await open(page, n.date, 1, undefined, zoom);
    await nbaChecks(page, w, n.gameId);
  });

test("GT-67: NBA + Football Slate: the NBA and the football pop-ups' links open; the Slate is not picked or moved", async ({ page }) => {
  const n = await stretchNight(page);
  const w = await open(page, n.date, 1, "nba+football");
  await nbaChecks(page, w, n.gameId);
  await page.evaluate(() => (window as any).editor.deleteShape("shape:s"));
  const f = await open(page, await footballDay(page), 1, "nba+football");
  await footballChecks(page, f);
});

test("GT-67: with the draw tool in hand, a click in a pop-up opens its link and draws nothing", async ({ page }) => {
  const n = await stretchNight(page);
  const w = await open(page, n.date, 1);
  await page.evaluate(() => (window as any).editor.setCurrentTool("draw"));
  await nbaChecks(page, w, n.gameId);
  expect(await page.evaluate(() => (window as any).editor.getCurrentToolId())).toBe("draw");
  await page.evaluate(() => (window as any).editor.deleteShape("shape:s"));
  const f = await open(page, await footballDay(page), 1, "football");
  await page.evaluate(() => (window as any).editor.setCurrentTool("draw"));
  await footballChecks(page, f);
});
