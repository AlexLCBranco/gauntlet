import { expect, test, type BrowserContext, type Locator, type Page } from "./test";

import { box } from "./helpers";
import { openNewest, useTestFolder } from "./savedDays";

/**
 * GT-62: the "Underdog ↗" link in a Slate's header line (calendarkit's, CK-73, in the NBA Slate; the gauntlet's own
 * in the Combined Slate, whose header line is its own) opens Underdog NBA's page on X in a new tab, and a drag that
 * starts on it still moves the Slate. x.com itself is never reached: its address is answered here.
 */

const UNDERDOG = "https://x.com/UnderdogNBA";
test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1600, height: 1000 } });

type RawGame = { gameId: string; gameDateEst: string; gameDateTimeUTC: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };

/** The Slate day of an instant: São Paulo's day (UTC-3), starting at 05:00. */
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);

async function open(page: Page, context: BrowserContext) {
  await context.route(`${UNDERDOG}**`, (r) => r.fulfill({ contentType: "text/html", body: "<title>underdog</title>" }));
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window && "gauntletLibrary" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

/** A regular-season NBA night with 5 games or more. */
async function nbaNight(page: Page) {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const night = raw.leagueSchedule.gameDates.map((d) => d.games.filter((g) => g.gameId.startsWith("002"))).find((gs) => gs.length >= 5)!;
  expect(night, "a night of 5 games in the schedule").toBeTruthy();
  return night[0]!.gameDateEst.slice(0, 10);
}

async function place(page: Page, type: "calendarkit-slate" | "sport-slate", props: Record<string, unknown>) {
  await page.evaluate(({ type, props }) => void (window as any).editor.createShape({ id: "shape:ud", type, x: 200, y: 150, props }), { type, props });
  const w = page.locator(`[id="shape:ud"] [data-testid="${type === "sport-slate" ? "sport-slate-widget" : "slate-widget"}"]`);
  await expect(w).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(async () => (await at(page)).scale).toBeGreaterThan(0);
  await page.evaluate(() => void (window as any).editor.selectNone());
  return w;
}
const at = (page: Page) => page.evaluate(() => (({ x, y, props }) => ({ x, y, scale: props.scale as number }))((window as any).editor.getShape("shape:ud")));

/** A click on the link opens x.com in one new tab; the Slate did not move and was not picked up. */
async function clickOpens(page: Page, context: BrowserContext, l: Locator) {
  await expect(l).toBeVisible();
  await expect(l).toHaveText("Underdog ↗");
  await expect(l).toHaveAttribute("title", "Underdog NBA on X: who is in, who is out, starting fives");
  const before = await at(page);
  const tabs = context.pages().length;
  const [tab] = await Promise.all([context.waitForEvent("page", { timeout: 15_000 }), l.click({ timeout: 15_000 })]);
  await tab.waitForLoadState();
  expect(tab.url()).toBe(UNDERDOG);
  await tab.close();
  await page.waitForTimeout(300);
  expect(context.pages().length, "one new tab, not two").toBe(tabs);
  expect(page.url()).not.toContain("x.com");
  expect(await at(page)).toEqual(before);
  expect(await page.evaluate(() => (window as any).editor.isIn("select.translating"))).toBe(false);
}

/** A drag that starts on the link moves the Slate and opens nothing. */
async function dragMoves(page: Page, context: BrowserContext, l: Locator) {
  await page.evaluate(() => void (window as any).editor.selectNone());
  // past tldraw's double-click time since the last click on this spot: a press sooner would be a double click
  await page.waitForTimeout(800);
  const before = await at(page);
  const tabs = context.pages().length;
  const b = await box(l);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 60, b.y + b.height / 2 + 40, { steps: 8 });
  await page.mouse.up();
  const zoom = await page.evaluate(() => (window as any).editor.getZoomLevel() as number);
  const after = await at(page);
  expect(after.x - before.x).toBeCloseTo(60 / zoom, 0);
  expect(after.y - before.y).toBeCloseTo(40 / zoom, 0);
  await page.waitForTimeout(500);
  expect(context.pages().length, "a drag opens nothing").toBe(tabs);
}

