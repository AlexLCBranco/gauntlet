import { expect, test, type Page } from "./test";

/**
 * GT-45: "Fix days" in Saved boards. Old copies only know the day they were
 * saved; the screen guesses each one's day (its Slate or Bets day; a day
 * typed on it; between its neighbours) and the owner says yes or changes
 * it, which sets the day by hand (GT-43). As in library.e2e.ts, the
 * "picked folder" is a folder in the browser's private file system (OPFS):
 * the picker itself can't be clicked by a test. The copies are written
 * here as a gauntlet before GT-43 wrote them (no `dayFrom`, `day` null).
 */

const DIR = "test-fix-days";
const SAVED = "2026-12-11T15:00:00.000Z";

const rich = (t: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] });

/** An old copy of page `id` (page order `index`) with these shapes. */
const oldCopy = (id: string, name: string, index: string, shapes: unknown[]) => ({
  format: "gauntlet-library",
  version: 1,
  savedAt: SAVED,
  site: "http://localhost",
  pageId: `page:${id}`,
  page: name,
  day: null,
  print: `print-${id}`,
  content: { pageRecord: { id: `page:${id}`, typeName: "page", name, index, meta: {} }, shapes, bindings: [], assets: [], schema: { schemaVersion: 2, sequences: {} } },
  pictures: {},
  images: [],
  boards: {},
  maps: {},
  slate: null,
  bets: {},
});

async function writeCopies(page: Page, copies: Record<string, unknown>) {
  await page.evaluate(
    async ({ dir, copies }) => {
      const root = await navigator.storage.getDirectory();
      await root.removeEntry(dir, { recursive: true }).catch(() => {});
      const folder = await root.getDirectoryHandle(dir, { create: true });
      const lib = await folder.getDirectoryHandle("gauntlet-library", { create: true });
      for (const [name, copy] of Object.entries(copies)) {
        const w = await (await lib.getFileHandle(name, { create: true })).createWritable();
        await w.write(JSON.stringify(copy));
        await w.close();
      }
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
    },
    { dir: DIR, copies },
  );
}

const copyOf = (page: Page, name: string) =>
  page.evaluate(
    async ({ dir, name }) => {
      const root = await navigator.storage.getDirectory();
      const lib = await (await root.getDirectoryHandle(dir)).getDirectoryHandle("gauntlet-library");
      return JSON.parse(await (await (await lib.getFileHandle(name)).getFile()).text());
    },
    { dir: DIR, name },
  );

test.describe("GT-45 Fix days", () => {
  test("three boards saved on one day get three guesses, two not sure; a changed day and Yes to all stick, and the button goes away", async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto("/library/");
    await writeCopies(page, {
      "slate.json": oldCopy("slate", "Page 1", "a1", [{ id: "shape:s", type: "calendarkit-slate", parentId: "page:slate", x: 0, y: 0, rotation: 0, opacity: 1, index: "a1", props: { date: "2026-11-10", w: 480, h: 140, scale: 1 } }]),
      "empty.json": oldCopy("empty", "Page 2", "a2", []),
      "typed.json": oldCopy("typed", "Page 3", "a3", [{ id: "shape:t", type: "text", parentId: "page:typed", x: 0, y: 0, rotation: 0, opacity: 1, index: "a1", props: { richText: rich("14/11"), size: "m", color: "black", w: 8, scale: 1, autoSize: true } }]),
      "named.json": { ...oldCopy("named", "Board 20/11", "a4", []), day: "2026-11-20" },
    });
    await page.reload();
    // GT-46: "Fix days" is in the ⚙ of a saved board.
    await page.getByTestId("pick-open").last().click();
    await page.getByTestId("saved-boards-settings").click();
    await page.getByTestId("fix-days-open").click();
    const rows = page.getByTestId("fix-day");
    await expect(rows).toHaveCount(3);
    expect(await rows.evaluateAll((els) => els.map((e) => [e.getAttribute("data-file"), e.getAttribute("data-day"), e.getAttribute("data-sure")]))).toEqual([
      ["slate.json", "2026-11-10", "yes"],
      ["empty.json", "2026-11-12", "no"],
      ["typed.json", "2026-11-14", "no"],
    ]);
    await expect(page.getByTestId("fix-day-unsure")).toHaveCount(2);
    await expect(rows.nth(0)).toContainText("Tuesday 10 November 2026");

    // "Change day" on the empty one.
    await rows.nth(1).getByRole("button", { name: "Change day" }).click();
    await page.getByTestId("fix-day-input").fill("2026-11-11");
    await expect(rows).toHaveCount(2);
    expect(await copyOf(page, "empty.json")).toMatchObject({ day: "2026-11-11", dayFrom: "hand", content: { pageRecord: { meta: { day: "2026-11-11" } } } });

    await page.getByTestId("fix-days-all").click();
    await expect(page.getByText("Every board knows its day now.")).toBeVisible();
    expect(await copyOf(page, "slate.json")).toMatchObject({ day: "2026-11-10", dayFrom: "hand" });
    expect(await copyOf(page, "typed.json")).toMatchObject({ day: "2026-11-14", dayFrom: "hand" });
    expect((await copyOf(page, "named.json")).dayFrom).toBeUndefined();
    // Left for the whiteboard, for pages still on it.
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("gauntlet:library:days") ?? "{}"))).toEqual({ "page:slate": "2026-11-10", "page:empty": "2026-11-11", "page:typed": "2026-11-14" });

    await page.getByRole("button", { name: "Close" }).click();
    await page.getByTestId("saved-boards-settings").click();
    await expect(page.getByTestId("saved-boards-settings-panel")).toBeVisible();
    await expect(page.getByTestId("fix-days-open")).toHaveCount(0);
    await page.reload();
    await page.getByTestId("saved-boards-settings").click();
    await expect(page.getByTestId("saved-boards-settings-panel")).toBeVisible();
    await expect(page.getByTestId("fix-days-open")).toHaveCount(0);
  });

  test("the whiteboard takes in a day set in Saved boards for a page it still has", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => "editor" in window);
    const id = await page.evaluate(() => {
      const e = (window as any).editor;
      e.createPage({ name: "Page 9" });
      return e.getPages().at(-1).id as string;
    });
    await page.waitForTimeout(1_000);
    await page.evaluate((id) => localStorage.setItem("gauntlet:library:days", JSON.stringify({ [id]: "2026-11-09", "page:gone": "2026-11-01" })), id);
    await page.reload();
    await page.waitForFunction(() => "editor" in window);
    await expect.poll(() => page.evaluate((id) => (window as any).editor.getPage(id)?.meta.day, id)).toBe("2026-11-09");
    expect(await page.evaluate(() => localStorage.getItem("gauntlet:library:days"))).toBeNull();
  });
});
