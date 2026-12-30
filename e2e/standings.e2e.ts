import { whiteboardSaved } from "./helpers";
import { expect, test, type Page } from "./test";

/**
 * GT-152: the Standings widget (src/standings/): CalendarKit's own table, over the local calendarkit's own schedule. The
 * clock stands on 22 December 2026, a day with games. The numbers it must show are worked out here from that schedule.
 */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const DAY = "2026-12-22";
const w = (page: Page) => page.getByTestId("standings-widget");
const row = (page: Page, tri: string) => w(page).locator(`tr[data-team="${tri}"]`);
const words = (page: Page) => w(page).getByTestId("standings-title-words");
const shape = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().find((s: any) => s.type === "standings"));
const size = async (page: Page) => {
  const { w, h } = (await shape(page)).props as { w: number; h: number };
  return { w, h };
};
const pick = async (page: Page) => page.evaluate((id) => void (window as any).editor.select(id), (await shape(page)).id);

async function open(page: Page) {
  await page.clock.install({ time: new Date(`${DAY}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}
/** From the toolbar's "Add widget". */
async function add(page: Page) {
  await page.getByTestId("tools.widgets").click();
  await page.getByTestId("widget-standings").click();
  await expect(w(page)).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
}
const pageDay = (page: Page, day: string) =>
  page.evaluate((day) => {
    const e = (window as any).editor;
    e.updatePage({ id: e.getCurrentPageId(), meta: { ...e.getCurrentPage().meta, day } });
  }, day);

/** Every team's wins and losses in the season's games up to and with `last`, from the schedule itself. */
async function records(page: Page, last: string): Promise<Record<string, string>> {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as { leagueSchedule: { gameDates: { games: any[] }[] } };
  const out: Record<string, [number, number]> = {};
  for (const g of raw.leagueSchedule.gameDates.flatMap((d) => d.games)) {
    if (!String(g.gameId).startsWith("002")) continue;
    const [a, h] = [g.awayTeam, g.homeTeam];
    for (const t of [a, h]) if (t.teamTricode) out[t.teamTricode] ??= [0, 0];
    if (g.gameStatus !== 3 || String(g.gameDateEst).slice(0, 10) > last) continue;
    const won = a.score > h.score ? a : h;
    for (const t of [a, h]) out[t.teamTricode]![t === won ? 0 : 1]++;
  }
  return Object.fromEntries(Object.entries(out).map(([t, [win, loss]]) => [t, `${win}-${loss}`]));
}
const drawn = (page: Page): Promise<Record<string, string>> =>
  w(page)
    .locator("tr[data-team]")
    .evaluateAll((rows) => Object.fromEntries(rows.map((r) => [(r as HTMLElement).dataset.team!, ["w", "l"].map((c) => r.querySelector(`[data-col="${c}"]`)!.textContent).join("-")])));

test("GT-152: on a page with a day, the standings before that day's games; the page's day changes, so do they; the size never does", async ({ page }) => {
  await open(page);
  await pageDay(page, "2026-12-15");
  await add(page);
  await expect(words(page)).toHaveText("Before the games of Tue 15 Dec");
  expect(await drawn(page)).toEqual(await records(page, "2026-12-14"));
  await expect(w(page).locator("table")).toHaveCount(2);
  // the columns he asked for, and no squares
  expect(await w(page).locator('table[data-conference="West"] .ck-st-cols th').evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetWidth > 0).map((e) => (e as HTMLElement).innerText.trim()))).toEqual(["Seed ▲", "±", "Team", "W", "L", "Pct", "GB", "L10", "Strk", "Diff"]);
  await expect(w(page).locator(".ck-sqs").first()).toBeHidden();
  // it arrives inside the page, and nothing in it is cut off
  const before = await size(page);
  const box = (await w(page).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(1600);
  expect(box.y + box.height).toBeLessThanOrEqual(1000);
  const cut = await w(page).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return [...el.querySelectorAll("table, .gst-key")].filter((e) => { const b = e.getBoundingClientRect(); return b.right > r.right || b.bottom > r.bottom || e.scrollWidth > e.clientWidth + 2; }).length;
  });
  expect(cut).toBe(0);
  await pageDay(page, "2026-11-02");
  await expect(words(page)).toHaveText("Before the games of Mon 2 Nov");
  expect(await drawn(page)).toEqual(await records(page, "2026-11-01"));
  expect(await size(page)).toEqual(before);
  await page.setViewportSize({ width: 1300, height: 900 });
  await expect(row(page, "LAL").locator(".ck-st-city")).toBeVisible();
  expect(await size(page)).toEqual(before);
});

test("GT-152: on a free board, today's; Pin to a day, one undo step; it stays pinned after a reload; Show today's again", async ({ page }) => {
  await open(page);
  await add(page);
  await expect(words(page)).toHaveText("Today's standings (Tue 22 Dec)");
  const before = await size(page);
  // from the right-click menu
  const head = (await w(page).getByTestId("standings-counts").boundingBox())!;
  await page.mouse.click(head.x + 10, head.y + 5, { button: "right" });
  await page.getByRole("menuitem", { name: "Pin to a day…" }).click();
  const box = page.getByTestId("standings-pin-day");
  await expect(box).toBeFocused();
  // on a busy PC the menu gives the keys back to the whiteboard after that: the box takes them again
  await page.evaluate(() => (window as any).editor.getContainer().focus());
  await expect(box).toBeFocused();
  await box.fill("2026-12-10");
  await expect(words(page)).toHaveText("Before the games of Thu 10 Dec");
  await expect(w(page).getByTestId("standings-counts")).toContainText("pinned to this day");
  expect(await drawn(page)).toEqual(await records(page, "2026-12-09"));
  expect(await size(page)).toEqual(before);
  // the page did not become a page of that day
  await expect(page.getByTestId("page-day")).toHaveAttribute("data-day", DAY);
  await page.evaluate(() => void (window as any).editor.undo());
  await expect(words(page)).toHaveText("Today's standings (Tue 22 Dec)");
  await page.evaluate(() => void (window as any).editor.redo());
  await expect(words(page)).toHaveText("Before the games of Thu 10 Dec");
  await whiteboardSaved(page);
  await page.reload();
  await expect(words(page)).toHaveText("Before the games of Thu 10 Dec", { timeout: 20_000 });
  await pick(page);
  await page.getByTestId("standings-unpin").click();
  await expect(words(page)).toHaveText("Today's standings (Tue 22 Dec)");
});

test("GT-152: the table's own hover and clicks: a team opens its schedule, W lists its last games, a heading sorts; a corner scales it, a drag from a team moves it", async ({ page, context }) => {
  await context.route(/\/calendar\/\?/, (r) => r.fulfill({ contentType: "text/html", body: "calendar" }));
  await open(page);
  await pageDay(page, "2026-12-15");
  await add(page);
  await page.keyboard.press("Escape");
  const name = row(page, "LAL").locator(".ck-st-name");
  const [tab] = await Promise.all([page.waitForEvent("popup"), name.click()]);
  const url = new URL(tab.url());
  expect(url.pathname).toBe("/calendar/");
  expect(Object.fromEntries(url.searchParams)).toMatchObject({ view: "team", team: "LAL", on: "2026-12-15" });
  await tab.close();

  // the games behind the wins: the five before that day, in the layer over the whiteboard, beside the number
  const wins = row(page, "LAL").locator('[data-col="w"] [data-st-games]');
  await wins.hover();
  const pop = page.getByTestId("slate-popups").getByTestId("st-games-popup");
  await expect(pop).toBeVisible();
  await expect(page.getByTestId("st-games-popup")).toHaveCount(1);
  await expect(pop.locator("li")).toHaveCount(5);
  const [a, b] = [(await wins.boundingBox())!, (await pop.boundingBox())!];
  expect(Math.abs(b.x + b.width / 2 - (a.x + a.width / 2))).toBeLessThan(150);
  await page.mouse.move(5, 500);
  await expect(pop).toHaveCount(0);
  // a click keeps it open, Esc closes it
  await wins.click();
  await page.mouse.move(5, 500);
  await page.waitForTimeout(300);
  await expect(pop).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(pop).toHaveCount(0);
  await row(page, "LAL").locator("[data-streak]").hover();
  await expect(page.getByTestId("streak-popup")).toBeVisible();
  await page.mouse.move(5, 500);

  // a heading sorts both tables
  await w(page).locator('table[data-conference="West"] button[data-col="diff"]').click();
  await expect(w(page).locator('table[data-conference="East"] th[aria-sort] button')).toHaveAttribute("data-col", "diff");
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds().length)).toBe(0);

  // a drag that starts on a team moves the widget and opens nothing
  const from = await shape(page);
  const at = (await name.boundingBox())!;
  const tabs = context.pages().length;
  await page.mouse.move(at.x + 5, at.y + 5);
  await page.mouse.down();
  await page.mouse.move(at.x + 5, at.y + 30, { steps: 5 });
  await page.mouse.up();
  const moved = await shape(page);
  expect(moved.y - from.y).toBeGreaterThan(10);
  expect(context.pages().length).toBe(tabs);

  // a corner scales it as a whole
  const c = (await w(page).boundingBox())!;
  await page.mouse.move(c.x + c.width, c.y + c.height);
  await page.mouse.down();
  await page.mouse.move(c.x + c.width - 300, c.y + c.height - 160, { steps: 6 });
  await page.mouse.up();
  const small = await shape(page);
  expect(small.props.w).toBeLessThan(from.props.w - 150);
  expect(small.props.w / small.props.h).toBeCloseTo(from.props.w / from.props.h, 2);
  const drawnBox = (await w(page).boundingBox())!;
  expect(Math.abs(drawnBox.width - small.props.w)).toBeLessThan(2);
  expect(Math.abs(drawnBox.height - small.props.h)).toBeLessThan(2);
});

test("GT-152: no schedule: plain words and Try again", async ({ page, context }) => {
  let down = true;
  await context.route(/\/calendar\/data\/schedule\.json/, (r) => (down ? r.abort() : r.continue()));
  await open(page);
  await page.getByTestId("tools.widgets").click();
  await page.getByTestId("widget-search").fill("standings");
  await page.keyboard.press("Enter");
  await expect(w(page).getByTestId("standings-message")).toContainText("The standings did not load.", { timeout: 20_000 });
  down = false;
  await w(page).getByTestId("standings-retry").click();
  await expect(w(page)).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
});
