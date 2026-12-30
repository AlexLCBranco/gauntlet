import { useTestFolder } from "./savedDays";
import { whiteboardSaved } from "./helpers";
import { expect, test, type Page } from "./test";

/**
 * GT-153: "Extras", a second page for a day's board (src/pages/extras.ts, extrasPage.ts): made on the first click, with
 * the day's standings (GT-152) on top, and it moves to the Library together with its day.
 */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const extras = (page: Page) => page.getByTestId("day-extras");
const back = (page: Page) => page.getByTestId("back-to-day");
const names = (page: Page) => page.evaluate(() => ((window as any).editor.getPages() as any[]).map((p) => p.name as string));
const now = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPage().name as string);
const words = (page: Page) => page.getByTestId("standings-title-words");

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window && "gauntletLibrary" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}
/** The first page is "Before", then a page a day with that day's Slate; shows the first of them. */
const dayPages = (page: Page, days: readonly string[]) =>
  page.evaluate((days) => {
    const e = (window as any).editor;
    e.updatePage({ id: e.getCurrentPageId(), name: "Before", meta: { ...e.getCurrentPage().meta, day: "2026-12-01" } });
    days.forEach((date, i) => {
      e.createPage({ id: `page:day-${i}`, name: `Board ${i + 1}` });
      e.createShape({ type: "calendarkit-slate", parentId: `page:day-${i}`, x: 100, y: 100, props: { date } });
    });
    e.setCurrentPage("page:day-0");
  }, days);

test("GT-153: the first click makes it right after its day, with that day's standings; later clicks only go there; Back to the day returns; a day without a click has one page", async ({ page }) => {
  await open(page);
  // a page with no day has no such button
  await expect(extras(page)).toHaveCount(0);
  await expect(back(page)).toHaveCount(0);
  await dayPages(page, ["2026-12-15", "2026-12-16"]);
  await extras(page).click();
  expect(await names(page)).toEqual(["Before", "Board 1", "Tue 15 Dec · Extras", "Board 2"]);
  expect(await now(page)).toBe("Tue 15 Dec · Extras");
  await expect(words(page)).toHaveText("Before the games of Tue 15 Dec", { timeout: 20_000 });
  await expect(page.getByTestId("page-day")).toHaveText("Day: Tue 15 Dec 2026 · page 2 of 2");
  // on top, clear of the toolbar, with room left to write; nothing is picked, so the keys are the page's
  const st = (await page.getByTestId("standings-widget").boundingBox())!;
  const bar = (await page.locator(".gk-toolbar").boundingBox())!;
  expect(st.y).toBeGreaterThan(bar.y + bar.height);
  expect(st.y).toBeLessThan(120);
  expect(st.y + st.height).toBeLessThan(850);
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds().length)).toBe(0);
  await page.screenshot({ path: test.info().outputPath("extras.png") });

  await expect(extras(page)).toHaveCount(0);
  await back(page).click();
  expect(await now(page)).toBe("Board 1");
  await extras(page).click();
  expect(await now(page)).toBe("Tue 15 Dec · Extras");
  expect((await names(page)).length).toBe(4);

  // it is an ordinary page: what is put on it stays, and its standings stay on their day
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.createShape({ type: "calendarkit-slate", x: 100, y: 800, props: { date: "2026-12-20" } });
  });
  await expect(words(page)).toHaveText("Before the games of Tue 15 Dec");
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(words(page)).toHaveText("Before the games of Tue 15 Dec", { timeout: 20_000 });
  await back(page).click();
  expect(await now(page)).toBe("Board 1");

  // the next day was never clicked: one page
  await page.evaluate(() => void (window as any).editor.setCurrentPage("page:day-1"));
  await expect(page.getByTestId("page-day")).toHaveText("Day: Wed 16 Dec 2026");
});

test("GT-153: one undo takes the page back, redo brings it with its standings", async ({ page }) => {
  await open(page);
  await dayPages(page, ["2026-12-15"]);
  await extras(page).click();
  await expect(words(page)).toBeVisible({ timeout: 20_000 });
  await page.evaluate(() => void (window as any).editor.undo());
  await expect.poll(() => names(page)).toEqual(["Before", "Board 1"]);
  await page.evaluate(() => void (window as any).editor.redo());
  await expect.poll(() => names(page)).toEqual(["Before", "Board 1", "Tue 15 Dec · Extras"]);
  expect(await page.evaluate(() => { const e = (window as any).editor; return [...e.getPageShapeIds(e.getPages()[2].id)].map((id: string) => e.getShape(id).type); })).toEqual(["standings"]);
});

test("GT-153: it moves to the Library together with its day, by hand (one Undo gives both back) and by itself; the saved copy shows that day's standings", async ({ page, context }) => {
  test.setTimeout(120_000);
  await open(page);
  await useTestFolder(page);
  await dayPages(page, ["2026-12-15", "2026-12-16"]);
  await extras(page).click();
  await expect(words(page)).toBeVisible({ timeout: 20_000 });
  await back(page).click();
  await page.getByTestId("main-menu.button").click();
  await page.getByTestId("main-menu.move-page").click();
  await expect.poll(() => names(page), { timeout: 30_000 }).toEqual(["Before", "Board 2"]);
  await expect(page.getByTestId("day-link-note")).toContainText('"Board 1" and "Tue 15 Dec · Extras" moved to the Library.');
  await page.getByTestId("day-link-note-action").click();
  await expect.poll(() => names(page)).toEqual(["Before", "Board 1", "Tue 15 Dec · Extras", "Board 2"]);

  // by itself: 3 pages kept of 4, "Before" kept for good, the last one shown
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.updatePage({ id: e.getPages()[0].id, meta: { ...e.getPages()[0].meta, keep: true } });
    e.setCurrentPage(e.getPages()[3].id);
    localStorage.setItem("gauntlet:library:keep-7", "1");
    localStorage.setItem("gauntlet:library:keep", "3");
  });
  await expect
    .poll(async () => {
      await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
      return names(page);
    }, { timeout: 60_000 })
    .toEqual(["Before", "Board 2"]);

  const lib = await context.newPage();
  await lib.goto("/library/");
  await lib.getByTestId("pick-open").filter({ hasText: "Extras" }).click();
  await expect(lib.getByTestId("standings-title-words")).toHaveText("Before the games of Tue 15 Dec", { timeout: 20_000 });
});
