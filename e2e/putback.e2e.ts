import { expect, test, type Page } from "./test";

import { seedBoard } from "./helpers";

/**
 * GT-32 step 4 + GT-50: "Send to whiteboard" on an opened saved board adds
 * it to the whiteboard again as its last page, alive, with its marks, and
 * with what the browser no longer had: its Boardkit board and its picture.
 * The Saved boards tab stays on Saved boards: an open whiteboard tab takes
 * the page in by itself; with none open, the page waits for the next one.
 * Undo takes it out again, and the copy is never touched. The "picked
 * folder" is a folder in the browser's private file system (OPFS), as in
 * savedboards.e2e.ts: the picker can't be clicked by a test.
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

/** The copy's bytes as they are in the test folder. */
const copyText = (page: Page, file: string) =>
  page.evaluate(
    async ({ dir, file }) => {
      const root = await navigator.storage.getDirectory();
      const lib = await (await root.getDirectoryHandle(dir)).getDirectoryHandle("gauntlet-library");
      return (await (await lib.getFileHandle(file)).getFile()).text();
    },
    { dir: DIR, file },
  );

/** Takes the page (and its pictures) out of the whiteboard, as if it had left long ago. */
const pageLeaves = (page: Page, pageId: string) =>
  page.evaluate(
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

test.describe("GT-50 Send to whiteboard", () => {
  test("with a whiteboard tab open, the page arrives there, Saved boards stays put, Undo takes it out, the copy is untouched", async ({ page, context }) => {
    test.setTimeout(180_000);
    const boardId = await seedBoard(context);
    const pageId = await savedPage(page, boardId);
    const file = fileOf(pageId);
    const boardBefore = await page.evaluate((id) => localStorage.getItem(`boardkit:board:${id}`), boardId);
    expect(boardBefore).not.toBeNull();
    await pageLeaves(page, pageId);
    expect(await pageNames(page)).not.toContain("Board 1/12");
    // Its Boardkit board is deleted too (as from Boardkit), while no whiteboard is open; then the whiteboard opens again.
    await page.goto("/library/");
    await page.evaluate((id) => {
      localStorage.removeItem(`boardkit:board:${id}`);
      const reg = JSON.parse(localStorage.getItem("boardkit:registry")!);
      reg.boards = reg.boards.filter((b: { id: string }) => b.id !== id);
      localStorage.setItem("boardkit:registry", JSON.stringify(reg));
    }, boardId);
    await openWhiteboard(page);

    // Saved boards in a second tab; a mark on the saved board.
    const lib = await context.newPage();
    await lib.goto(`/library/?open=${file}`);
    await expect(lib.getByTestId("canvas").getByText("put me back")).toBeVisible();
    await lib.getByTestId("saved-board-add-changes").click();
    const canvas = (await lib.getByTestId("canvas").boundingBox())!;
    await lib.mouse.move(canvas.x + canvas.width * 0.7, canvas.y + canvas.height * 0.15);
    await lib.mouse.down();
    await lib.mouse.move(canvas.x + canvas.width * 0.8, canvas.y + canvas.height * 0.2, { steps: 8 });
    await lib.mouse.up();
    await expect.poll(() => lib.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).filter((s) => s.type === "draw").length)).toBe(1);
    await lib.getByTestId("saved-board-add-changes").click();
    await lib.evaluate(() => (window as any).gauntletMarksSaved());
    const copyBefore = await copyText(lib, file);
    const libAddress = lib.url();

    // Send: the whiteboard tab has it as its last page; Saved boards keeps its address and board.
    await lib.getByTestId("saved-board-send").click();
    await expect(lib.getByTestId("saved-board-sent")).toContainText("It's in the whiteboard now.");
    await expect.poll(() => pageNames(page), { timeout: 20_000 }).toContain("Board 1/12");
    expect((await pageNames(page)).at(-1)).toBe("Board 1/12");
    expect(lib.url()).toBe(libAddress);
    expect(await lib.getByTestId("saved-board-view").getAttribute("data-file")).toBe(file);
    await expect(lib.getByTestId("saved-board-go-whiteboard")).toBeVisible();
    await expect(lib.getByTestId("saved-board-send")).toHaveCount(0);
    // Alive, with its mark as a drawing, its board back in Boardkit (same id, as saved) and its picture.
    await page.evaluate((id) => void (window as any).editor.setCurrentPage(id), pageId);
    await expect(page.getByTestId("canvas").getByText("put me back")).toBeVisible();
    expect(await page.evaluate(() => [...new Set(((window as any).editor.getCurrentPageShapes() as any[]).map((s) => s.type))].sort())).toEqual(["boardkit-board", "boardkit-card", "draw", "image", "text"]);
    expect(await page.evaluate((id) => localStorage.getItem(`boardkit:board:${id}`), boardId)).toBe(boardBefore);
    await expect(page.locator('[id="shape:pb-board"] [data-boardkit-board]')).toBeVisible();
    await expect.poll(() => page.locator(".tl-image").first().getAttribute("src"), { timeout: 15_000 }).toMatch(/^blob:|^data:/);
    // The library does not write it again: its copy is still the one it came from.
    const pass = await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
    expect(pass.written).not.toContain(pageId);
    expect(await copyText(lib, file)).toBe(copyBefore);

    // Sending twice never adds it twice (a second request, as from a second click).
    await lib.evaluate(
      ({ file, pageId }) => {
        const all = JSON.parse(localStorage.getItem("gauntlet:library:sends") ?? "[]");
        localStorage.setItem("gauntlet:library:sends", JSON.stringify([...all, { file, pageId, want: "in", at: Date.now() }]));
      },
      { file, pageId },
    );
    await page.evaluate(() => (window as any).gauntletSends.takeNow());
    expect((await pageNames(page)).filter((n: string) => n === "Board 1/12")).toHaveLength(1);

    // Undo: out of the whiteboard again; the copy byte for byte the same.
    await lib.getByTestId("saved-board-send-undo").click();
    await expect.poll(() => pageNames(page), { timeout: 20_000 }).not.toContain("Board 1/12");
    await expect(lib.getByTestId("saved-board-send-undone")).toBeVisible();
    await expect(lib.getByTestId("saved-board-send")).toBeVisible();
    expect(await copyText(lib, file)).toBe(copyBefore);
    expect(lib.url()).toBe(libAddress);
    await lib.close();
  });

  test("with no whiteboard tab open, the page is there the next time the whiteboard opens", async ({ page, context }) => {
    test.setTimeout(150_000);
    const boardId = await seedBoard(context);
    const pageId = await savedPage(page, boardId);
    await pageLeaves(page, pageId);
    await page.goto(`/library/?open=${fileOf(pageId)}`);
    await expect(page.getByTestId("canvas").getByText("put me back")).toBeVisible();
    await page.getByTestId("saved-board-send").click();
    await expect(page.getByTestId("saved-board-sent")).toContainText("It's in the whiteboard now.");
    expect(new URL(page.url()).pathname).toBe("/library/");
    // The whiteboard opens later: the page is its last one, once.
    await openWhiteboard(page);
    await expect.poll(() => pageNames(page), { timeout: 20_000 }).toContain("Board 1/12");
    expect((await pageNames(page)).at(-1)).toBe("Board 1/12");
    await expect.poll(() => page.evaluate(() => localStorage.getItem("gauntlet:library:sends"))).toBeNull();
    await page.reload();
    await page.waitForFunction(() => "editor" in window && "gauntletSends" in window);
    expect((await pageNames(page)).filter((n: string) => n === "Board 1/12")).toHaveLength(1);

    // Back in Saved boards, it says it is in the whiteboard, with no button.
    await page.goto(`/library/?open=${fileOf(pageId)}`);
    await expect(page.getByTestId("saved-board-in-whiteboard")).toHaveText("In the whiteboard");
    await expect(page.getByTestId("saved-board-send")).toHaveCount(0);
  });
});
