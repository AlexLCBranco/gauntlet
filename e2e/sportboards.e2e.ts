import { whiteboardSaved } from "./helpers";
import { addDrawn, BIG_DAY, lines, openOn, tennis } from "./tennisStandIn";
import { expect, test, type Page } from "./test";

/**
 * GT-162: a day's board has one button for each sport that plays that day (src/pages/daySports.ts); a click makes that
 * sport's own board, with its Slate on top.
 */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const sport = (page: Page, name: string) => page.getByTestId(`day-sport-${name}`);
const names = (page: Page) => page.evaluate(() => ((window as any).editor.getPages() as any[]).map((p) => p.name as string));
const now = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPage().name as string);
const shapes = (page: Page) => page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).map((s) => ({ type: s.type as string, x: s.x as number, y: s.y as number, w: s.props.w as number, date: s.props.date as string, sports: s.props.sports as string | undefined })));

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}
/** The first page is "Before", with no day; then an empty page a day; shows the first of them. */
const dayPages = (page: Page, days: readonly string[]) =>
  page.evaluate((days) => {
    const e = (window as any).editor;
    e.updatePage({ id: e.getCurrentPageId(), name: "Before", meta: { ...e.getCurrentPage().meta, made: "2026-12-01" } });
    days.forEach((day, i) => e.createPage({ id: `page:day-${i}`, name: `Board ${i + 1}`, meta: { day } }));
    e.setCurrentPage("page:day-0");
  }, days);

test("GT-162: NBA makes the page once, right after the day's board, with that day's NBA Slate on top; a second click only goes there", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("page-day")).toBeVisible();
  await dayPages(page, ["2026-12-15", "2026-12-23"]);
  await expect(sport(page, "nba")).toBeVisible({ timeout: 20_000 });
  await expect(sport(page, "football")).toBeVisible();
  // TennisKit was never used here: it is not asked, and there is no button
  await expect(sport(page, "tennis")).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath("day.png") });
  await sport(page, "nba").click();
  expect(await names(page)).toEqual(["Before", "Board 1", "Tue 15 Dec · NBA", "Board 2"]);
  expect(await now(page)).toBe("Tue 15 Dec · NBA");
  const slate = page.getByTestId("slate-widget");
  await expect(slate.locator(".ck-slate-card").first()).toBeVisible({ timeout: 20_000 });
  await expect.poll(async () => Math.round((await shapes(page))[0]!.w)).toBeGreaterThan(1000); // two games: two of its three columns
  expect(await shapes(page)).toMatchObject([{ type: "calendarkit-slate", date: "2026-12-15", x: 0 }]);
  const [bar, top] = [(await page.locator(".gk-toolbar").boundingBox())!, (await slate.boundingBox())!];
  expect(top.y).toBeGreaterThan(bar.y + bar.height);
  expect(top.y).toBeLessThan(120);
  // nothing is picked, so the keys are the page's; its own buttons are the way back, not more boards
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds().length)).toBe(0);
  await expect(sport(page, "nba")).toHaveCount(0);
  await expect(page.getByTestId("day-extras")).toHaveCount(0);
  await expect(page.getByTestId("page-day")).toHaveText("Day: Tue 15 Dec 2026 · page 2 of 2");
  await page.screenshot({ path: test.info().outputPath("nba.png") });

  await page.getByTestId("back-to-day").click();
  expect(await now(page)).toBe("Board 1");
  await sport(page, "nba").click();
  expect(await now(page)).toBe("Tue 15 Dec · NBA");
  expect(await names(page)).toHaveLength(4);

  // football beside it, with its own Slate; Extras still belongs to the day
  await page.getByTestId("back-to-day").click();
  await sport(page, "football").click();
  await expect(page.locator(".fk-card").first()).toBeVisible({ timeout: 20_000 });
  expect(await shapes(page)).toMatchObject([{ type: "sport-slate", sports: "football", date: "2026-12-15" }]);
  await page.getByTestId("back-to-day").click();
  await page.getByTestId("day-extras").click();
  expect((await names(page)).sort()).toEqual(["Before", "Board 1", "Board 2", "Tue 15 Dec · Extras", "Tue 15 Dec · Football", "Tue 15 Dec · NBA"]);
  await page.getByTestId("back-to-day").click();
  expect(await now(page)).toBe("Board 1");

  // it is an ordinary page: it is there after a reload, and what is put on it never changes its day
  await sport(page, "nba").click();
  await page.evaluate(() => void (window as any).editor.createShape({ type: "calendarkit-slate", x: 100, y: 900, props: { date: "2026-12-20" } }));
  await expect(page.getByTestId("page-day")).toHaveAttribute("data-day", "2026-12-15");
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  expect(await now(page)).toBe("Tue 15 Dec · NBA");
  expect(await shapes(page)).toHaveLength(2);
});

