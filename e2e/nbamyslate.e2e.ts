import { expect, test, type Locator, type Page } from "./test";

import { box } from "./helpers";

/**
 * GT-54: "NBA + My Slate", the Slate button's 5th kind and a row of the widget picker: the Combined Slate (GT-21,
 * GT-25: the NBA block first, its cards at their own size) with only the football matches starred in footykit (its
 * My Slate, GT-33) of that day. Its notes are on show from the start, as My Slate's. The NBA cards and the football
 * cards hover as on the other Slates. A day with no star shows the NBA part and one line saying no football game was
 * picked. Before GT-54 there was no such kind.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

type RawGame = { gameId: string; gameDateEst: string; gameDateTimeUTC: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
type Snapshot = { matches: { id: string; t: string; tbd?: boolean }[] };

/** The Slate day of an instant: São Paulo's day (UTC-3), starting at 05:00. */
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);
const EMPTY = { x: 1800, y: 1040 };

const widget = (page: Page) => page.locator('[data-testid="sport-slate-widget"][data-sports="nba+my-football"]');
const cells = (page: Page, sport: string) => widget(page).locator(`[data-testid="sport-slate-cell"][data-sport="${sport}"]`);
const idsOf = (l: Locator) => l.evaluateAll((els) => els.map((e) => e.getAttribute("data-id")!).sort());

/** A day with 3 or more football matches and 4 or more NBA games, all of that same NBA night, two weeks or more into
    the season; the whiteboard at its noon, with `stars(day's football ids)` starred in footykit (and one match of
    another day, which must not show). */
async function open(page: Page, stars: (day: string[]) => string[], nbaCount: (n: number) => boolean = (n) => n >= 4, footyMin = 3) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const foot: Record<string, string[]> = {};
  for (const m of snap.matches) if (!m.tbd) (foot[slateDay(m.t)] ??= []).push(m.id);
  const nights: Record<string, RawGame[]> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002") && g.gameDateTimeUTC) (nights[g.gameDateEst.slice(0, 10)] ??= []).push(g);
  const dates = Object.keys(nights).sort();
  const date = dates.find((d, i) => i >= 14 && (foot[d]?.length ?? 0) >= footyMin && nbaCount(nights[d]!.length) && nights[d]!.every((g) => slateDay(g.gameDateTimeUTC) === d))!;
  expect(date, "a day with both sports").toBeTruthy();
  const day = foot[date]!;
  const other = Object.keys(foot).find((d) => d !== date)!;
  const starred = stars(day);
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate((list) => (list.length ? localStorage.setItem("fk:picks:v1", JSON.stringify(list)) : localStorage.removeItem("fk:picks:v1")), starred.length ? [...starred, foot[other]![0]!] : []);
  return { date, day, starred, games: nights[date]!.map((g) => g.gameId).sort() };
}

/** The Slate button's list by its key, then its 5th row. */
async function place(page: Page) {
  await page.evaluate(() => void (window as any).editor.selectNone());
  await page.mouse.move(200, 160, { steps: 2 });
  await page.keyboard.press("s");
  await expect(page.getByTestId("slate-kinds")).toBeVisible();
  await expect(page.locator('[data-testid="slate-kind"][data-kind="nba+my-football"]')).toHaveText(/5\s*NBA \+ My Slate/);
  await page.keyboard.press("5");
  await expect(page.getByTestId("slate-kinds")).toHaveCount(0);
  await expect(widget(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => (window as any).editor.getCurrentPageShapes().every((s: any) => s.props.scale > 0))).toBe(true);
  await page.evaluate(() => void (window as any).editor.selectNone());
}

async function hover(page: Page, target: Locator) {
  const b = await box(target);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
}

