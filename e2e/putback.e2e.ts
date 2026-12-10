import { expect, test, type Page } from "./test";

import { seedBoard } from "./helpers";

/**
 * GT-32 step 4: "Put back in the whiteboard" on an opened saved board adds
 * it to the whiteboard again as its last page, alive (it can be changed
 * there), with its marks, and with what the browser no longer had: its
 * Boardkit board and its picture. A page still in the whiteboard is only
 * shown. The "picked folder" is a folder in the browser's private file
 * system (OPFS), as in savedboards.e2e.ts: the picker can't be clicked by a
 * test.
 */

const FOLDER_DB = "gauntlet-backup-folder";
const DIR = "test-put-back";
const DOC_DB = "TLDRAW_DOCUMENT_v2gauntlet-whiteboard";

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

const fileOf = (pageId: string) => `${pageId.replace(/^page:/, "")}.json`;
const pageNames = (page: Page) => page.evaluate(() => ((window as any).editor.getPages() as any[]).map((p) => p.name));

/** A second page, "Board 1/12", saved to the library: a text, a Boardkit board, a picture. */
async function savedPage(page: Page, boardId: string) {
  await openWhiteboard(page);
  await useTestFolder(page);
  const got = await page.evaluate(async (boardId) => {
    const editor = (window as any).editor;
    editor.createPage({ name: "Board 1/12" });
    const pageId = editor.getPages().at(-1).id;
    editor.setCurrentPage(pageId);
    editor.createShapes([
      { id: "shape:pb-text", type: "text", x: 100, y: 60, props: { richText: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "put me back" }] }] } } },
      { id: "shape:pb-board", type: "boardkit-board", x: 100, y: 160, props: { boardId } },
    ]);
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 100;
    const g = c.getContext("2d")!;
    g.fillStyle = "#c53";
    g.fillRect(0, 0, 160, 100);
    const blob = await new Promise<Blob>((done) => c.toBlob((b) => done(b!), "image/png"));
    await editor.putExternalContent({ type: "files", files: [new File([blob], "back.png", { type: "image/png" })], point: { x: 900, y: 200 } });
    editor.selectNone();
    return { pageId };
  }, boardId);
  await expect(page.locator('[id="shape:pb-board"] [data-boardkit-board]')).toBeVisible();
  await expect.poll(() => page.evaluate(() => ((window as any).editor.getAssets() as any[]).length > 0 && (window as any).editor.getAssets().every((a: any) => a.props.src?.startsWith("asset:")))).toBe(true);
  const result = await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
  expect(result.failed).toEqual({});
  expect(result.written).toContain(got.pageId);
  return got.pageId as string;
}

