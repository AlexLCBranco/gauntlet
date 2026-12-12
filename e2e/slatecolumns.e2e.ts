import { expect, test, type Locator, type Page } from "./test";

import { whiteboardSaved } from "./helpers";

/**
 * GT-34 (owner, 2026-12-10): a Slate's cards in 1, 2 or 3 columns ("Columns: 1 · 2 · 3" in its date bar, 2 at first),
 * and a last row that is not full placed left, in the middle or right ("Last row:", shown only then, left at first).
 * Saved on the Slate, one undo step each; the cards keep their width, the box follows. On the NBA Slate, the Football
 * Slate, My Slate and the NBA + Football Slate (per sport block, the NBA cards never shrink). Fresh profile per test;
 * the schedule and the football snapshot are what the local /calendar and /football serve; live scores and odds are
 * answered "nothing". `window.editor` places and selects the Slate (setup only); every switch is pressed.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);
type RawGame = { gameId: string; gameDateEst: string; gameDateTimeUTC: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };

async function open(page: Page, date: string) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

/** NBA nights by their game count (regular season). */
async function nbaNights(page: Page) {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const by: Record<string, number> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002")) by[g.gameDateEst.slice(0, 10)] = (by[g.gameDateEst.slice(0, 10)] ?? 0) + 1;
  return by;
}
/** Football Slate days by their match count. */
async function footyDays(page: Page) {
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as { matches: { id: string; t: string; tbd?: boolean }[] };
  const by: Record<string, string[]> = {};
  for (const m of snap.matches) if (!m.tbd) (by[slateDay(m.t)] ??= []).push(m.id);
  return by;
}

const NBA = "calendarkit-slate";
const SPORT = "sport-slate";
const widgetOf = (page: Page, id: string, type: string) => page.locator(`[id="${id}"] [data-testid="${type === NBA ? "slate-widget" : "sport-slate-widget"}"]`);
/** Places a Slate (setup), waits until it is drawn and sized, and selects it so its bar shows. */
async function place(page: Page, id: string, type: string, props: Record<string, unknown>) {
  await page.evaluate(({ id, type, props }) => void (window as any).editor.createShape({ id, type, x: 100, y: 120, props }), { id, type, props });
  await expect(widgetOf(page, id, type)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(() => page.evaluate((id) => (window as any).editor.getShape(id).props.scale, id)).toBeGreaterThan(0);
  await select(page, id);
}
async function select(page: Page, id: string) {
  await page.evaluate((id) => void (window as any).editor.select(id), id);
  await expect(page.getByTestId("slate-date-bar")).toBeVisible();
}
const props = (page: Page, id: string) => page.evaluate((id) => (window as any).editor.getShape(id).props, id) as Promise<{ cols: number; lastRow: string; w: number; h: number; scale: number; hideNotes: boolean }>;

/** The cards' (or cells') boxes in the widget's own CSS px (unscaled), in the order drawn. */
const boxes = (l: Locator) =>
  l.evaluateAll((els) => {
    const root = els[0]?.closest<HTMLElement>(".gs-slate");
    if (!root) return [];
    const r = root.getBoundingClientRect();
    const z = r.width / root.offsetWidth;
    return els.map((e) => {
      const b = e.getBoundingClientRect();
      return { x: Math.round((b.left - r.left) / z), y: Math.round((b.top - r.top) / z), w: Math.round(b.width / z), h: Math.round(b.height / z) };
    });
  });
/** How many columns the cards are in: the distinct left edges. */
const columnsOf = async (l: Locator) => new Set((await boxes(l)).map((b) => b.x)).size;

/** Checks the last row (its `left` cards) sits left, in the middle and right, pressing each; each press one undo. */
async function lastRowPlaces(page: Page, id: string, cells: Locator, left: number) {
  const bar = page.getByTestId("slate-date-bar");
  await expect(bar.getByTestId("slate-last-row")).toBeVisible();
  await expect(bar.getByTestId("slate-last-left")).toHaveAttribute("aria-pressed", "true");
  const at = async () => {
    const b = await boxes(cells);
    const track = b[1]!.x - b[0]!.x;
    return { track, first: b[0]!.x, last: b[b.length - left]!.x, lastY: b[b.length - left]!.y, rowY: b[b.length - left - 1]!.y };
  };
  const a = await at();
  expect(a.lastY).toBeGreaterThan(a.rowY); // it really is a row of its own
  expect(Math.abs(a.last - a.first)).toBeLessThanOrEqual(1);
  const empty = 3 - left;
  for (const [place, k] of [["middle", empty / 2], ["right", empty], ["left", 0]] as const) {
    await bar.getByTestId(`slate-last-${place}`).click();
    await expect(bar.getByTestId(`slate-last-${place}`)).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => { const p = await at(); return Math.round(p.last - p.first - k * p.track); }).toBe(0);
    expect((await props(page, id)).lastRow).toBe(place);
  }
  // one undo: back to right
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await props(page, id)).lastRow).toBe("right");
}

