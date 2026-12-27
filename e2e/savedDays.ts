import { expect, type Page } from "./test";

// Saved boards e2e helpers (GT-46 to GT-49): a save folder in the browser's private file system (OPFS: the folder
// picker can't be clicked by a test) and whiteboard pages with days set by hand (GT-43), saved to its library.

export const DIR = "test-flip";

export async function useTestFolder(page: Page, dir = DIR) {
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
  }, dir);
}

/** Whiteboard pages named by `days` (a day per page, in page order), each with a text "board <name> <text>", saved to the library. */
export async function savedDays(page: Page, days: readonly { name: string; day: string; text?: string }[], dir = DIR) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window && "gauntletLibrary" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await useTestFolder(page, dir);
  await page.evaluate((days) => {
    const editor = (window as any).editor;
    const text = (t: string, parentId: string) => editor.createShape({ type: "text", x: 200, y: 200, parentId, props: { richText: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] } } });
    const first = editor.getCurrentPage();
    days.forEach(({ name, day, text: words }, i) => {
      if (i === 0) {
        editor.updatePage({ id: first.id, name, meta: { ...first.meta, day } });
        text(`board ${name}${words ? ` ${words}` : ""}`, first.id);
        return;
      }
      // the pages go by day (GT-139), so the new one is not always the last
      const id = `page:saved-day-${i}`;
      editor.createPage({ id, name, meta: { day } });
      text(`board ${name}${words ? ` ${words}` : ""}`, id);
    });
    editor.selectNone();
  }, days);
  // A pass may already be going when this one is asked for: ask until every page is written.
  const written = new Set<string>();
  for (let i = 0; i < 5 && written.size < days.length; i++) {
    const result = await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
    expect(result.failed).toEqual({});
    for (const id of result.written) written.add(id);
  }
  expect(written.size).toBe(days.length);
}


/** Saved boards opens on the page where you pick a board (GT-75): opens the newest one there, with a click on its picture. */
export async function openNewest(page: Page) {
  await page.goto("/library/");
  await expect(page.getByTestId("pick-board")).toBeVisible();
  await page.getByTestId("pick-open").last().click();
  await expect(page.getByTestId("saved-board-view")).toBeVisible({ timeout: 30_000 });
}
