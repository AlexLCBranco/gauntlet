import { expect, test, type Page } from "./test";

/**
 * GT-44: a small picture of every saved board (src/library/thumb.ts),
 * written beside its copy in the save folder's library, only when the page
 * looks different, never in the way of the save. Saved boards makes one for
 * a copy that has none, and a copy deleted takes its picture with it.
 * Nothing about pictures is asked of the site. As in library.e2e.ts, the
 * "picked folder" is a folder in the browser's private file system (OPFS):
 * the picker itself can't be clicked by a test (the real-disk config,
 * playwright.disk.config.ts, needs a visible window and the owner's PC).
 */

const DIR = "test-thumbs";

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

/** The library folder's files: name → { size, modified, width, height (pictures) }. */
const files = (page: Page) =>
  page.evaluate(async (dir) => {
    const root = await navigator.storage.getDirectory();
    const out: Record<string, { size: number; modified: number; width?: number; height?: number }> = {};
    try {
      const lib = await (await root.getDirectoryHandle(dir)).getDirectoryHandle("gauntlet-library");
      for await (const e of (lib as any).values()) {
        if (e.kind !== "file") continue;
        const f: File = await e.getFile();
        out[e.name] = { size: f.size, modified: f.lastModified };
        if (e.name.endsWith(".webp")) {
          const img = await createImageBitmap(f);
          Object.assign(out[e.name], { width: img.width, height: img.height });
          img.close();
        }
      }
    } catch {
      // none yet
    }
    return out;
  }, DIR);

const removeFile = (page: Page, name: string) =>
  page.evaluate(
    async ({ dir, name }) => {
      const root = await navigator.storage.getDirectory();
      await (await (await root.getDirectoryHandle(dir)).getDirectoryHandle("gauntlet-library")).removeEntry(name);
    },
    { dir: DIR, name },
  );

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window && "gauntletLibrary" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

const addText = (page: Page, t: string) =>
  page.evaluate((t) => {
    const e = (window as any).editor;
    e.createShape({ type: "text", x: 200, y: 200 + Math.random() * 300, props: { richText: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] } } });
    e.createShape({ type: "geo", x: 500, y: 300, props: { w: 200, h: 120, color: "red", fill: "solid" } });
    e.selectNone();
  }, t);

/** Saves until the page's copy is written, then waits for its picture. */
async function saveAll(page: Page, id: string) {
  await expect
    .poll(async () => {
      await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
      return page.evaluate((id) => (window as any).gauntletLibrary.note()?.pages?.[id]?.print ?? "", id);
    })
    .not.toBe("");
  await page.evaluate(() => (window as any).gauntletLibrary.picturesDone());
}

const currentPage = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageId() as string);
const fileOf = (id: string) => id.replace(/^page:/, "");

/** Requests to the network (not the page's own blob: or data: addresses). */
function watchRequests(page: Page) {
  const seen: string[] = [];
  const on = (r: { url(): string }) => {
    if (/^https?:/.test(r.url())) seen.push(r.url());
  };
  page.on("request", on);
  return { seen, stop: () => page.off("request", on) };
}

