import { expect, test, type Page } from "./test";

/**
 * GT-32 step 5: the whiteboard keeps its newest 30 pages (a setting on the
 * Saved boards page). With more, the oldest leave on their own, each only
 * with a checked copy in the library; the page shown and a page kept with
 * "Keep this page in the whiteboard" stay; a page put back is the newest.
 * The "picked folder" is a folder in the browser's private file system
 * (OPFS), as in savedboards.e2e.ts: the picker can't be clicked by a test.
 */

const FOLDER_DB = "gauntlet-backup-folder";
const DIR = "test-keep-pages";

async function useTestFolder(page: Page) {
  await page.evaluate(
    async ({ db: name, dir }) => {
      const root = await navigator.storage.getDirectory();
      await root.removeEntry(dir, { recursive: true }).catch(() => {});
      const folder = await root.getDirectoryHandle(dir, { create: true });
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open(name, 1);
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
    },
    { db: FOLDER_DB, dir: DIR },
  );
}

async function openWhiteboard(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window && "gauntletLibrary" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}


const pageNames = (page: Page) => page.evaluate(() => ((window as any).editor.getPages() as any[]).map((p) => p.name));

/** The fresh whiteboard's one page, then pages "Page 2" to "Page n"; shows the last. Returns the page ids. */
const makePages = (page: Page, n: number) =>
  page.evaluate((n) => {
    const editor = (window as any).editor;
    editor.renamePage(editor.getPages()[0].id, "Page 1");
    for (let i = 2; i <= n; i++) editor.createPage({ name: `Page ${i}` });
    const ids = (editor.getPages() as any[]).map((p) => p.id as string);
    editor.setCurrentPage(ids.at(-1));
    return ids;
  }, n);

const saveNow = (page: Page) => page.evaluate(() => (window as any).gauntletLibrary.saveNow());

test.describe("GT-32 the whiteboard keeps its newest pages", () => {
  test("with 31 pages the oldest moves to Saved boards, only once its copy is checked; put back, it is the newest", async ({ page }) => {
    test.setTimeout(150_000);
    await openWhiteboard(page);
    const ids = await makePages(page, 31);
    // No save folder: no copy, so nothing leaves.
    expect((await saveNow(page)).skipped).toBe("no-folder");
    expect(await pageNames(page)).toHaveLength(31);

    await useTestFolder(page);
    const result = await saveNow(page);
    expect(result.failed).toEqual({});
    expect(result.written).toHaveLength(31);
    const names = await pageNames(page);
    expect(names).toHaveLength(30);
    expect(names[0]).toBe("Page 2");
    await expect(page.getByTestId("day-link-note")).toContainText('"Page 1" moved to Saved boards. The whiteboard keeps its newest 30 pages.');
    // A reload keeps 30 (once tldraw has saved: it writes 350 ms after a change).
    await page.waitForTimeout(1_000);
    await page.reload();
    await page.waitForFunction(() => "editor" in window);
    expect(await pageNames(page)).toHaveLength(30);

    // It is in Saved boards; put back, it is the last page, and the oldest now ("Page 2") leaves instead.
    await page.goto(`/library/?open=${ids[0]!.replace(/^page:/, "")}.json`);
    await expect(page.getByTestId("saved-board-name")).toHaveText("Page 1");
    await page.getByTestId("saved-board-send").click();
    await expect(page.getByTestId("saved-board-sent")).toBeVisible();
    await openWhiteboard(page);
    await expect.poll(async () => (await pageNames(page)).at(-1), { timeout: 20_000 }).toBe("Page 1");
    await saveNow(page);
    const after = await pageNames(page);
    expect(after).toHaveLength(30);
    expect(after[0]).toBe("Page 3");
    expect(after.at(-1)).toBe("Page 1");
  });

  test("a kept page stays, and the number is a setting", async ({ page }) => {
    test.setTimeout(150_000);
    await openWhiteboard(page);
    await useTestFolder(page);
    const ids = await makePages(page, 30);
    // Keep "Page 1" (the menu, on that page).
    await page.evaluate((id) => void (window as any).editor.setCurrentPage(id), ids[0]);
    await page.getByTestId("main-menu.button").click();
    await page.getByTestId("main-menu.keep-page").click();
    expect(await page.evaluate(() => (window as any).editor.getCurrentPage().meta.keep)).toBe(true);
    await page.evaluate((id) => void (window as any).editor.setCurrentPage(id), ids.at(-1));
    await page.evaluate(() => void (window as any).editor.createPage({ name: "Page 31" }));
    await saveNow(page);
    let names = await pageNames(page);
    expect(names).toHaveLength(30);
    expect(names.slice(0, 2)).toEqual(["Page 1", "Page 3"]);

    // The setting: 28 on the Saved boards page (its ⚙, GT-46).
    await page.goto("/library/");
    await page.getByTestId("saved-boards-settings").click();
    const n = page.getByTestId("saved-boards-keep-number");
    await expect(n).toHaveValue("30");
    await n.fill("28");
    await page.getByTestId("saved-boards-keep-save").click();
    await openWhiteboard(page);
    await saveNow(page);
    names = await pageNames(page);
    expect(names).toHaveLength(28);
    expect(names.slice(0, 2)).toEqual(["Page 1", "Page 5"]);
    // Let it go: the menu says so, and it is the next to leave.
    await page.evaluate(() => {
      const editor = (window as any).editor;
      editor.setCurrentPage(editor.getPages()[0].id);
    });
    await page.getByTestId("main-menu.button").click();
    await expect(page.getByTestId("main-menu.keep-page")).toContainText("Let this page move to Saved boards");
  });
});
