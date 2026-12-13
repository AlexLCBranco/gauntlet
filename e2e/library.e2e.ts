import { expect, test, type Page } from "./test";

/**
 * GT-32 step 1: every page saves itself to the library (src/library/): one
 * file per page in the save folder's "gauntlet-library", written again when
 * the page changes, read back and checked whole. As in save.e2e.ts, the
 * "picked folder" is a folder in the browser's private file system (OPFS):
 * the picker itself can't be clicked by a test.
 */

const FOLDER_DB = "gauntlet-backup-folder";
const DIR = "test-library";

async function useTestFolder(page: Page) {
  await page.evaluate(
    async ({ db: name, dir }) => {
      const root = await navigator.storage.getDirectory();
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

/** The library's files (name → text), and the folder's picture files (name → size). */
const library = (page: Page) =>
  page.evaluate(async (dir) => {
    const root = await navigator.storage.getDirectory();
    const folder = await root.getDirectoryHandle(dir, { create: true });
    const read = async (name: string, text: boolean) => {
      const out: Record<string, string | number> = {};
      try {
        const d = await folder.getDirectoryHandle(name);
        for await (const e of (d as any).values()) if (e.kind === "file") out[e.name] = text ? await (await e.getFile()).text() : (await e.getFile()).size;
      } catch {
        // none yet
      }
      return out;
    };
    return { copies: (await read("gauntlet-library", true)) as Record<string, string>, pictures: (await read("gauntlet-images", false)) as Record<string, number> };
  }, DIR);

const copyOf = async (page: Page, pageId: string) => {
  const text = (await library(page)).copies[`${pageId.replace(/^page:/, "")}.json`];
  return text ? JSON.parse(text) : null;
};

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window && "gauntletLibrary" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

const addText = (page: Page, t: string) =>
  page.evaluate((t) => {
    const e = (window as any).editor;
    e.createShape({ type: "text", x: 200, y: 200 + Math.random() * 300, props: { richText: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] } } });
    e.selectNone();
  }, t);

const saveLibrary = (page: Page) => page.evaluate(() => (window as any).gauntletLibrary.saveNow());
const currentPage = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageId() as string);
const note = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("gauntlet:library") ?? "null"));

test.describe("GT-32 library: pages save themselves", () => {
  test("a page is in the library after an edit, checked whole, and again after the next edit, on its own", async ({ page }) => {
    test.setTimeout(90_000);
    await open(page);
    await useTestFolder(page);
    const id = await currentPage(page);
    await addText(page, "library one");
    const first = await saveLibrary(page);
    expect(first.failed).toEqual({});
    expect(first.written).toContain(id);
    const copy = await copyOf(page, id);
    expect(copy.format).toBe("gauntlet-library");
    expect(JSON.stringify(copy.content.shapes)).toContain("library one");
    // Live, not frozen: the shapes are kept as they are.
    expect(JSON.stringify(copy.content.shapes)).not.toContain('"frozen"');
    expect((await note(page)).pages[id]).toMatchObject({ checked: true, savedAt: copy.savedAt });

    // Nothing changed: nothing written again.
    expect((await saveLibrary(page)).written).toEqual([]);

    // The next edit reaches the library by itself (20 s after the last change).
    await addText(page, "library two");
    await expect.poll(async () => JSON.stringify((await copyOf(page, id))?.content.shapes ?? ""), { timeout: 45_000, intervals: [2000] }).toContain("library two");
    expect((await note(page)).pages[id].checked).toBe(true);
  });

  test("every page gets its copy; pictures are files of the folder's picture folder, named in the copy", async ({ page }) => {
    test.setTimeout(90_000);
    await open(page);
    await useTestFolder(page);
    const one = await currentPage(page);
    await addText(page, "page one text");
    const two = await page.evaluate(() => {
      const e = (window as any).editor;
      e.createPage({ name: "Library 08/12" });
      const p = e.getPages().find((x: any) => x.name === "Library 08/12");
      e.setCurrentPage(p.id);
      return p.id as string;
    });
    await page.evaluate(async () => {
      const editor = (window as any).editor;
      const files: File[] = [];
      for (let i = 0; i < 2; i++) {
        const c = document.createElement("canvas");
        c.width = 320;
        c.height = 180;
        const g = c.getContext("2d")!;
        g.fillStyle = `hsl(${i * 120} 50% 35%)`;
        g.fillRect(0, 0, 320, 180);
        g.fillStyle = "#fff";
        g.fillText(`library ${i} ${Math.random()}`, 16, 96);
        const blob = await new Promise<Blob>((done) => c.toBlob((b) => done(b!), "image/png"));
        files.push(new File([blob], `lib-${i}.png`, { type: "image/png" }));
      }
      await editor.putExternalContent({ type: "files", files, point: { x: 500, y: 400 } });
      editor.selectNone();
    });
    await expect.poll(() => page.evaluate(() => ((window as any).editor.getAssets() as any[]).length === 2 && ((window as any).editor.getAssets() as any[]).every((a) => a.props.src?.startsWith("asset:")))).toBe(true);
    const result = await saveLibrary(page);
    expect(result.failed).toEqual({});
    expect(result.written).toEqual(expect.arrayContaining([one, two]));

    const copy = await copyOf(page, two);
    expect(copy.page).toBe("Library 08/12");
    // GT-43: a page made today is about today; the day in its name comes after the day it was made.
    expect(copy.dayFrom).toBe("made");
    expect(copy.day).toBe(await page.evaluate(() => (window as any).editor.getPage((window as any).editor.getCurrentPageId()).meta.made));
    expect(copy.images).toHaveLength(2);
    expect(Object.keys(copy.pictures)).toHaveLength(2);
    const { pictures } = await library(page);
    for (const name of copy.images) expect(pictures[name], name).toBeGreaterThan(0);
    // The picture records point at the stored picture, not at its bytes.
    for (const a of copy.content.assets) expect(a.props.src).toMatch(/^asset:/);
    expect(JSON.stringify((await copyOf(page, one)).content.shapes)).toContain("page one text");
    const n = await note(page);
    expect(n.pages[one].checked).toBe(true);
    expect(n.pages[two].checked).toBe(true);
  });

  test("with no save folder nothing is written; once one is picked, the waiting pages are written", async ({ page }) => {
    test.setTimeout(60_000);
    await open(page);
    const id = await currentPage(page);
    await addText(page, "waits for a folder");
    expect((await saveLibrary(page)).skipped).toBe("no-folder");
    await useTestFolder(page);
    await expect.poll(async () => JSON.stringify((await copyOf(page, id))?.content.shapes ?? ""), { timeout: 20_000 }).toContain("waits for a folder");
  });
});