test("GT-54: NBA + My Slate shows the NBA games first, then only the 2 starred football matches of its day; notes on show; both sides hover", async ({ page }) => {
  const { date, day, starred, games } = await open(page, (d) => [d[0]!, d[2]!]);
  await place(page);
  await expect(widget(page)).toHaveAttribute("data-date", date);
  // every NBA game of the night, and only the 2 starred matches of this day (not the other day's starred one)
  expect(await idsOf(cells(page, "nba"))).toEqual(games);
  expect(await idsOf(cells(page, "football"))).toEqual([...starred].sort());
  expect(day.length).toBeGreaterThan(2);
  await expect(widget(page).getByTestId("sport-slate-header-label")).toContainText("NBA");
  await expect(widget(page).getByTestId("sport-slate-header-label")).toContainText("My Slate");
  // GT-57: one grid, the NBA games first; no "My Slate" heading
  await expect(widget(page).getByTestId("sport-slate-heading")).toHaveText([`NBA · ${games.length}`]);
  await expect(widget(page).getByTestId("sport-slate-block")).toHaveCount(1);
  await expect(widget(page).getByTestId("sport-slate-no-picks")).toHaveCount(0);
  // GT-33: notes on show from the start
  await expect(widget(page)).toHaveAttribute("data-notes", "shown");
  expect(await page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).find((s) => s.props.sports === "nba+my-football").props.hideNotes)).toBe(false);

  // hover: an NBA card's record tooltip, then a football card's competition window, nothing selected
  await page.evaluate(() => void (window as any).editor.updateShape({ ...(window as any).editor.getCurrentPageShapes()[0], props: { hideNotes: true } }));
  await expect(widget(page)).toHaveAttribute("data-notes", "hidden");
  const rec = widget(page).locator('[data-sport="nba"] [data-side="away"] .ck-slate-rec[data-tip]').first();
  await hover(page, rec);
  await expect(page.getByTestId("tooltip")).toBeVisible();
  await page.mouse.move(EMPTY.x, EMPTY.y, { steps: 2 });
  await expect(page.getByTestId("tooltip")).toHaveCount(0);
  const comp = widget(page).locator('[data-sport="football"] .fk-card [data-testid="comp-mark"]').first();
  await hover(page, comp);
  await expect(page.getByTestId("comp-popup")).toBeVisible();
  await page.mouse.move(EMPTY.x, EMPTY.y, { steps: 2 });
  await expect(page.getByTestId("comp-popup")).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds())).toEqual([]);
});

test("GT-54: a day with no football game picked shows the NBA part and one line saying so; a star then brings its card", async ({ page }) => {
  const { day, games } = await open(page, () => []);
  await place(page);
  expect(await idsOf(cells(page, "nba"))).toEqual(games);
  await expect(cells(page, "football")).toHaveCount(0);
  await expect(widget(page).getByTestId("sport-slate-no-picks")).toHaveText("No football games picked for this day");
  // a star given in footykit (its store, as a click on its ☆ does) brings the card and takes the line away
  await page.evaluate((id) => {
    localStorage.setItem("fk:picks:v1", JSON.stringify([id]));
    window.dispatchEvent(new StorageEvent("storage", { key: "fk:picks:v1" }));
  }, day[0]!);
  await expect.poll(() => idsOf(cells(page, "football"))).toEqual([day[0]!]);
  await expect(widget(page).getByTestId("sport-slate-no-picks")).toHaveCount(0);
});

test("GT-54: the widget picker has NBA + My Slate for today, and its search finds it", async ({ page }) => {
  const { date, starred } = await open(page, (d) => [d[1]!]);
  await page.evaluate(() => void (window as any).editor.selectNone());
  await page.mouse.move(300, 200, { steps: 2 });
  await page.keyboard.press("e");
  await expect(page.getByTestId("widget-picker")).toBeVisible();
  const newRow = page.getByTestId("widget-new-nba-mine");
  await expect(newRow).toHaveText("+ New NBA + My Slate (today)");
  await expect(page.getByTestId("widget-nba-mine")).toHaveCount(3);
  await page.keyboard.type("my slate");
  await expect(page.getByTestId("widget-nba-mine")).toHaveCount(3);
  await expect(page.locator(`[data-testid="widget-nba-mine"][data-id="${date}"]`)).toContainText("NBA + My Slate · today");
  await page.locator(`[data-testid="widget-nba-mine"][data-id="${date}"]`).click();
  await expect(widget(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect(widget(page)).toHaveAttribute("data-date", date);
  expect(await idsOf(cells(page, "football"))).toEqual(starred);
});

/** The cards of the one grid in the order drawn: sport, id, and their box on the page (rounded). */
const grid = (page: Page) =>
  widget(page)
    .locator('[data-testid="sport-slate-cell"]')
    .evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { sport: el.getAttribute("data-sport")!, id: el.getAttribute("data-id")!, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      }),
    );
/** Each card's row and column (1-based) from where it is drawn. */
function rowsCols(cards: Awaited<ReturnType<typeof grid>>) {
  const ys = [...new Set(cards.map((c) => c.y))].sort((a, b) => a - b);
  const xs = [...new Set(cards.map((c) => c.x))].sort((a, b) => a - b);
  return cards.map((c) => ({ ...c, row: ys.indexOf(c.y) + 1, col: xs.indexOf(c.x) + 1 }));
}
const setCols = (page: Page, cols: number) =>
  page.evaluate((cols) => {
    const ed = (window as any).editor;
    const s = (ed.getCurrentPageShapes() as any[]).find((x) => x.type === "sport-slate");
    ed.updateShape({ id: s.id, type: s.type, props: { cols } });
  }, cols);

