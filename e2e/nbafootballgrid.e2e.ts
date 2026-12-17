import { expect, test, type Page } from "./test";

import { whiteboardSaved } from "./helpers";

/**
 * GT-64 (owner, 2026-12-16): on the "NBA + Football" Slate the football matches carry on in the NBA games' grid, the
 * first one in the free spot next to the last NBA game, each the size of an NBA card with the "⚽ Football" mark, and
 * no "Football · n" line starting a new row (as GT-57 did for "NBA + My Slate"). The owner's own counts: 13 NBA games
 * and 5 matches in 2 columns, 8 and 4 in 3 columns. The recorded football data has no such day, so each test serves a
 * copy of it with only that many of the matches a Football Slate shows that day (throwaway, this page only). `window.editor` places the Slate
 * (setup only); live scores and odds are answered "nothing".
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

type RawGame = { gameId: string; gameDateEst: string; gameDateTimeUTC: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
type Snapshot = { matches: { id: string; t: string; tbd?: boolean }[] };
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);

/** A Slate day with exactly `nba` NBA games (all of that night) whose Football Slate shows at least `foot` matches;
    the page then gets only the first `foot` of those. Opens the whiteboard at that day's noon. */
async function open(page: Page, nba: number, foot: number) {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const nights: Record<string, RawGame[]> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002") && g.gameDateTimeUTC) (nights[g.gameDateEst.slice(0, 10)] ??= []).push(g);
  const candidates = Object.keys(nights)
    .sort()
    .filter((d) => nights[d]!.length === nba && nights[d]!.every((g) => slateDay(g.gameDateTimeUTC) === d) && !nights[slateDayAfter(d)]?.some((g) => slateDay(g.gameDateTimeUTC) === d));
  // which matches a Football Slate shows on each candidate day (footykit's own choice: the followed clubs')
  const probe = await page.context().newPage();
  let date: string | undefined;
  let keep: string[] = [];
  try {
    await probe.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
    await probe.goto("/");
    await probe.waitForFunction(() => "editor" in window);
    for (const d of candidates) {
      await probe.evaluate((d) => {
        const ed = (window as any).editor;
        if (ed.getShape("shape:probe")) ed.deleteShape("shape:probe");
        ed.createShape({ id: "shape:probe", type: "sport-slate", x: 100, y: 100, props: { date: d, sports: "football" } });
      }, d);
      const w = probe.locator('[id="shape:probe"] [data-testid="sport-slate-widget"]');
      await expect(w).toHaveAttribute("data-date", d);
      await expect(w).toHaveAttribute("data-state", /ready|empty/, { timeout: 30_000 });
      const ids = await w.locator('[data-testid="sport-slate-cell"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-id")!));
      if (ids.length >= foot) {
        date = d;
        keep = ids.slice(0, foot);
        break;
      }
    }
  } finally {
    await probe.close();
  }
  expect(date, `a day with ${nba} NBA games and ${foot}+ matches`).toBeTruthy();
  const kept = new Set(keep);
  await page.route("**/football/data/snapshot.json", async (r) => {
    const res = await r.fetch();
    const all = (await res.json()) as Snapshot;
    // that day's other matches are left out; every other day is untouched
    await r.fulfill({ response: res, json: { ...all, matches: all.matches.filter((m) => kept.has(m.id) || ![-3, -2, -1, 0, 1, 2, 3].some((n) => slateDay(m.t) === shift(date!, n))) } });
  });
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  return date!;
}
const shift = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const slateDayAfter = (d: string) => new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

const ID = "shape:both";
const widget = (page: Page) => page.locator(`[id="${ID}"] [data-testid="sport-slate-widget"]`);
async function place(page: Page, date: string, cols: number) {
  await page.evaluate(({ id, date, cols }) => void (window as any).editor.createShape({ id, type: "sport-slate", x: 100, y: 120, props: { date, sports: "nba+football", cols } }), { id: ID, date, cols });
  await expect(widget(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(() => page.evaluate((id) => (window as any).editor.getShape(id).props.scale, ID)).toBeGreaterThan(0);
}

/** The cards in the order drawn: sport, row and column (1-based, from where each is drawn), size in px on screen. */
const grid = (page: Page) =>
  widget(page)
    .locator('[data-testid="sport-slate-cell"]')
    .evaluateAll((els) => {
      const cards = els.map((el) => {
        const r = el.getBoundingClientRect();
        return { sport: el.getAttribute("data-sport")!, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      });
      const ys = [...new Set(cards.map((c) => c.y))].sort((a, b) => a - b);
      const xs = [...new Set(cards.map((c) => c.x))].sort((a, b) => a - b);
      return cards.map((c) => ({ ...c, row: ys.indexOf(c.y) + 1, col: xs.indexOf(c.x) + 1 }));
    });
/** How many cards each row has. */
const rows = (cards: Awaited<ReturnType<typeof grid>>) => Object.values(cards.reduce<Record<number, number>>((a, c) => ((a[c.row] = (a[c.row] ?? 0) + 1), a), {}));

test("GT-64: 13 NBA games + 5 matches in 2 columns: the first match sits beside the last NBA game, no empty spot, no football line; every card the same size", async ({ page }) => {
  const date = await open(page, 13, 5);
  await place(page, date, 2);
  const w = widget(page);
  await expect(w.getByTestId("sport-slate-block")).toHaveCount(1);
  await expect(w.getByTestId("sport-slate-heading")).toHaveText(["NBA · 13"]);
  await expect(w.getByTestId("sport-slate-header-label")).toContainText("NBA + Football");
  await expect(w.locator('[data-testid="sport-mark"][data-sport="football"]')).toHaveText(Array(5).fill("⚽ Football"));
  const cards = await grid(page);
  expect(cards.map((c) => c.sport)).toEqual([...Array(13).fill("nba"), ...Array(5).fill("football")]);
  // the last NBA game in row 7, column 1; the first match right beside it
  expect([cards[12]!.row, cards[12]!.col, cards[13]!.row, cards[13]!.col]).toEqual([7, 1, 7, 2]);
  // rows of 2, 2, …: 18 cards, 9 full rows, no last-row choice
  expect(rows(cards)).toEqual(Array(9).fill(2));
  await expect(w).not.toHaveAttribute("data-last-row", /./);
  for (const c of cards) {
    expect(Math.abs(c.w - cards[0]!.w), `${c.sport} ${c.row},${c.col} width`).toBeLessThanOrEqual(1);
    expect(Math.abs(c.h - cards[0]!.h), `${c.sport} ${c.row},${c.col} height`).toBeLessThanOrEqual(1);
  }
  // each football card fits inside its spot
  const fit = await w.locator('.gs-sport-cell[data-sport="football"]').evaluateAll((cells) =>
    cells.every((cell) => {
      const c = cell.getBoundingClientRect();
      const k = cell.querySelector(".fk-card")!.getBoundingClientRect();
      return k.left >= c.left - 1 && k.right <= c.right + 1 && k.top >= c.top - 1 && k.bottom <= c.bottom + 1;
    }),
  );
  expect(fit).toBe(true);
});

test("GT-64: 8 NBA games + 4 matches in 3 columns make rows of 3, 3, 3, 3; 1 column and 2 columns follow; a reload draws it the same", async ({ page }) => {
  const date = await open(page, 8, 4);
  await place(page, date, 3);
  const at = async () => (await grid(page)).map((c) => `${c.sport} ${c.row},${c.col}`);
  const want3 = [...Array(8).fill("nba"), ...Array(4).fill("football")].map((s, i) => `${s} ${Math.floor(i / 3) + 1},${(i % 3) + 1}`);
  await expect.poll(at).toEqual(want3);
  expect(rows(await grid(page))).toEqual([3, 3, 3, 3]);
  // the Columns switch counts all the cards together
  const select = () => page.evaluate((id) => void (window as any).editor.select(id), ID);
  await select();
  const bar = page.getByTestId("slate-date-bar");
  await bar.getByTestId("slate-cols-1").click();
  await expect.poll(async () => rows(await grid(page))).toEqual(Array(12).fill(1));
  await bar.getByTestId("slate-cols-2").click();
  await expect.poll(async () => rows(await grid(page))).toEqual(Array(6).fill(2));
  await bar.getByTestId("slate-cols-3").click();
  await expect.poll(at).toEqual(want3);
  // a Slate already on the board reflows the same way after a reload
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(widget(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(at).toEqual(want3);
  await expect(widget(page).getByTestId("sport-slate-block")).toHaveCount(1);
});
