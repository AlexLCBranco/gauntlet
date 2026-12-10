import { expect, test, type Page } from "./test";

/**
 * GT-32 step 3: "Add changes" on an opened saved board. Write and draw on
 * top (pen, red marker, arrow, text); the marks are saved beside the copy
 * and come back after a reload; nothing of the board itself moves, changes
 * or goes, and today's whiteboard is never touched. The "picked folder" is a
 * folder in the browser's private file system (OPFS), as in
 * savedboards.e2e.ts: the picker can't be clicked by a test.
 */

const FOLDER_DB = "gauntlet-backup-folder";
const DIR = "test-saved-marks";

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

/** One page saved to the library: a text and a box. Returns its page id. */
async function savedPage(page: Page): Promise<string> {
  await openWhiteboard(page);
  await useTestFolder(page);
  const id = await page.evaluate(() => {
    const editor = (window as any).editor;
    const pageId = editor.getCurrentPageId();
    editor.renamePage(pageId, "Board 9/12");
    editor.createShape({ id: "shape:board-text", type: "text", x: 100, y: 100, props: { richText: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "the board's own text" }] }] } } });
    editor.createShape({ id: "shape:board-box", type: "geo", x: 100, y: 300, props: { w: 300, h: 160 } });
    editor.selectNone();
    return pageId;
  });
  const result = await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
  expect(result.written).toContain(id);
  return id;
}

const fileOf = (pageId: string) => `${pageId.replace(/^page:/, "")}.json`;

/** The board's own things, as text (to show they never change; their lock is on while adding changes, see locks). */
const boardThings = (page: Page) =>
  page.evaluate(() =>
    JSON.stringify(
      (window as any).editor
        .getCurrentPageShapes()
        .filter((s: any) => s.id.startsWith("shape:board-"))
        .map((s: any) => [s.id, s.x, s.y, s.rotation, s.opacity, s.props]),
    ),
  );
const locks = (page: Page) => page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).filter((s) => s.id.startsWith("shape:board-")).map((s) => s.isLocked));
const marks = (page: Page) => page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).filter((s) => !s.id.startsWith("shape:board-")).map((s) => s.type).sort());

/** A drag on the canvas from (x, y) by (dx, dy). */
async function drag(page: Page, x: number, y: number, dx: number, dy: number) {
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 5 });
  await page.mouse.move(x + dx, y + dy, { steps: 5 });
  await page.mouse.up();
}

const readFolderFile = (page: Page, path: string[]) =>
  page.evaluate(
    async ({ dir, path }) => {
      let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir);
      for (const p of path.slice(0, -1)) d = await d.getDirectoryHandle(p);
      try {
        return await (await (await d.getFileHandle(path.at(-1)!)).getFile()).text();
      } catch {
        return null;
      }
    },
    { dir: DIR, path },
  );