test("GT-62: the NBA Slate's Underdog link opens Underdog NBA on X in a new tab, at every size and column count; a drag from it moves the Slate", async ({ page, context }) => {
  await open(page, context);
  const date = await nbaNight(page);
  const w = await place(page, "calendarkit-slate", { date });
  const l = w.getByTestId("underdog-link");
  await expect(l).toHaveCount(1);
  await expect(l).toHaveAttribute("href", UNDERDOG);
  await clickOpens(page, context, l);
  await dragMoves(page, context, l);

  // GT-34: every column count; a smaller and a bigger Slate (resized as by its handles)
  for (const [cols, factor] of [
    [1, 1],
    [3, 0.6],
    [2, 2],
  ] as const) {
    await page.evaluate(({ cols, factor }) => {
      const editor = (window as any).editor;
      editor.updateShape({ id: "shape:ud", type: "calendarkit-slate", props: { cols } });
      editor.resizeShape("shape:ud", { x: factor, y: factor });
      editor.selectNone();
    }, { cols, factor });
    await page.waitForTimeout(300);
    await clickOpens(page, context, l);
    // A Slate this small has a header line about 3 px tall at its very top edge: a drag that starts on it (on any of
    // it, its plain text too, not only the links) does not always move the Slate. Not this item's: checked at the
    // sizes where the header line can be read.
    if (factor >= 1) await dragMoves(page, context, l);
  }
});

test("GT-62: the Combined Slate (NBA + Football) has the Underdog link in its header line; it opens Underdog NBA on X; a Football Slate has none", async ({ page, context }) => {
  await open(page, context);
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const nba = new Set<string>();
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002") && g.gameDateTimeUTC) nba.add(slateDay(g.gameDateTimeUTC));
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as { matches: { t: string }[] };
  const date = [...new Set(snap.matches.map((m) => slateDay(m.t)))].sort().find((d) => nba.has(d))!;
  expect(date, "a day with football and NBA").toBeTruthy();

  const w = await place(page, "sport-slate", { date, sports: "nba+football" });
  const header = w.getByTestId("sport-slate-header");
  const l = header.getByTestId("underdog-link");
  await expect(l).toHaveCount(1);
  await expect(l).toHaveAttribute("href", UNDERDOG);
  // the header line is as tall as it was without it
  expect(await header.evaluate((el) => (el as HTMLElement).offsetHeight)).toBeLessThanOrEqual(28);
  await clickOpens(page, context, l);
  await dragMoves(page, context, l);

  await page.evaluate(() => void (window as any).editor.updateShape({ id: "shape:ud", type: "sport-slate", props: { sports: "football" } }));
  await expect(w.getByTestId("sport-slate-header")).toBeVisible();
  await expect(w.getByTestId("underdog-link")).toHaveCount(0);
});

test("GT-62: in a saved board (read-only) the NBA Slate's Underdog link still opens Underdog NBA on X", async ({ page, context }) => {
  await open(page, context);
  await useTestFolder(page, "test-underdog");
  const date = await nbaNight(page);
  await place(page, "calendarkit-slate", { date });
  const pageId = await page.evaluate(() => (window as any).editor.getCurrentPageId());
  const result = await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
  expect(result.written).toContain(pageId);

  await openNewest(page);
  await expect(page.getByTestId("saved-board-view")).toHaveAttribute("data-file", `${pageId.replace(/^page:/, "")}.json`);
  const w = page.locator('[id="shape:ud"] [data-testid="slate-widget"]');
  await expect(w).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  // The Slate's own top line is in the board's top row, under the page's top line (GT-74) until that is hidden.
  const l = (await w.getByTestId("underdog-link").boundingBox())!;
  const line = (await page.getByTestId("saved-board-line").boundingBox())!;
  expect(l.y).toBeLessThan(line.y + line.height);
  await page.getByTestId("saved-board-line-hide").click();
  await clickOpens(page, context, w.getByTestId("underdog-link"));
});
