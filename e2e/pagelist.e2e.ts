import { whiteboardSaved } from "./helpers";
import { expect, test, type Page } from "./test";

/**
 * GT-139: the page list goes by day (src/pages/dayOrder.ts): one group a day, the oldest on top, and "Page 2" is a
 * page's place inside its day. GT-140: his list of 26 December 2026 (Pages 8 to 16, 14 and 15 deleted, "Page 16" of the
 * 26th below the 27th), where "Move up" left "Page 12" above "Page 11".
 */
test.use({ viewport: { width: 1600, height: 1000 } });

const DAYS = ["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-26", "2026-12-27", "2026-12-26"];
const NAMES = ["Page 9", "Page 10", "Page 11", "Page 12", "Page 13", "Page 16"];

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window && "gauntletLibrary" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}
/** A page a day, each with a Slate of its day, instead of the first page; the ids by their names above. */
async function makePages(page: Page): Promise<Record<string, string>> {
  return page.evaluate(
    ({ days, names }) => {
      const e = (window as any).editor;
      const first = e.getPages()[0].id;
      const ids: Record<string, string> = {};
      days.forEach((date, i) => {
        const id = `page:gt139-${i}`;
        e.createPage({ id, name: names[i] });
        e.createShape({ id: `shape:gt139-${i}`, type: "calendarkit-slate", parentId: id, x: 100, y: 100, props: { date } });
        ids[names[i]!] = id;
      });
      e.setCurrentPage(ids["Page 12"]);
      e.deletePage(first);
      return ids;
    },
    { days: DAYS, names: NAMES },
  );
}
const ids = (page: Page) => page.evaluate(() => ((window as any).editor.getPages() as any[]).map((p) => p.id as string));
const undo = (page: Page) => page.evaluate(() => void (window as any).editor.undo());
const redo = (page: Page) => page.evaluate(() => void (window as any).editor.redo());
const items = (page: Page) => page.getByTestId("page-menu.item");

async function openList(page: Page) {
  if (!(await page.getByTestId("page-menu.list").isVisible())) await page.getByTestId("page-position").click();
  await expect(page.getByTestId("page-menu.list")).toBeVisible();
}
/** The list as it is seen, top to bottom: "day / name". */
async function rows(page: Page) {
  await openList(page);
  return items(page).evaluateAll((els) => {
    const words = (s: string) => (s === "none" ? "" : s.replace(/^"|"$/g, ""));
    return els
      .map((el) => {
        const button = el.querySelector(".tlui-page-menu__item__button")!;
        const label = button.querySelector(".tlui-button__label")!;
        const real = getComputedStyle(label).fontSize === "0px" ? "" : (label as HTMLElement).innerText.trim();
        return { y: el.getBoundingClientRect().y, text: `${words(getComputedStyle(button, "::before").content)} / ${real}${words(getComputedStyle(label, "::after").content)}` };
      })
      .sort((a, b) => a.y - b.y)
      .map((r) => r.text);
  });
}
async function openMenu(page: Page, id: string) {
  await openList(page);
  const item = page.locator(`.tlui-page-menu__item[data-pageid="${id}"]`);
  await item.hover();
  await item.getByTestId("page-menu.item-submenu").click();
  await expect(page.getByTestId("page-menu.rename")).toBeVisible();
}

const LIST = [" / Thu 24 Dec 2026", " / Fri 25 Dec 2026", "Sat 26 Dec 2026 / Page 1", " / Page 2", " / Page 3", " / Sun 27 Dec 2026"];

test("GT-139, GT-140: a group a day; a page moves only inside its day and the numbers follow; its typed name goes with it", async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  const id = await makePages(page);
  // the page of the 26th made last is with its day, not at the end
  const order = ["Page 9", "Page 10", "Page 11", "Page 12", "Page 16", "Page 13"].map((n) => id[n]!);
  expect(await ids(page)).toEqual(order);
  expect(await rows(page)).toEqual(LIST);
  expect(await page.locator(".tlui-page-menu__wrapper").evaluate((el) => getComputedStyle(el, "::before").content)).toBe('"Drag a page to change its place in its day"');
  await page.screenshot({ path: test.info().outputPath("list.png") });

  // GT-140: "Move up" on his Page 12, the second of its day
  await openMenu(page, id["Page 12"]!);
  await page.getByTestId("page-menu.move-up").click();
  const swapped = [order[0], order[1], order[3], order[2], order[4], order[5]];
  await expect.poll(() => ids(page)).toEqual(swapped);
  expect(await rows(page)).toEqual(LIST);
  // it is the first of its day now: it can only go down; the last can only go up; a day's only page can do neither
  await openMenu(page, id["Page 12"]!);
  await expect(page.getByTestId("page-menu.move-up")).toBeHidden();
  await expect(page.getByTestId("page-menu.move-down")).toBeVisible();
  await page.keyboard.press("Escape");
  await openMenu(page, id["Page 16"]!);
  await expect(page.getByTestId("page-menu.move-up")).toBeVisible();
  await expect(page.getByTestId("page-menu.move-down")).toBeHidden();
  await page.keyboard.press("Escape");
  await openMenu(page, id["Page 10"]!);
  await expect(page.getByTestId("page-menu.move-up")).toBeHidden();
  await expect(page.getByTestId("page-menu.move-down")).toBeHidden();
  await page.keyboard.press("Escape");
  await undo(page);
  await expect.poll(() => ids(page)).toEqual(order);
  await redo(page);
  await expect.poll(() => ids(page)).toEqual(swapped);
  await undo(page);

  // dragged to the very top of the list, it is the first of its own day
  await openList(page);
  const from = (await page.locator(`.tlui-page-menu__item[data-pageid="${id["Page 16"]}"]`).boundingBox())!;
  const top = (await page.locator(`.tlui-page-menu__item[data-pageid="${id["Page 9"]}"]`).boundingBox())!;
  await page.mouse.move(from.x + 40, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, top.y + 4, { steps: 12 });
  await page.mouse.up();
  await expect.poll(() => ids(page)).toEqual([order[0], order[1], order[4], order[2], order[3], order[5]]);
  await expect.poll(() => rows(page)).toEqual(LIST);
  await undo(page);
  await expect.poll(() => ids(page)).toEqual(order);

  // the box to rename says what the list says; a typed name stays with its page
  await openMenu(page, id["Page 12"]!);
  await page.getByTestId("page-menu.rename").click();
  const box = page.locator(".tlui-page-menu__item__input");
  await expect(box).toHaveValue("Page 2");
  await page.keyboard.type("Parlays");
  await page.keyboard.press("Enter");
  await expect.poll(() => rows(page)).toEqual([...LIST.slice(0, 3), " / Parlays", ...LIST.slice(4)]);
  await openMenu(page, id["Page 12"]!);
  await page.getByTestId("page-menu.move-up").click();
  await expect.poll(() => rows(page)).toEqual([...LIST.slice(0, 2), "Sat 26 Dec 2026 / Parlays", " / Page 2", ...LIST.slice(4)]);

  // kept by a reload
  await page.waitForTimeout(1_000);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  expect(await ids(page)).toEqual(swapped);
});

