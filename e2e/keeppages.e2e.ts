import { expect, test, type Page } from "./test";
import { openNewest } from "./savedDays";

/**
 * GT-32 step 5 + GT-51: the whiteboard keeps its newest 7 pages (a setting
 * on the Saved boards page). With more, the oldest leave on their own, one
 * by one, each only with a checked copy in the library; the page shown and
 * a page kept with "Keep this page in the whiteboard" stay. "Move to Saved
 * boards" (the menu) moves one page now, with Undo. The "picked folder" is
 * a folder in the browser's private file system (OPFS), as in
 * savedboards.e2e.ts: the picker can't be clicked by a test.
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

/** Reading this copy back from the folder gives a cut-short file, so its check fails. */
const breakCopy = (page: Page, file: string) =>
  page.evaluate((file) => {
    const real = FileSystemFileHandle.prototype.getFile;
    FileSystemFileHandle.prototype.getFile = function (this: FileSystemFileHandle) {
      return this.name === file ? Promise.resolve(new File(["{"], file)) : real.call(this);
    };
  }, file);
const fileOf = (id: string) => `${id.replace(/^page:/, "")}.json`;

test.describe("GT-51 the whiteboard keeps 7 pages", () => {
  test("with 10 pages the 3 oldest move to Saved boards, each with a checked copy, in one quiet line; sent back, it is the newest", async ({ page }) => {
    test.setTimeout(150_000);
    await openWhiteboard(page);
    await page.evaluate(() => localStorage.setItem("gauntlet:library:keep", "30"));
    const ids = await makePages(page, 10);
    // No save folder: no copy, so nothing leaves.
    expect((await saveNow(page)).skipped).toBe("no-folder");
    expect(await pageNames(page)).toHaveLength(10);

    await useTestFolder(page);
    const result = await saveNow(page);
    expect(result.failed).toEqual({});
    expect(result.written).toHaveLength(10);
    // The 30 this browser had saved became 7 (once).
    expect(await page.evaluate(() => localStorage.getItem("gauntlet:library:keep"))).toBe("7");
    const names = await pageNames(page);
    expect(names).toEqual(["Page 4", "Page 5", "Page 6", "Page 7", "Page 8", "Page 9", "Page 10"]);
    await expect(page.getByTestId("day-link-note")).toHaveText(/^3 pages moved to Saved boards\./);
    // All three copies were checked before they left.
    const note = await page.evaluate(() => JSON.parse(localStorage.getItem("gauntlet:library")!));
    for (const id of ids.slice(0, 3)) expect(note.pages[id].checked).toBe(true);
    // A reload keeps 7 (once tldraw has saved: it writes 350 ms after a change).
    await page.waitForTimeout(1_000);
    await page.reload();
    await page.waitForFunction(() => "editor" in window);
    expect(await pageNames(page)).toHaveLength(7);

    // It is in Saved boards; sent back, it is the last page, and the oldest now ("Page 4") leaves instead.
    await page.goto(`/library/?open=${fileOf(ids[0]!)}`);
    await expect(page.getByTestId("saved-board-name")).toHaveText("Page 1");
    await page.getByTestId("saved-board-send").click();
    await expect(page.getByTestId("saved-board-sent")).toBeVisible();
    await openWhiteboard(page);
    await expect.poll(async () => (await pageNames(page)).at(-1), { timeout: 20_000 }).toBe("Page 1");
    await saveNow(page);
    const after = await pageNames(page);
    expect(after).toHaveLength(7);
    expect(after[0]).toBe("Page 5");
    expect(after.at(-1)).toBe("Page 1");
  });

  test("a kept page stays, and a page whose copy fails its check does not leave", async ({ page }) => {
    test.setTimeout(150_000);
    await openWhiteboard(page);
    await useTestFolder(page);
    const ids = await makePages(page, 10);
    await page.evaluate((id) => {
      const editor = (window as any).editor;
      editor.updatePage({ id, meta: { ...editor.getPage(id).meta, keep: true } });
    }, ids[0]);
    await breakCopy(page, fileOf(ids[1]!));
    const result = await saveNow(page);
    expect(Object.keys(result.failed)).toEqual([ids[1]]);
    // "Page 1" is kept, "Page 2" waits for a good copy; "Page 3" and "Page 4" leave. Never a newer page in its place.
    expect(await pageNames(page)).toEqual(["Page 1", "Page 2", "Page 5", "Page 6", "Page 7", "Page 8", "Page 9", "Page 10"]);
  });

  test("Move to Saved boards: saved and checked first, gone at once, and Undo gives back the same page", async ({ page }) => {
    test.setTimeout(120_000);
    await openWhiteboard(page);
    await useTestFolder(page);
    const ids = await makePages(page, 3);
    const target = ids[1]!;
    const recordsOf = (id: string) =>
      page.evaluate((id) => {
        const editor = (window as any).editor;
        const shapes = [...editor.getPageShapeIds(id)].map((s: string) => editor.getShape(s)).sort((a: any, b: any) => (a.id < b.id ? -1 : 1));
        return JSON.stringify({ page: editor.getPage(id), shapes, order: editor.getPages().map((p: any) => p.id) });
      }, id);
    await page.evaluate((id) => {
      const editor = (window as any).editor;
      editor.setCurrentPage(id);
      editor.createShapes([{ id: "shape:move-me", type: "geo", x: 200, y: 200, props: { w: 120, h: 80 } }]);
    }, target);
    const before = await recordsOf(target);
    // Not saved yet: it is saved and checked first.
    expect(await page.evaluate((id) => JSON.parse(localStorage.getItem("gauntlet:library") ?? "null")?.pages?.[id] ?? null, target)).toBeNull();
    await page.getByTestId("main-menu.button").click();
    await page.getByTestId("main-menu.move-page").click();
    await expect.poll(() => pageNames(page), { timeout: 30_000 }).toEqual(["Page 1", "Page 3"]);
    await expect(page.getByTestId("day-link-note")).toContainText('"Page 2" moved to Saved boards.');
    expect(await page.evaluate((id) => JSON.parse(localStorage.getItem("gauntlet:library")!).pages[id].checked, target)).toBe(true);

    await page.getByTestId("day-link-note-action").click();
    expect(await pageNames(page)).toEqual(["Page 1", "Page 2", "Page 3"]);
    expect(await page.evaluate(() => (window as any).editor.getCurrentPageId())).toBe(target);
    const back = JSON.parse(await recordsOf(target));
    const was = JSON.parse(before);
    // The same page: same id, place, name and things (its meta gains made: null only when it had no day made).
    expect({ ...back.page, meta: { ...back.page.meta, made: was.page.meta.made } }).toEqual(was.page);
    expect(back.shapes).toEqual(was.shapes);
    expect(back.order).toEqual(was.order);
  });

  test("drawing stays smooth while 21 pages move", async ({ page }) => {
    test.setTimeout(180_000);
    await openWhiteboard(page);
    await useTestFolder(page);
    // Saved first with room for all, then the number goes to 7: the pass only moves pages.
    await page.evaluate(() => {
      localStorage.setItem("gauntlet:library:keep-7", "1");
      localStorage.setItem("gauntlet:library:keep", "100");
    });
    await makePages(page, 28);
    expect((await saveNow(page)).failed).toEqual({});
    expect(await pageNames(page)).toHaveLength(28);
    await page.evaluate(() => localStorage.setItem("gauntlet:library:keep", "7"));
    const gaps = await page.evaluate(async () => {
      const out: number[] = [];
      let last = performance.now();
      let on = true;
      const tick = (t: number) => {
        out.push(t - last);
        last = t;
        if (on) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      await (window as any).gauntletLibrary.saveNow();
      on = false;
      return out.slice(1);
    });
    expect(await pageNames(page)).toHaveLength(7);
    await expect(page.getByTestId("day-link-note")).toHaveText(/^21 pages moved to Saved boards\./);
    const sorted = [...gaps].sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
    // A frame every 16 ms; drawing feels stuck past ~100 ms.
    expect(Math.max(...gaps)).toBeLessThan(100);
    expect(p95).toBeLessThan(40);
  });

  test("GT-107: moving a page in the list does not change which pages leave: the ones that came first do", async ({ page }) => {
    test.setTimeout(150_000);
    await openWhiteboard(page);
    const ids = await makePages(page, 8);
    // the oldest page goes to the bottom of the list, the newest to the top
    const move = async (n: number, entry: string, times: number) => {
      for (let i = 0; i < times; i++) {
        if (!(await page.getByTestId("page-menu.list").isVisible())) await page.getByTestId("page-position").click();
        const at = entry === "Move down" ? n + i : n - i;
        const item = page.getByTestId("page-menu.item").nth(at);
        await item.hover();
        await item.getByTestId("page-menu.item-submenu").click();
        await page.getByRole("menuitem", { name: entry, exact: true }).click();
      }
    };
    const pageIds = () => page.evaluate(() => ((window as any).editor.getPages() as any[]).map((p) => p.id as string));
    await move(0, "Move down", 7);
    await expect.poll(async () => (await pageIds()).at(-1)).toBe(ids[0]);
    await move(6, "Move up", 6);
    await expect.poll(async () => (await pageIds())[0]).toBe(ids[7]);
    expect(await pageNames(page)).toEqual(["Page 1", "Page 2", "Page 3", "Page 4", "Page 5", "Page 6", "Page 7", "Page 8"]);
    await page.keyboard.press("Escape");
    // one more page: the newest, so two leave
    await page.evaluate(() => void (window as any).editor.createPage({ name: "Page 9" }));
    await useTestFolder(page);
    await page.evaluate((id) => void (window as any).editor.setCurrentPage(id), ids[3]);
    expect((await saveNow(page)).failed).toEqual({});
    const left = await pageIds();
    expect(left).toHaveLength(7);
    expect(ids.filter((id) => !left.includes(id))).toEqual([ids[0], ids[1]]);
  });

  test("a kept page stays, and the number is a setting", async ({ page }) => {
    test.setTimeout(150_000);
    await openWhiteboard(page);
    await useTestFolder(page);
    const ids = await makePages(page, 7);
    // Keep "Page 1" (the menu, on that page).
    await page.evaluate((id) => void (window as any).editor.setCurrentPage(id), ids[0]);
    await page.getByTestId("main-menu.button").click();
    await page.getByTestId("main-menu.keep-page").click();
    expect(await page.evaluate(() => (window as any).editor.getCurrentPage().meta.keep)).toBe(true);
    await page.evaluate((id) => void (window as any).editor.setCurrentPage(id), ids.at(-1));
    await page.evaluate(() => void (window as any).editor.createPage({ name: "Page 8" }));
    await saveNow(page);
    let names = await pageNames(page);
    expect(names).toHaveLength(7);
    expect(names.slice(0, 2)).toEqual(["Page 1", "Page 3"]);

    // The setting: 5 on the Saved boards page (its ⚙, GT-46).
    await openNewest(page);
    await page.getByTestId("saved-boards-settings").click();
    const n = page.getByTestId("saved-boards-keep-number");
    await expect(n).toHaveValue("7");
    await n.fill("5");
    await page.getByTestId("saved-boards-keep-save").click();
    await openWhiteboard(page);
    await saveNow(page);
    names = await pageNames(page);
    expect(names).toHaveLength(5);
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