test("GT-162: a sport with nothing on has no button; the two files are asked for once, not on every page or load", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (r) => {
    const { pathname } = new URL(r.url());
    if (/^\/(calendar\/data\/schedule|football\/data\/snapshot)\.json$/.test(pathname)) asked.push(pathname);
  });
  await open(page);
  await dayPages(page, ["2026-12-23", "2026-12-09", "2026-12-24"]);
  await expect(sport(page, "nba")).toBeVisible({ timeout: 20_000 });
  const show = (n: number) => page.evaluate((n) => void (window as any).editor.setCurrentPage(`page:day-${n}`), n);
  // both files are known by the time football's day has its button
  await show(1);
  await expect(sport(page, "football")).toBeVisible({ timeout: 20_000 });
  await expect(sport(page, "nba")).toHaveCount(0);
  await show(0);
  await expect(sport(page, "nba")).toBeVisible();
  await expect(sport(page, "football")).toHaveCount(0);
  await show(2);
  await expect(page.getByTestId("day-extras")).toBeVisible();
  await expect(sport(page, "nba")).toHaveCount(0);
  await expect(sport(page, "football")).toHaveCount(0);
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await show(0);
  await expect(sport(page, "nba")).toBeVisible();
  await page.waitForTimeout(2_000);
  expect(asked.sort()).toEqual(["/calendar/data/schedule.json", "/football/data/snapshot.json"]);
});

test("GT-162: one undo takes the page back, redo brings it with its Slate", async ({ page }) => {
  await open(page);
  await dayPages(page, ["2026-12-15"]);
  await sport(page, "nba").click({ timeout: 20_000 });
  await expect(page.locator(".ck-slate-card").first()).toBeVisible({ timeout: 20_000 });
  await page.evaluate(() => void (window as any).editor.undo());
  await expect.poll(() => names(page)).toEqual(["Before", "Board 1"]);
  await page.evaluate(() => void (window as any).editor.redo());
  await expect.poll(() => names(page)).toEqual(["Before", "Board 1", "Tue 15 Dec · NBA"]);
  expect(await page.evaluate(() => { const e = (window as any).editor; return [...e.getPageShapeIds(e.getPages()[2].id)].map((id: string) => e.getShape(id).type); })).toEqual(["calendarkit-slate"]);
});

test("GT-162: Tennis, once TennisKit was used here: a button on a day with matches, its board has the Tennis Slate", async ({ page }) => {
  const s = await tennis(page);
  await openOn(page);
  await addDrawn(page);
  const tk = sport(page, "tennis");
  await expect(tk).toBeVisible({ timeout: 20_000 });
  await tk.click();
  await expect(lines(page).first()).toBeVisible({ timeout: 20_000 });
  expect(await now(page)).toBe("Tue 7 Jan · Tennis");
  expect(await shapes(page)).toMatchObject([{ type: "tennis-slate", date: BIG_DAY }]);
  // a day without a match, and TennisKit off: no button
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.createPage({ id: "page:none", name: "None", meta: { day: "2025-12-24" } });
    e.setCurrentPage("page:none");
  });
  await expect.poll(() => s.asked.some((p) => p.includes("2025-12-24"))).toBe(true);
  await expect(tk).toHaveCount(0);
});