/** 2 → 3 → 1 by the switch: the columns follow, the box gets wider then narrower, the cards keep their width; undo
    brings the 3 back. */
async function switchColumns(page: Page, id: string, cells: Locator, n: number) {
  const bar = page.getByTestId("slate-date-bar");
  await expect(bar.getByTestId("slate-cols")).toContainText("Columns:");
  await expect(bar.getByTestId("slate-cols-2")).toHaveAttribute("aria-pressed", "true");
  expect(await columnsOf(cells)).toBe(Math.min(2, n));
  const width0 = (await boxes(cells)).map((b) => b.w);
  const w2 = (await props(page, id)).w;
  await bar.getByTestId("slate-cols-3").click();
  await expect.poll(() => columnsOf(cells)).toBe(Math.min(3, n));
  await expect.poll(async () => (await props(page, id)).w).toBeGreaterThan(w2 * 1.3);
  expect((await boxes(cells)).map((b) => b.w)).toEqual(width0);
  await bar.getByTestId("slate-cols-1").click();
  await expect.poll(() => columnsOf(cells)).toBe(1);
  await expect.poll(async () => (await props(page, id)).w).toBeLessThan(w2 * 0.7);
  expect((await boxes(cells)).map((b) => b.w)).toEqual(width0);
  expect((await props(page, id)).cols).toBe(1);
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await props(page, id)).cols).toBe(3);
  await expect.poll(() => columnsOf(cells)).toBe(Math.min(3, n));
}

