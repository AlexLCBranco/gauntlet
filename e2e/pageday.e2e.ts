import { expect, test, type Page } from "./test";

/**
 * GT-43: every page knows its real day (src/pages/pageDay.ts): set by hand,
 * else its Slates' and Bets' day, else the day it was made, else its name,
 * else the day it was saved. The library copy keeps it; "Day: …" next to
 * the page arrows shows it and changes it; "/?date=" finds a page by it.
 * As in library.e2e.ts, the "picked folder" is a folder in the browser's
 * private file system (OPFS): the picker itself can't be clicked by a test.
 */

const DIR = "test-page-day";

async function useTestFolder(page: Page) {
  await page.evaluate(async (dir) => {
    const root = await navigator.storage.getDirectory();
    await root.removeEntry(dir, { recursive: true }).catch(() => {});
    const folder = await root.getDirectoryHandle(dir, { create: true });
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("gauntlet-backup-folder", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("handles");
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("handles", "readwrite");
      tx.objectStore("handles").put(folder, "folder");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    window.dispatchEvent(new Event("gauntlet:backup-folder-changed"));
  }, DIR);
}

const copyOf = (page: Page, pageId: string) =>
  page.evaluate(
    async ({ dir, name }) => {
      const root = await navigator.storage.getDirectory();
      try {
        const lib = await (await root.getDirectoryHandle(dir)).getDirectoryHandle("gauntlet-library");
        return JSON.parse(await (await (await lib.getFileHandle(name)).getFile()).text());
      } catch {
        return null;
      }
    },
    { dir: DIR, name: `${pageId.replace(/^page:/, "")}.json` },
  );

async function open(page: Page, path = "/") {
  await page.goto(path);
  await page.waitForFunction(() => "editor" in window && "gauntletLibrary" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

const saveLibrary = (page: Page) => page.evaluate(() => (window as any).gauntletLibrary.saveNow());

/** Saves until the copy has that day (the store tells the library of a change a moment later). */
const savedDay = (page: Page, id: string) =>
  expect.poll(async () => {
    await saveLibrary(page);
    return (await copyOf(page, id))?.day ?? null;
  });

/** A page with that name (not shown), with a Slate of `slate` on it when given. Returns its id. */
const makePage = (page: Page, name: string, slate?: string) =>
  page.evaluate(
    ({ name, slate }) => {
      const e = (window as any).editor;
      e.createPage({ name });
      const id = e.getPages().at(-1).id;
      if (slate) e.createShape({ type: "calendarkit-slate", parentId: id, x: 100, y: 100, props: { date: slate } });
      return id as string;
    },
    { name, slate },
  );

const today = (page: Page) =>
  page.evaluate(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });

test.describe("GT-43 every page knows its real day", () => {
  test('"Page 5" with a Slate of 14 Nov is saved with day 2026-11-14', async ({ page }) => {
    test.setTimeout(90_000);
    await open(page);
    await useTestFolder(page);
    const id = await makePage(page, "Page 5", "2026-11-14");
    await savedDay(page, id).toBe("2026-11-14");
    const copy = await copyOf(page, id);
    expect(copy.dayFrom).toBe("widget");
  });

  test("a new page remembers the day it was made, and shows it", async ({ page }) => {
    await open(page);
    // The › button on the last page makes a new one.
    const count = await page.evaluate(() => (window as any).editor.getPages().length);
    await page.evaluate(() => {
      const e = (window as any).editor;
      e.setCurrentPage(e.getPages().at(-1).id);
    });
    await page.getByRole("button", { name: "Next page" }).click();
    await expect.poll(() => page.evaluate(() => (window as any).editor.getPages().length)).toBe(count + 1);
    const made = await page.evaluate(() => (window as any).editor.getCurrentPage().meta.made);
    expect(made).toBe(await today(page));
    await expect(page.getByTestId("page-day")).toHaveAttribute("data-from", "made");
    await expect(page.getByTestId("page-day")).toHaveAttribute("data-day", made);
  });

  test("changing the day by hand rewrites the copy and survives a reload", async ({ page }) => {
    test.setTimeout(90_000);
    await open(page);
    await useTestFolder(page);
    const id = await makePage(page, "Page 6", "2026-11-14");
    await page.evaluate((id) => {
      (window as any).editor.setCurrentPage(id);
    }, id);
    await expect(page.getByTestId("page-day")).toHaveText("Day: Sat 14 Nov 2026");
    await savedDay(page, id).toBe("2026-11-14");

    await page.getByTestId("page-day").click();
    await expect(page.getByText("Change day")).toBeVisible();
    await page.getByTestId("page-day-input").fill("2026-11-02");
    await expect(page.getByTestId("page-day")).toHaveText("Day: Mon 2 Nov 2026");
    await expect(page.getByTestId("page-day")).toHaveAttribute("data-from", "hand");
    // One undo step: undo gives the Slate's day back, redo the hand day.
    await page.evaluate(() => void (window as any).editor.undo());
    await expect(page.getByTestId("page-day")).toHaveAttribute("data-day", "2026-11-14");
    await page.evaluate(() => void (window as any).editor.redo());
    await expect(page.getByTestId("page-day")).toHaveAttribute("data-day", "2026-11-02");

    await savedDay(page, id).toBe("2026-11-02");
    const copy = await copyOf(page, id);
    expect(copy.dayFrom).toBe("hand");
    expect(copy.content.pageRecord.meta.day).toBe("2026-11-02");

    await page.reload();
    await page.waitForFunction(() => "editor" in window);
    await expect(page.getByTestId("page-day")).toHaveAttribute("data-day", "2026-11-02");
    await expect(page.getByTestId("page-day")).toHaveAttribute("data-from", "hand");
  });

  test("/?date= opens a page whose name has no day", async ({ page }) => {
    await open(page);
    const id = await makePage(page, "Page 7", "2026-11-20");
    // A page named with a near day must not be taken instead.
    const named = await makePage(page, "Page 8 21/11");
    // An old page (no made day), so its name gives its day: made now, right after Page 7, it would start with
    // Page 7's day (GT-56).
    await page.evaluate((id) => {
      const e = (window as any).editor;
      const { made: _made, ...meta } = e.getPage(id).meta;
      e.updatePage({ id, meta });
    }, named);
    // Let tldraw keep the pages before the reload.
    await page.waitForTimeout(1_000);
    await open(page, "/?date=2026-11-20");
    await expect.poll(() => page.evaluate(() => (window as any).editor.getCurrentPageId())).toBe(id);
    await expect(page.getByTestId("page-day")).toHaveAttribute("data-day", "2026-11-20");
  });

  test("a page loaded without a made day does not get one", async ({ page }) => {
    await open(page);
    const id = await makePage(page, "Old page");
    await page.evaluate((id) => {
      const e = (window as any).editor;
      const { made: _made, ...meta } = e.getPage(id).meta;
      e.updatePage({ id, meta });
    }, id);
    await page.waitForTimeout(1_000);
    await page.reload();
    await page.waitForFunction(() => "editor" in window);
    expect(await page.evaluate((id) => (window as any).editor.getPage(id).meta, id)).not.toHaveProperty("made");
  });
});

test.describe("GT-117 a second page for a day", () => {
  test.use({ viewport: { width: 1600, height: 1000 } });
  const day = (page: Page) => page.getByTestId("page-day");
  const add = (page: Page) => page.getByTestId("add-day-page");
  const names = (page: Page) => page.evaluate(() => (window as any).editor.getPages().map((p: any) => p.name) as string[]);
  const slate = (page: Page, date: string) =>
    page.evaluate((date) => void (window as any).editor.createShape({ type: "calendarkit-slate", x: 100, y: 100, props: { date } }), date);

  test("the button says the day; the new page is page 2 of 2, right after page 1, and future Slates do not change it; one undo takes it back; the day link opens page 1; Saved boards keep both", async ({ page }) => {
    test.setTimeout(120_000);
    await open(page);
    await useTestFolder(page);
    // an empty page has no day of its own: no button
    await expect(add(page)).toHaveCount(0);
    const first = await page.evaluate(() => (window as any).editor.getCurrentPageId() as string);
    await slate(page, "2026-12-23");
    await expect(add(page)).toHaveText("+ Page for Wed 23 Dec");
    await expect(day(page)).toHaveText("Day: Wed 23 Dec 2026");
    const next = await makePage(page, "Page 2", "2026-12-24");

    await add(page).click();
    await expect(day(page)).toHaveText("Day: Wed 23 Dec 2026 · page 2 of 2");
    await expect(page.getByTestId("page-position")).toContainText("2 / 3");
    const second = await page.evaluate(() => (window as any).editor.getCurrentPageId() as string);
    expect(await page.evaluate(() => (window as any).editor.getPages().map((p: any) => p.id))).toEqual([first, second, next]);
    expect(await names(page)).toEqual(["Page 1", "Page 2", "Page 3"]);

    // one undo takes the page back, redo brings it again
    await page.evaluate(() => void (window as any).editor.undo());
    await expect.poll(() => names(page)).toEqual(["Page 1", "Page 2"]);
    await page.evaluate(() => void (window as any).editor.redo());
    await expect.poll(() => names(page)).toEqual(["Page 1", "Page 2", "Page 3"]);
    await page.evaluate((id) => void (window as any).editor.setCurrentPage(id), second);

    // Slates of other days, for reference
    await slate(page, "2026-12-25");
    await slate(page, "2026-12-25");
    await page.waitForTimeout(300);
    await expect(day(page)).toHaveText("Day: Wed 23 Dec 2026 · page 2 of 2");
    await expect(add(page)).toHaveText("+ Page for Wed 23 Dec");

    // the page list: the day over its first page, nothing over its second
    await page.getByTestId("page-position").click();
    const heads = await page.getByTestId("page-menu.item").evaluateAll((els) => els.map((el) => getComputedStyle(el.querySelector(".tlui-page-menu__item__button")!, "::before").content));
    expect(heads).toEqual(['"Wed 23 Dec 2026"', "none", '"Thu 24 Dec 2026"']);
    await page.screenshot({ path: test.info().outputPath("list.png") });
    await page.keyboard.press("Escape");

    await savedDay(page, second).toBe("2026-12-23");
    await savedDay(page, first).toBe("2026-12-23");
    expect((await copyOf(page, second)).dayFrom).toBe("hand");

    await page.waitForTimeout(1_000);
    await open(page, "/?date=2026-12-23");
    await expect.poll(() => page.evaluate(() => (window as any).editor.getCurrentPageId())).toBe(first);
    await expect(day(page)).toHaveText("Day: Wed 23 Dec 2026 · page 1 of 2");
  });

  test("\"+ Empty page\" in the page list makes a page with no day of its own, also after a page that has one", async ({ page }) => {
    await open(page);
    await slate(page, "2026-11-14");
    await expect(add(page)).toHaveText("+ Page for Sat 14 Nov");
    await page.getByTestId("page-position").click();
    await expect(page.getByTestId("page-menu.create")).toHaveText("+ Empty page");
    await page.getByTestId("page-menu.create").click();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("page-position")).toContainText("2 / 2");
    await expect(day(page)).toHaveAttribute("data-day", await today(page));
    await expect(day(page)).toHaveAttribute("data-from", "made");
    await expect(add(page)).toHaveCount(0);
    await page.evaluate(() => void (window as any).editor.undo());
    await expect.poll(() => names(page)).toHaveLength(1);
  });

  test("in a narrow window the page controls stay clear of the zoom buttons", async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await open(page);
    await slate(page, "2026-12-23");
    await add(page).click();
    await expect(day(page)).toContainText("page 2 of 2");
    await page.waitForTimeout(700); // placed beside the watermark twice a second
    const pages = (await page.getByRole("group", { name: "Pages" }).boundingBox())!;
    const zoom = (await page.getByRole("button", { name: "Zoom in" }).boundingBox())!;
    expect(pages.x).toBeGreaterThan(zoom.x + zoom.width);
    expect(pages.x + pages.width).toBeLessThanOrEqual(1000);
    await page.screenshot({ path: test.info().outputPath("narrow.png") });
  });
});
