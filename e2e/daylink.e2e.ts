import { expect, test, type Page } from "./test";

/**
 * GT-23: a link opens the page of a given day (src/pages/dayLink.ts).
 * "/?date=2026-11-24" lands on the page whose name has that day in it, and
 * "date" leaves the address. No such page: a short note, and the page stays.
 * The test's pages are its own (a fresh browser profile) and deleted at the end.
 */

const pageName = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPage().name as string);
const search = (page: Page) => page.evaluate(() => location.search);

async function open(page: Page, address: string) {
  await page.goto(address);
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

/** Makes pages with these names after the ones there; the first page stays the current one. */
async function makePages(page: Page, names: string[]) {
  await page.evaluate((names) => {
    const editor = (window as any).editor;
    for (const name of names) editor.createPage({ name });
  }, names);
  await expect.poll(() => page.evaluate(() => (window as any).editor.getPages().map((p: any) => p.name as string))).toEqual(expect.arrayContaining(names));
  // tldraw saves 350 ms after a change
  await page.waitForTimeout(700);
}

async function cleanUp(page: Page, keep: string[]) {
  await page.evaluate((keep) => {
    const editor = (window as any).editor;
    editor.setCurrentPage(keep[0]);
    for (const p of editor.getPages()) if (!keep.includes(p.id)) editor.deletePage(p.id);
  }, keep);
}

const pageIds = (page: Page) => page.evaluate(() => (window as any).editor.getPages().map((p: any) => p.id) as string[]);

test("GT-23: a day in the address opens the page named with that day", async ({ page }) => {
  await open(page, "/");
  const keep = await pageIds(page);
  const first = await pageName(page);
  await makePages(page, ["24/11/2026", "Other"]);
  expect(await pageName(page)).toBe(first);

  await open(page, "/?date=2026-11-24");
  await expect.poll(() => pageName(page)).toBe("24/11/2026");
  await expect(page).toHaveTitle("Gauntlet · 24/11/2026");
  expect(await search(page)).toBe("");
  await expect(page.getByTestId("day-link-note")).toHaveCount(0);
  // The jump picks nothing and edits nothing
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds().length)).toBe(0);
  expect(await page.evaluate(() => (window as any).editor.getEditingShapeId())).toBeNull();

  // A later reload behaves as ever: the page you were on
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect.poll(() => pageName(page)).toBe("24/11/2026");

  await cleanUp(page, keep);
});

test("GT-23: no page for that day: a note that goes away, and the page stays", async ({ page }) => {
  await open(page, "/");
  const keep = await pageIds(page);
  await makePages(page, ["24/11/2026"]);
  const first = await pageName(page);

  await open(page, "/?date=2026-11-25");
  const note = page.getByTestId("day-link-note");
  await expect(note).toBeVisible();
  await expect(note).toContainText("No board for 25/11/2026");
  expect(await pageName(page)).toBe(first);
  expect(await search(page)).toBe("");
  // It goes away by itself
  await expect(note).toHaveCount(0, { timeout: 10_000 });

  // Not a real day: the same note, with the text typed; never an error screen
  await open(page, "/?date=banana");
  await expect(note).toContainText("No board for banana");
  expect(await pageName(page)).toBe(first);
  expect(await search(page)).toBe("");
  await expect(page.getByTestId("sheet")).toBeVisible();

  await cleanUp(page, keep);
});

test("GT-23: two pages match: the right year wins, then the one furthest down", async ({ page }) => {
  await open(page, "/");
  const keep = await pageIds(page);
  await makePages(page, ["24/11/26 NBA", "24/11", "5/11 first", "05/11 second"]);

  // The right year wins over a name with no year further down
  await open(page, "/?date=2026-11-24");
  await expect.poll(() => pageName(page)).toBe("24/11/26 NBA");

  // Both with no year: the one furthest down the list; and it wins over the page kept for a reload
  await open(page, "/?date=2026-11-05");
  await expect.poll(() => pageName(page)).toBe("05/11 second");

  // A name with no year matches that day of any year
  await open(page, "/?date=2030-11-24");
  await expect.poll(() => pageName(page)).toBe("24/11");

  await cleanUp(page, keep);
});