test("GT-57: 11 NBA games + 1 picked match make one grid: the match fills row 6, column 2, as big as its neighbour; 3 columns → 4 full rows; it hovers and has its note", async ({ page }) => {
  const { starred, games } = await open(page, (d) => [d[0]!], (n) => n === 11, 1);
  expect(games.length).toBe(11);
  await place(page);
  await expect(widget(page).getByTestId("sport-slate-block")).toHaveCount(1);
  await expect(widget(page).locator('[data-testid="sport-slate-heading"][data-sport="football"]')).toHaveCount(0);
  await expect(widget(page)).not.toContainText("My Slate ·");
  await expect(widget(page).locator('[data-testid="sport-mark"][data-sport="football"]')).toHaveText("⚽ Football");
  // 3 columns are a new Slate's (GT-109); in 2: the NBA games in 6 rows, the last one half empty, and the match in that free spot
  await expect(widget(page)).toHaveAttribute("data-cols", "3");
  await setCols(page, 2);
  await expect(widget(page)).toHaveAttribute("data-cols", "2");
  await expect.poll(async () => Math.max(...rowsCols(await grid(page)).map((c) => c.col))).toBe(2);
  const two = rowsCols(await grid(page));
  expect(two.map((c) => c.sport)).toEqual([...Array(11).fill("nba"), "football"]);
  const match = two[11]!;
  const neighbour = two[10]!;
  expect(match.id).toBe(starred[0]);
  expect([neighbour.row, neighbour.col, match.row, match.col]).toEqual([6, 1, 6, 2]);
  expect(Math.abs(match.w - neighbour.w)).toBeLessThanOrEqual(1);
  expect(Math.abs(match.h - neighbour.h)).toBeLessThanOrEqual(1);
  // the football card fits inside its spot
  const fits = await widget(page).locator('.gs-sport-cell[data-sport="football"]').evaluate((cell) => {
    const c = cell.getBoundingClientRect();
    const k = cell.querySelector(".fk-card")!.getBoundingClientRect();
    return k.left >= c.left - 1 && k.right <= c.right + 1 && k.top >= c.top - 1 && k.bottom <= c.bottom + 1;
  });
  expect(fits).toBe(true);
  // the whole grid is full: no "Last row" choice
  await expect(widget(page)).not.toHaveAttribute("data-last-row", /./);
  // 3 columns: all 12 in 4 full rows
  await setCols(page, 3);
  await expect(widget(page)).toHaveAttribute("data-cols", "3");
  await expect.poll(async () => rowsCols(await grid(page)).map((c) => `${c.row},${c.col}`)).toEqual(Array.from({ length: 12 }, (_, i) => `${Math.floor(i / 3) + 1},${(i % 3) + 1}`));
  // notes on show: the match has its note box; hover: its competition window
  await expect(widget(page)).toHaveAttribute("data-notes", "shown");
  await expect(widget(page).locator('[data-sport="football"] .fk-card .fk-gnote [data-testid="note-text"]')).toHaveCount(1);
  await hover(page, widget(page).locator('[data-sport="football"] .fk-card [data-testid="comp-mark"]').first());
  await expect(page.getByTestId("comp-popup")).toBeVisible();
  await page.mouse.move(EMPTY.x, EMPTY.y, { steps: 2 });
  await expect(page.getByTestId("comp-popup")).toHaveCount(0);
});

test("GT-57: 10 NBA games + 1 picked match: the match starts a new row; GT-64: NBA + Football is one grid too", async ({ page }) => {
  const { date, starred } = await open(page, (d) => [d[0]!], (n) => n === 10, 1);
  await place(page);
  await setCols(page, 2);
  await expect.poll(async () => Math.max(...rowsCols(await grid(page)).map((c) => c.col))).toBe(2);
  const cards = rowsCols(await grid(page));
  expect(cards.length).toBe(11);
  expect(cards[10]).toMatchObject({ sport: "football", id: starred[0], row: 6, col: 1 });
  await expect(widget(page)).toHaveAttribute("data-last-row", "left");
  // GT-64: the other kind, "NBA + Football" (all matches), is one grid too, with no football heading
  await page.evaluate((date) => void (window as any).editor.createShape({ id: "shape:both", type: "sport-slate", x: 900, y: 150, props: { date, sports: "nba+football" } }), date);
  const both = page.locator('[data-testid="sport-slate-widget"][data-sports="nba+football"]');
  await expect(both).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect(both.getByTestId("sport-slate-block")).toHaveCount(1);
  await expect(both.locator('[data-testid="sport-slate-heading"][data-sport="football"]')).toHaveCount(0);
});
