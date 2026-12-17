import { expect, test, type APIRequestContext, type Locator, type Page } from "./test";

import { box } from "./helpers";

/**
 * GT-63: the whiteboard's Slates get calendarkit's CK-85 header (the night's weekday: "SLATE · Wed 16-12 · NBA") and
 * CK-88's click pin: a click on a chip (record, streak, season series) keeps its pop-up open after the pointer leaves,
 * until a click elsewhere, Escape or a second click on the chip. The click neither picks nor moves the Slate; a drag
 * that starts on a chip still picks and moves it (src/slate/hover.tsx). The nights are read from the schedule served.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const weekday = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
const dayMonth = (date: string) => `${date.slice(8, 10)}-${date.slice(5, 7)}`;

/** A night two weeks or more into the season with 5+ games (teams have records, streaks and series). */
async function midSeasonNight(request: APIRequestContext) {
  const raw = (await (await request.get("/calendar/data/schedule.json")).json()) as { leagueSchedule: { gameDates: { games: { gameId: string; gameDateEst: string }[] }[] } };
  const by: Record<string, number> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002")) by[g.gameDateEst.slice(0, 10)] = (by[g.gameDateEst.slice(0, 10)] ?? 0) + 1;
  const dates = Object.keys(by).sort();
  return dates.find((d, k) => k >= 14 && by[d]! >= 5 && by[addDays(d, 1)])!;
}

async function openWhiteboard(page: Page, date: string) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

const shapeOf = (page: Page, id: string) => page.evaluate((id) => (window as any).editor.getShape(id), id) as Promise<{ x: number; y: number }>;
const selected = (page: Page) => page.evaluate(() => (window as any).editor.getSelectedShapeIds() as string[]);

async function placeNba(page: Page, date: string) {
  await page.evaluate((date) => void (window as any).editor.createShape({ id: "shape:nba", type: "calendarkit-slate", x: 100, y: 100, props: { date } }), date);
  const w = page.locator('[id="shape:nba"] [data-testid="slate-widget"]');
  await expect(w).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await page.evaluate(() => (window as any).editor.selectNone());
  return w;
}

async function placeMix(page: Page, date: string) {
  await page.evaluate((date) => void (window as any).editor.createShape({ id: "shape:mix", type: "sport-slate", x: 100, y: 100, props: { date, sports: "nba+football" } }), date);
  const w = page.locator('[id="shape:mix"] [data-testid="sport-slate-widget"]');
  await expect(w).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await page.evaluate(() => (window as any).editor.selectNone());
  return w;
}

const centre = async (l: Locator) => {
  const b = await box(l);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

test("GT-63: the NBA Slate's and the NBA + Football Slate's top lines name the weekday", async ({ page, request }) => {
  const date = await midSeasonNight(request);
  await openWhiteboard(page, date);
  const nba = await placeNba(page, date);
  await expect(nba.getByTestId("slate-header-label")).toHaveText(`SLATE · ${weekday(date)} ${dayMonth(date)} · NBA`);
  await page.evaluate(() => (window as any).editor.deleteShape("shape:nba"));
  const mix = await placeMix(page, date);
  await expect(mix.getByTestId("sport-slate-header-label")).toHaveText(`SLATE · ${weekday(date)} ${dayMonth(date)} · NBA + Football`);
});

for (const kind of ["NBA", "NBA + Football"] as const) {
  test(`GT-63: ${kind} Slate: a click on a chip keeps its pop-up open (not picked, not moved); a second click, a click elsewhere or Escape closes it; a drag from the chip still moves the Slate`, async ({ page, request }) => {
    const date = await midSeasonNight(request);
    await openWhiteboard(page, date);
    const w = kind === "NBA" ? await placeNba(page, date) : await placeMix(page, date);
    const id = kind === "NBA" ? "shape:nba" : "shape:mix";
    const chip = w.locator('.ck-slate-card [data-testid="slate-streak"][data-streak]').first();
    const pop = page.getByTestId("streak-popup");
    const at = await centre(chip);
    const before = await shapeOf(page, id);

    // a click pins it: it stays when the pointer goes away; the Slate is not picked or moved
    await page.mouse.move(at.x, at.y, { steps: 4 });
    await expect(pop).toBeVisible();
    await page.mouse.down();
    // nothing picked while the press could still be a click (no blue box flashing up)
    expect(await selected(page)).toEqual([]);
    await page.mouse.up();
    await expect(pop).toHaveAttribute("data-pinned", "true");
    await page.mouse.move(1900, 1060, { steps: 4 });
    await page.waitForTimeout(400);
    await expect(pop).toBeVisible();
    expect(await selected(page)).toEqual([]);
    expect(await shapeOf(page, id)).toMatchObject({ x: before.x, y: before.y });

    // Escape closes it
    await page.keyboard.press("Escape");
    await expect(pop).toHaveCount(0);

    // a second click on the chip closes it
    await page.mouse.move(at.x, at.y, { steps: 4 });
    await page.mouse.down();
    await page.mouse.up();
    await expect(pop).toHaveAttribute("data-pinned", "true");
    await page.mouse.down();
    await page.mouse.up();
    // and stays closed while the pointer rests on the chip (no hover pop-up coming straight back)
    await page.waitForTimeout(800);
    await expect(pop).toHaveCount(0);

    // a click on empty page closes it
    await page.mouse.down();
    await page.mouse.up();
    await expect(pop).toHaveAttribute("data-pinned", "true");
    await page.mouse.move(1900, 1060, { steps: 4 });
    await page.mouse.down();
    await page.mouse.up();
    await expect(pop).toHaveCount(0);
    expect(await selected(page)).toEqual([]);

    // a drag that starts on the chip picks and moves the Slate, and leaves no pop-up
    await page.mouse.move(at.x, at.y, { steps: 4 });
    await page.mouse.down();
    await page.mouse.move(at.x + 60, at.y + 40, { steps: 8 });
    await page.mouse.up();
    const zoom = await page.evaluate(() => (window as any).editor.getZoomLevel() as number);
    const after = await shapeOf(page, id);
    expect(after.x - before.x).toBeCloseTo(60 / zoom, 0);
    expect(after.y - before.y).toBeCloseTo(40 / zoom, 0);
    expect(await selected(page)).toEqual([id]);
    await page.mouse.move(1900, 1060, { steps: 4 });
    await expect(page.locator('[data-testid="streak-popup"][data-pinned]')).toHaveCount(0);
  });
}