test.describe("GT-32 Add changes on a saved board", () => {
  test("pen, red marker, arrow and text are saved with the board and come back after a reload", async ({ page }) => {
    test.setTimeout(120_000);
    const pageId = await savedPage(page);
    const whiteboardBefore = await page.evaluate(() => JSON.stringify((window as any).editor.getCurrentPageShapes().map((s: any) => s.id).sort()));
    const copyBefore = await readFolderFile(page, ["gauntlet-library", fileOf(pageId)]);

    await page.goto(`/library/?open=${fileOf(pageId)}`);
    await expect(page.getByTestId("canvas").getByText("the board's own text")).toBeVisible();
    await expect(page.getByTestId("saved-board-pens")).toHaveCount(0);
    const before = await boardThings(page);

    await page.getByTestId("saved-board-add-changes").click();
    await expect(page.getByTestId("saved-board-pens")).toBeVisible();
    expect(await page.evaluate(() => (window as any).editor.getIsReadonly())).toBe(false);
    const canvas = (await page.getByTestId("canvas").boundingBox())!;
    const at = (fx: number, fy: number) => [canvas.x + canvas.width * fx, canvas.y + canvas.height * fy] as const;

    // Pen, over the board's box (drawing on top of it).
    await page.getByTestId("saved-board-pen-pen").click();
    await drag(page, ...at(0.4, 0.6), 120, 30);
    // Red marker.
    await page.getByTestId("saved-board-pen-red").click();
    await drag(page, ...at(0.3, 0.75), 150, -20);
    // Arrow.
    await page.getByTestId("saved-board-pen-arrow").click();
    await drag(page, ...at(0.7, 0.3), -120, 60);
    // Text.
    await page.getByTestId("saved-board-pen-text").click();
    await page.mouse.click(...at(0.75, 0.8));
    // Type only once the new text box is being edited (under load the first letters could land before it is ready).
    await expect.poll(() => page.evaluate(() => (window as any).editor.getEditingShapeId())).not.toBeNull();
    await expect(page.locator(".tl-rich-text [contenteditable=true], [contenteditable=true].tl-rich-text").first()).toBeFocused();
    await page.keyboard.type("my note");
    await page.keyboard.press("Escape");

    await expect.poll(() => marks(page)).toEqual(["arrow", "draw", "draw", "text"]);
    const colors = await page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).filter((s) => s.type === "draw").map((s) => s.props.color).sort());
    expect(colors).toEqual(["black", "red"]);
    expect(await boardThings(page)).toBe(before);
    await page.evaluate(() => (window as any).gauntletMarksSaved());
    await expect(page.getByTestId("saved-board-marks-save")).toHaveText("Your marks are saved with this board.");

    // A reload: the marks are there, and it is look-only again.
    await page.reload();
    await expect(page.getByTestId("canvas").getByText("my note")).toBeVisible();
    expect(await marks(page)).toEqual(["arrow", "draw", "draw", "text"]);
    expect(await page.evaluate(() => (window as any).editor.getIsReadonly())).toBe(true);
    expect(await boardThings(page)).toBe(before);

    // Saved beside the copy: the copy's own file is as it was, and so is the whiteboard.
    expect(await readFolderFile(page, ["gauntlet-library", fileOf(pageId)])).toBe(copyBefore);
    const marksFile = JSON.parse((await readFolderFile(page, ["gauntlet-library", "marks", fileOf(pageId)]))!);
    expect(marksFile.pageId).toBe(pageId);
    expect(marksFile.shapes).toHaveLength(4);
    await openWhiteboard(page);
    expect(await page.evaluate(() => JSON.stringify((window as any).editor.getCurrentPageShapes().map((s: any) => s.id).sort()))).toBe(whiteboardBefore);
    await expect(page.getByTestId("canvas").getByText("my note")).toHaveCount(0);
  });

  test("while adding changes, the board's own things can't be picked, moved, typed in, erased or deleted", async ({ page }) => {
    test.setTimeout(120_000);
    const pageId = await savedPage(page);
    await page.goto(`/library/?open=${fileOf(pageId)}`);
    const text = page.getByTestId("canvas").getByText("the board's own text");
    await expect(text).toBeVisible();
    const before = await boardThings(page);
    await page.getByTestId("saved-board-add-changes").click();

    // One mark to have something of our own.
    const canvas = (await page.getByTestId("canvas").boundingBox())!;
    await page.getByTestId("saved-board-pen-pen").click();
    await drag(page, canvas.x + canvas.width * 0.8, canvas.y + canvas.height * 0.2, 80, 40);
    await expect.poll(() => marks(page)).toEqual(["draw"]);

    // Pick tool: a drag on the board's text, select all + Delete, lock key, double-click and type.
    await page.getByTestId("saved-board-pen-select").click();
    const b = (await text.boundingBox())!;
    await drag(page, b.x + b.width / 2, b.y + b.height / 2, 200, 120);
    await page.mouse.dblclick(b.x + b.width / 2, b.y + b.height / 2);
    await page.keyboard.type("changed");
    await page.keyboard.press("Escape");
    await page.mouse.click(canvas.x + canvas.width * 0.95, canvas.y + canvas.height * 0.5);
    await page.keyboard.press("Control+a");
    expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds().filter((id: string) => id.startsWith("shape:board-")))).toEqual([]);
    await page.keyboard.press("Delete");
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Shift+l");
    // Code too (any key or tool goes through the same guard).
    await page.evaluate(() => {
      const editor = (window as any).editor;
      editor.updateShape({ id: "shape:board-box", type: "geo", x: 999, isLocked: true });
      editor.deleteShapes(["shape:board-text"]);
    });
    // Eraser over the board's box.
    await page.getByTestId("saved-board-pen-eraser").click();
    await drag(page, canvas.x + canvas.width * 0.3, canvas.y + canvas.height * 0.6, 300, 0);
    expect(await boardThings(page)).toBe(before);
    // Our mark went with Select all + Delete.
    expect(await marks(page)).toEqual([]);

    // Undo brings the mark back; Done is look-only again.
    await page.getByTestId("saved-board-undo").click();
    await expect.poll(() => marks(page)).toContain("draw");
    expect(await locks(page)).toEqual([true, true]);
    await page.getByTestId("saved-board-add-changes").click();
    expect(await page.evaluate(() => (window as any).editor.getIsReadonly())).toBe(true);
    await expect(page.getByTestId("saved-board-pens")).toHaveCount(0);
    // Done: their lock is as saved again.
    expect(await locks(page)).toEqual([false, false]);
    expect(await boardThings(page)).toBe(before);
  });

  test("the whiteboard saving the page again keeps the marks", async ({ page }) => {
    test.setTimeout(120_000);
    const pageId = await savedPage(page);
    await page.goto(`/library/?open=${fileOf(pageId)}`);
    await expect(page.getByTestId("canvas").getByText("the board's own text")).toBeVisible();
    await page.getByTestId("saved-board-add-changes").click();
    const canvas = (await page.getByTestId("canvas").boundingBox())!;
    await drag(page, canvas.x + canvas.width * 0.8, canvas.y + canvas.height * 0.2, 80, 40);
    await expect.poll(() => marks(page)).toEqual(["draw"]);
    await page.evaluate(() => (window as any).gauntletMarksSaved());

    // The page changes on the whiteboard and its copy is written again.
    await openWhiteboard(page);
    const result = await page.evaluate(() => {
      const editor = (window as any).editor;
      editor.createShape({ id: "shape:board-later", type: "geo", x: 600, y: 100, props: { w: 100, h: 100 } });
      return (window as any).gauntletLibrary.saveNow();
    });
    expect(result.written).toContain(pageId);
    await page.goto(`/library/?open=${fileOf(pageId)}`);
    await expect.poll(() => page.evaluate(() => !!(window as any).editor?.getShape("shape:board-later"))).toBe(true);
    expect(await marks(page)).toEqual(["draw"]);
  });
});