test.describe("GT-32 Put back in the whiteboard", () => {
  test("a page gone from the whiteboard comes back as its last page, alive, with its board, picture and marks", async ({ page, context }) => {
    test.setTimeout(150_000);
    const boardId = await seedBoard(context);
    const pageId = await savedPage(page, boardId);
    const boardBefore = await page.evaluate((id) => localStorage.getItem(`boardkit:board:${id}`), boardId);
    expect(boardBefore).not.toBeNull();

    // The page leaves the whiteboard; its picture leaves tldraw's store.
    await page.evaluate(
      async ({ pageId, db }) => {
        const editor = (window as any).editor;
        const assetIds = (editor.getAssets() as any[]).map((a) => a.id);
        editor.setCurrentPage(editor.getPages()[0].id);
        editor.deletePage(pageId);
        editor.deleteAssets(assetIds);
        await new Promise((r) => setTimeout(r, 500));
        const idb = await new Promise<IDBDatabase>((res) => (indexedDB.open(db).onsuccess = (e) => res((e.target as IDBOpenDBRequest).result)));
        const tx = idb.transaction("assets", "readwrite");
        for (const id of assetIds) tx.objectStore("assets").delete(id);
        await new Promise((r) => (tx.oncomplete = r));
        idb.close();
      },
      { pageId, db: DOC_DB },
    );
    expect(await pageNames(page)).not.toContain("Board 1/12");

    // Its Boardkit board is deleted too (as from Boardkit), while no whiteboard is open.
    await page.goto("/library/");
    await page.evaluate((id) => {
      localStorage.removeItem(`boardkit:board:${id}`);
      const reg = JSON.parse(localStorage.getItem("boardkit:registry")!);
      reg.boards = reg.boards.filter((b: { id: string }) => b.id !== id);
      localStorage.setItem("boardkit:registry", JSON.stringify(reg));
    }, boardId);

    // A mark on the saved board.
    await page.goto(`/library/?open=${fileOf(pageId)}`);
    await expect(page.getByTestId("canvas").getByText("put me back")).toBeVisible();
    await page.getByTestId("saved-board-add-changes").click();
    const canvas = (await page.getByTestId("canvas").boundingBox())!;
    await page.mouse.move(canvas.x + canvas.width * 0.7, canvas.y + canvas.height * 0.15);
    await page.mouse.down();
    await page.mouse.move(canvas.x + canvas.width * 0.8, canvas.y + canvas.height * 0.2, { steps: 8 });
    await page.mouse.up();
    await expect.poll(() => page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).filter((s) => s.type === "draw").length)).toBe(1);

    // Put back: the whiteboard shows it as its last page.
    await page.getByTestId("saved-board-put-back").click();
    await page.waitForURL((u) => u.pathname === "/" && !u.search.includes("putback"));
    await page.waitForFunction(() => (window as any).gauntletPutBackDone === true);
    await expect(page.getByTestId("day-link-note")).toContainText('"Board 1/12" is back in the whiteboard.');
    expect((await pageNames(page)).at(-1)).toBe("Board 1/12");
    expect(await page.evaluate(() => (window as any).editor.getCurrentPageId())).toBe(pageId);
    await expect(page.getByTestId("canvas").getByText("put me back")).toBeVisible();
    // (a board's cards are objects of their own, GT-6)
    expect(await page.evaluate(() => [...new Set(((window as any).editor.getCurrentPageShapes() as any[]).map((s) => s.type))].sort())).toEqual(["boardkit-board", "boardkit-card", "draw", "image", "text"]);
    // The board is Boardkit's again, same id, as saved; its picture is drawn.
    expect(await page.evaluate((id) => localStorage.getItem(`boardkit:board:${id}`), boardId)).toBe(boardBefore);
    await expect(page.locator('[id="shape:pb-board"] [data-boardkit-board]')).toBeVisible();
    await expect.poll(() => page.locator(".tl-image").first().getAttribute("src"), { timeout: 15_000 }).toMatch(/^blob:|^data:/);

    // Alive: it can be changed, and a reload keeps it.
    await page.evaluate(() => void (window as any).editor.updateShape({ id: "shape:pb-text", type: "text", x: 400 }));
    await page.waitForTimeout(800);
    await page.reload();
    await page.waitForFunction(() => "editor" in window);
    expect(await page.evaluate((pageId) => (window as any).editor.getPage(pageId)?.name, pageId)).toBe("Board 1/12");
    expect(await page.evaluate(() => (window as any).editor.getShape("shape:pb-text")?.x)).toBe(400);
    expect((await pageNames(page)).filter((n: string) => n === "Board 1/12")).toHaveLength(1);
  });

  test("a page still in the whiteboard is only shown, never added twice", async ({ page, context }) => {
    test.setTimeout(120_000);
    const boardId = await seedBoard(context);
    const pageId = await savedPage(page, boardId);
    const before = await pageNames(page);
    await page.evaluate(() => {
      const editor = (window as any).editor;
      editor.setCurrentPage(editor.getPages()[0].id);
    });
    await page.goto(`/library/?open=${fileOf(pageId)}`);
    await expect(page.getByTestId("canvas").getByText("put me back")).toBeVisible();
    await page.getByTestId("saved-board-put-back").click();
    await page.waitForFunction(() => (window as any).gauntletPutBackDone === true);
    await expect(page.getByTestId("day-link-note")).toContainText('"Board 1/12" is already in the whiteboard: here it is.');
    expect(await page.evaluate(() => (window as any).editor.getCurrentPageId())).toBe(pageId);
    expect(await pageNames(page)).toEqual(before);
  });
});