/** A reload keeps the columns and the last row. */
async function reloadKeeps(page: Page, id: string, type: string, cells: Locator, want: { cols: number; lastRow: string }, n: number) {
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(widgetOf(page, id, type)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  expect(await props(page, id)).toMatchObject(want);
  await expect.poll(() => columnsOf(cells)).toBe(Math.min(want.cols, n));
}

test("GT-34: NBA Slate: 8 games in 3 columns, the last 2 left, in the middle or right; 2 → 3 → 1, undo, reload keeps it; hover and notes still work", async ({ page }) => {
  const nights = await nbaNights(page);
  const date = Object.keys(nights).find((d) => nights[d] === 8)!;
  expect(date, "the schedule has an 8-game night").toBeTruthy();
  await open(page, date);
  const id = "shape:nba";
  await place(page, id, NBA, { date });
  const w = widgetOf(page, id, NBA);
  const cells = w.locator(".ck-slate-card");
  await expect(cells).toHaveCount(8);
  // 2 columns: 8 is 4 full rows, no "Last row:"
  await expect(page.getByTestId("slate-last-row")).toHaveCount(0);
  await switchColumns(page, id, cells, 8);
  await lastRowPlaces(page, id, cells, 2);

  // hover still opens calendarkit's popup on a card of the moved last row
  await page.evaluate(() => void (window as any).editor.selectNone());
  const chip = cells.last().getByTestId("series-chip");
  const b = (await chip.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
  await expect(page.getByTestId("series-popup")).toBeVisible();
  await page.mouse.move(5, 1075, { steps: 2 });

  // notes: hide and show, the 3 columns stay; a note box is still there to type in
  await select(page, id);
  await page.getByTestId("slate-notes").click();
  await expect(w).toHaveAttribute("data-notes", "hidden");
  expect(await columnsOf(cells)).toBe(3);
  await page.getByTestId("slate-notes").click();
  await expect(w).toHaveAttribute("data-notes", "shown");
  expect(await columnsOf(cells)).toBe(3);
  await expect(cells.first().getByTestId("note")).toBeVisible();

  await reloadKeeps(page, id, NBA, cells, { cols: 3, lastRow: "right" }, 8);
});

test("GT-34: a Slate with fewer games than columns shows no empty column, and no \"Last row:\"", async ({ page }) => {
  const nights = await nbaNights(page);
  const date = Object.keys(nights).find((d) => nights[d] === 2)!;
  await open(page, date);
  await place(page, "shape:two", NBA, { date, cols: 3 });
  const cells = widgetOf(page, "shape:two", NBA).locator(".ck-slate-card");
  await expect(cells).toHaveCount(2);
  expect(await columnsOf(cells)).toBe(2);
  const grid = await widgetOf(page, "shape:two", NBA).locator(".ck-slate-copy").evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(" ").length);
  expect(grid).toBe(2);
  await expect(page.getByTestId("slate-cols-3")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("slate-last-row")).toHaveCount(0);
});

test("GT-34: Football Slate: 2 → 3 → 1, undo, reload keeps it; a last row that is not full sits left, in the middle or right; hover still works", async ({ page }) => {
  const days = await footyDays(page);
  // the Slate shows only the followed clubs' matches: the busiest days, until one whose cards leave a last row of 1
  // or 2 in 3 columns (the day changed by `editor`, setup only)
  const order = Object.keys(days).sort((a, b) => days[b]!.length - days[a]!.length);
  await open(page, order[0]!);
  const id = "shape:foot";
  await place(page, id, SPORT, { date: order[0]!, sports: "football" });
  const cells = widgetOf(page, id, SPORT).getByTestId("sport-slate-cell");
  let n = 0;
  for (const date of order.slice(0, 15)) {
    await page.evaluate(({ id, date }) => void (window as any).editor.updateShape({ id, type: "sport-slate", props: { date } }), { id, date });
    await expect(widgetOf(page, id, SPORT)).toHaveAttribute("data-date", date);
    await expect(widgetOf(page, id, SPORT)).toHaveAttribute("data-state", /ready|empty/, { timeout: 30_000 });
    n = await cells.count();
    if (n > 3 && n % 3 !== 0) break;
  }
  expect(n > 3 && n % 3 !== 0, "a football day whose cards leave a last row in 3 columns").toBe(true);
  await page.evaluate(() => void (window as any).editor.clearHistory());
  await select(page, id);
  await switchColumns(page, id, cells, n);
  await lastRowPlaces(page, id, cells, n % 3);

  await page.evaluate(() => void (window as any).editor.selectNone());
  const chip = cells.last().locator('[data-testid="series-chip"]');
  if (await chip.count()) {
    const b = (await chip.first().boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
    await expect(page.getByTestId("series-popup")).toBeVisible();
    await page.mouse.move(5, 1075, { steps: 2 });
  }
  await select(page, id);
  await page.getByTestId("slate-notes").click();
  await expect(widgetOf(page, id, SPORT)).toHaveAttribute("data-notes", "shown");
  await expect.poll(() => columnsOf(cells)).toBe(3);
  await reloadKeeps(page, id, SPORT, cells, { cols: 3, lastRow: "right" }, n);
});

test("GT-34: My Slate: 5 starred matches in 3 columns, the last 2 left, in the middle or right; reload keeps it", async ({ page }) => {
  const days = await footyDays(page);
  const date = Object.keys(days).sort((a, b) => days[b]!.length - days[a]!.length)[0]!;
  await open(page, date);
  await page.evaluate((list) => localStorage.setItem("fk:picks:v1", JSON.stringify(list)), days[date]!.slice(0, 5));
  const id = "shape:mine";
  await place(page, id, SPORT, { date, sports: "my-football", hideNotes: false });
  const cells = widgetOf(page, id, SPORT).getByTestId("sport-slate-cell");
  await expect(cells).toHaveCount(5);
  await switchColumns(page, id, cells, 5);
  await lastRowPlaces(page, id, cells, 2);
  await reloadKeeps(page, id, SPORT, cells, { cols: 3, lastRow: "right" }, 5);
});

test("GT-34: NBA + Football Slate: the columns go per sport block, the NBA cards never shrink; the last row of each block is placed; reload keeps it", async ({ page }) => {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const nba: Record<string, number> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002") && g.gameDateTimeUTC) nba[slateDay(g.gameDateTimeUTC)] = (nba[slateDay(g.gameDateTimeUTC)] ?? 0) + 1;
  const foot = await footyDays(page);
  // a day with both, whose NBA block leaves a last row in 3 columns
  const date = Object.keys(foot)
    .filter((d) => (nba[d] ?? 0) > 3 && nba[d]! % 3 !== 0 && foot[d]!.length >= 2)
    .sort((a, b) => foot[b]!.length - foot[a]!.length)[0]!;
  expect(date, "a day with NBA games and football matches").toBeTruthy();
  await open(page, date);
  const id = "shape:mix";
  await place(page, id, SPORT, { date, sports: "nba+football" });
  const w = widgetOf(page, id, SPORT);
  const nbaCells = w.locator('[data-testid="sport-slate-block"][data-sport="nba"] [data-testid="sport-slate-cell"]');
  const footCells = w.locator('[data-testid="sport-slate-block"][data-sport="football"] [data-testid="sport-slate-cell"]');
  const nN = await nbaCells.count();
  const nF = await footCells.count();
  const nbaCard = () => nbaCells.first().locator(".ck-slate-card").evaluate((c) => [c.getBoundingClientRect().width / ((c.closest(".gs-slate") as HTMLElement).getBoundingClientRect().width / (c.closest(".gs-slate") as HTMLElement).offsetWidth)].map(Math.round)[0]);
  const cardW = await nbaCard();
  await switchColumns(page, id, nbaCells, nN);
  expect(await columnsOf(footCells)).toBe(Math.min(3, nF));
  expect(await nbaCard()).toBe(cardW);
  await lastRowPlaces(page, id, nbaCells, nN % 3);
  await reloadKeeps(page, id, SPORT, nbaCells, { cols: 3, lastRow: "right" }, nN);
});