test.describe("GT-44 a small picture of every saved board", () => {
  test("saving a page writes its picture, asking nothing of the network; an unchanged page does not rewrite it", async ({ page }) => {
    test.setTimeout(90_000);
    await open(page);
    await useTestFolder(page);
    const id = await currentPage(page);
    await addText(page, "picture one");
    const net = watchRequests(page);
    await saveAll(page, id);
    net.stop();
    expect(net.seen).toEqual([]);
    const first = (await files(page))[`${fileOf(id)}.webp`];
    expect(first, "the picture beside the copy").toBeTruthy();
    expect(first.size).toBeGreaterThan(200);
    expect([first.width, first.height]).toEqual([320, 200]);

    // A new day by hand rewrites the copy (GT-43), but the page looks the same: the picture stays.
    const copyBefore = (await files(page))[`${fileOf(id)}.json`].modified;
    await page.evaluate(() => {
      const e = (window as any).editor;
      e.updatePage({ id: e.getCurrentPageId(), meta: { ...e.getCurrentPage().meta, day: "2026-11-02" } });
    });
    await expect
      .poll(async () => {
        await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
        return (await files(page))[`${fileOf(id)}.json`].modified;
      })
      .not.toBe(copyBefore);
    await page.evaluate(() => (window as any).gauntletLibrary.picturesDone());
    expect((await files(page))[`${fileOf(id)}.webp`].modified).toBe(first.modified);

    // A real change: a new picture.
    await page.waitForTimeout(20);
    await addText(page, "picture two");
    await expect
      .poll(async () => {
        await saveAll(page, id);
        return (await files(page))[`${fileOf(id)}.webp`].modified;
      })
      .not.toBe(first.modified);
  });

  test("Saved boards makes the picture a copy lacks, asks the site nothing for it, and a deleted copy takes its picture along", async ({ page }) => {
    test.setTimeout(90_000);
    await open(page);
    await useTestFolder(page);
    const one = await currentPage(page);
    await addText(page, "board one");
    const two = await page.evaluate(() => {
      const e = (window as any).editor;
      e.createPage({ name: "Second" });
      const id = e.getPages().at(-1).id;
      e.createShape({ type: "geo", parentId: id, x: 100, y: 100, props: { w: 300, h: 200, color: "blue", fill: "solid" } });
      return id as string;
    });
    await saveAll(page, one);
    await saveAll(page, two);
    expect(Object.keys(await files(page))).toEqual(expect.arrayContaining([`${fileOf(one)}.webp`, `${fileOf(two)}.webp`]));

    // As a copy saved before GT-44: no picture.
    await removeFile(page, `${fileOf(one)}.webp`);
    // A copy deleted from the folder: its picture must go too.
    await removeFile(page, `${fileOf(two)}.json`);

    const net = watchRequests(page);
    await page.goto("/library/");
    // The pictures are on the page where you pick a board (GT-75), and in the Pages panel of a board.
    const tile = page.locator(`[data-testid="pick-open"][data-file="${fileOf(one)}.json"]`);
    await expect(tile.getByTestId("saved-board-picture")).toHaveAttribute("data-state", "picture", { timeout: 15_000 });
    await tile.click();
    await page.getByTestId("day-picker-toggle").click();
    const item = page.locator(`[data-testid="pick-day"][data-file="${fileOf(one)}.json"]`);
    await expect(item.getByTestId("saved-board-picture")).toHaveAttribute("data-state", "picture", { timeout: 15_000 });
    await expect.poll(async () => (await files(page))[`${fileOf(one)}.webp`]?.width ?? 0).toBe(320);
    await expect.poll(async () => Object.keys(await files(page))).not.toContain(`${fileOf(two)}.webp`);
    // Shown again: read from the folder, not made again.
    const made = (await files(page))[`${fileOf(one)}.webp`].modified;
    await page.reload();
    await page.getByTestId("day-picker-toggle").click();
    await expect(item.getByTestId("saved-board-picture")).toHaveAttribute("data-state", "picture");
    expect((await files(page))[`${fileOf(one)}.webp`].modified).toBe(made);
    net.stop();
    // Only the page itself (its address and code): nothing for a picture.
    // (The picture maker's code is a file of the site's code, "assets/thumb-….js", loaded with the page.)
    expect(net.seen.filter((u) => !/\/assets\/[^/]+\.js$/.test(new URL(u).pathname) && /webp|picture|thumb|gauntlet-library/i.test(u))).toEqual([]);
    // GT-46: the board shown is a tldraw, which reads its words from tldraw's own server (not the site).
    expect(net.seen.filter((u) => !u.startsWith("https://cdn.tldraw.com/") && !new URL(u).pathname.startsWith("/library") && !/\.(js|css|woff2?|svg|png|ico)$/.test(new URL(u).pathname))).toEqual([]);
  });
});