test("GT-139: a page whose Slate shows another day goes to that day by itself, in the same undo step; the page shown stays the same", async ({ page }) => {
  await open(page);
  const id = await makePages(page);
  const before = await ids(page);
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.markHistoryStoppingPoint("another day");
    e.updateShape({ id: "shape:gt139-3", type: "calendarkit-slate", props: { date: "2026-12-24" } });
  });
  await expect.poll(() => ids(page)).toEqual(["Page 9", "Page 12", "Page 10", "Page 11", "Page 16", "Page 13"].map((n) => id[n]));
  await expect(page.getByTestId("page-position")).toContainText("2 / 6");
  await expect(page.getByTestId("page-day")).toHaveText("Day: Thu 24 Dec 2026 · page 2 of 2");
  expect(await page.evaluate(() => (window as any).editor.getCurrentPageId())).toBe(id["Page 12"]);
  expect(await rows(page)).toEqual(["Thu 24 Dec 2026 / Page 1", " / Page 2", " / Fri 25 Dec 2026", "Sat 26 Dec 2026 / Page 1", " / Page 2", " / Sun 27 Dec 2026"]);
  await undo(page);
  await expect.poll(() => ids(page)).toEqual(before);
  await expect(page.getByTestId("page-day")).toHaveText("Day: Sat 26 Dec 2026 · page 2 of 3");
});

test("GT-139: a whiteboard from before is put in order when it opens, and which pages came first is not changed by it", async ({ page }) => {
  await open(page);
  const id = await makePages(page);
  // as an older gauntlet left it on this PC: in the order the pages came, nothing remembered
  const came = NAMES.map((n) => id[n]!);
  await whiteboardSaved(page);
  await page.evaluate(async (came) => {
    const e = (window as any).editor;
    const indexes = (e.getPages() as any[]).map((p) => p.index);
    const records = came.map((id, i) => {
      const { came: _came, ...meta } = e.getPage(id).meta;
      return { ...e.getPage(id), index: indexes[i], meta };
    });
    const open = indexedDB.open("TLDRAW_DOCUMENT_v2gauntlet-whiteboard");
    const db = await new Promise<IDBDatabase>((done) => (open.onsuccess = () => done(open.result)));
    const tx = db.transaction("records", "readwrite");
    for (const r of records) tx.objectStore("records").put(r, r.id);
    await new Promise((done) => (tx.oncomplete = done));
    db.close();
  }, came);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect.poll(() => ids(page)).toEqual(["Page 9", "Page 10", "Page 11", "Page 12", "Page 16", "Page 13"].map((n) => id[n]));
  const first = await page.evaluate(() => ((window as any).editor.getPages() as any[]).sort((a, b) => a.meta.came - b.meta.came).map((p) => p.id));
  expect(first).toEqual(came);
});

test("GT-139: \"Move to page\" in the right-click menu calls the pages as the list does", async ({ page }) => {
  await open(page);
  const id = await makePages(page);
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.createShape({ id: "shape:gt139-box", type: "geo", x: 900, y: 600, props: { w: 120, h: 80, fill: "solid" } });
    e.select("shape:gt139-box");
  });
  const at = await page.evaluate(() => {
    const e = (window as any).editor;
    const b = e.getShapePageBounds("shape:gt139-box");
    return e.pageToScreen({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
  });
  await page.mouse.click(at.x, at.y, { button: "right" });
  await page.getByTestId("context-menu-sub.move-to-page-button").click();
  const label = page.getByTestId(`context-menu.${id["Page 16"]}`).locator(".tlui-button__label");
  await expect(label).toBeVisible();
  expect(await label.evaluate((el) => [getComputedStyle(el).fontSize, getComputedStyle(el, "::after").content])).toEqual(["0px", '"Sat 26 Dec 2026 · page 3"']);
  await page.screenshot({ path: test.info().outputPath("move-to.png") });
});
