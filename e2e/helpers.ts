import { expect, type BrowserContext, type Locator, type Page } from "./test";

/**
 * Shared by the e2e. Each test runs in a fresh, empty browser profile, so
 * the only boards and maps are the ones it makes here.
 */

/**
 * Waits until tldraw has saved the whiteboard to IndexedDB: every drawing
 * record in the page's store is stored as it is now (and nothing stored
 * that isn't), and this tab's saved session is on the current page. tldraw
 * saves 350 ms after a change, and a reload or a new tab before that loses
 * it: wait for this, not a fixed time, before either.
 */
export async function whiteboardSaved(page: Page, dbName = "TLDRAW_DOCUMENT_v2gauntlet-whiteboard") {
  await expect
    .poll(
      () =>
        page.evaluate(async (dbName) => {
          const editor = (window as any).editor;
          const stable = (v: unknown): string =>
            JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x));
          const want = editor.store.serialize("document") as Record<string, unknown>;
          const db = await new Promise<IDBDatabase>((resolve, reject) => {
            // GT-60: a game board's own document (`dbName`)
            const open = indexedDB.open(dbName);
            open.onsuccess = () => resolve(open.result);
            open.onerror = () => reject(open.error);
          });
          const read = <T,>(store: string, op: (s: IDBObjectStore) => IDBRequest<T>) =>
            new Promise<T>((resolve, reject) => {
              const req = op(db.transaction(store).objectStore(store));
              req.onsuccess = () => resolve(req.result);
              req.onerror = () => reject(req.error);
            });
          try {
            const keys = (await read("records", (s) => s.getAllKeys())).map(String);
            const values = await read("records", (s) => s.getAll());
            const stored = Object.fromEntries(keys.map((k, i) => [k, values[i]]));
            if (keys.length !== Object.keys(want).length) return `stored ${keys.length} records, store has ${Object.keys(want).length}`;
            const stale = Object.keys(want).find((id) => stable(stored[id]) !== stable(want[id]));
            if (stale) return `${stale} not saved yet`;
            const session = await read<{ snapshot?: { currentPageId?: string } } | undefined>("session_state", (s) => s.get((window as any).TLDRAW_TAB_ID_v2 ?? ""));
            if (session?.snapshot?.currentPageId !== editor.getCurrentPageId()) return "current page not saved yet";
            return "saved";
          } finally {
            db.close();
          }
        }, dbName),
      { message: "tldraw saved the whiteboard to IndexedDB", timeout: 10_000 },
    )
    .toBe("saved");
}

/** Boardkit's first-visit board: its id. */
export async function seedBoard(context: BrowserContext): Promise<string> {
  const bk = await context.newPage();
  await bk.goto("/boardkit/");
  const notNow = bk.getByRole("button", { name: "Not now" });
  if (await notNow.isVisible({ timeout: 3_000 }).catch(() => false)) await notNow.click();
  await expect(bk.getByRole("button", { name: "Switch board" })).toBeVisible();
  await expect.poll(() => bk.evaluate(() => localStorage.getItem("boardkit:registry"))).not.toBeNull();
  const id = await bk.evaluate(() => (JSON.parse(localStorage.getItem("boardkit:registry")!) as { activeBoardId: string }).activeBoardId);
  await bk.close();
  return id;
}

/** A new Linkkit tree map whose start box is `name`: its id. */
export async function seedMap(context: BrowserContext, name: string): Promise<string> {
  const lk = await context.newPage();
  await lk.goto("/linkkit/");
  await lk.getByRole("button", { name: /^Switch map/ }).click();
  await lk.getByRole("menuitem", { name: /^\+ New/ }).click();
  await lk.getByRole("menuitem", { name: /^Decision tree/ }).click();
  await expect(lk.getByRole("textbox", { name: "Box name" })).toBeFocused();
  await lk.keyboard.type(name);
  await lk.keyboard.press("Enter");
  await expect(lk.getByRole("textbox", { name: "Box name" })).toHaveCount(0);
  const idOf = () =>
    lk.evaluate((name) => {
      const registry = JSON.parse(localStorage.getItem("linkkit:registry") ?? '{"maps":[]}') as { maps: { id: string; name: string }[] };
      return registry.maps.find((m) => m.name === name)?.id ?? null;
    }, name);
  // Saves wait for a short quiet moment.
  await expect.poll(idOf).not.toBeNull();
  const id = (await idOf())!;
  await lk.close();
  return id;
}

export const box = async (l: Locator) => (await l.boundingBox())!;

/** /calendar's Slate opens with its notes hidden (calendarkit v1.62.0, never
    stored): shows them, so a test can type in a note box there. */
export async function showCalendarNotes(ck: Page) {
  const b = ck.getByTestId("notes-hide");
  await expect(b).toBeVisible();
  if ((await b.getAttribute("aria-pressed")) === "true") await b.click();
  await expect(b).toHaveAttribute("aria-pressed", "false");
}

/** GT-150: opens main menu → "Files" (the board as a file, imports, backups, export). */
export async function openFilesMenu(page: Page) {
  await page.getByTestId("main-menu.button").click();
  await page.getByTestId("main-menu-sub.files-button").click();
  await expect(page.getByTestId("main-menu.save-board-file")).toBeVisible();
}

/** The list of Boardkit's boards: main menu → "Add existing board…" (the
    toolbar's Board button makes a new one). */
export async function openBoardList(page: Page) {
  await page.getByTestId("main-menu.button").click();
  await page.getByRole("menuitem", { name: "Add existing board…" }).click();
  await expect(page.getByTestId("board-picker")).toBeVisible();
}

/** The list of Linkkit's maps: main menu → "Add existing map…". */
export async function openMapList(page: Page) {
  await page.getByTestId("main-menu.button").click();
  await page.getByRole("menuitem", { name: "Add existing map…" }).click();
  await expect(page.getByTestId("map-picker")).toBeVisible();
}

/** Presses `key` (Control+c or Control+x) and waits until the clipboard
    holds what it wrote. The clipboard is the system's, kept from test to
    test, and the apps write it asynchronously: a Ctrl+V sent before the
    write lands pasted what an earlier test had copied (a rectangle: no
    widget; another board's copy: a copy instead of the live board). A
    marker put there first shows when the write has landed. */
export async function copyKey(page: Page, key: "Control+c" | "Control+x") {
  const marker = `gauntlet-test-marker-${Math.random()}`;
  await page.evaluate((m) => navigator.clipboard.writeText(m), marker);
  await page.keyboard.press(key);
  const now = () =>
    page.evaluate(async (m) => {
      try {
        for (const item of await navigator.clipboard.read()) {
          if (!item.types.includes("text/plain")) return "written";
          if ((await (await item.getType("text/plain")).text()) !== m) return "written";
        }
        return "marker";
      } catch {
        // "Clipboard data has changed" mid-read: the write is landing; read again
        return "changing";
      }
    }, marker);
  await expect.poll(now, { message: `${key} wrote the clipboard` }).toBe("written");
}

/** GT-41: a Slate note's text. Since calendarkit CK-56 / footykit FK-114 the note is an editable box (line breaks are <br>), not a textarea. */
export async function expectNote(field: Locator, text: string) {
  await expect.poll(() => field.innerText().then((t) => t.replace(/\n$/, ""))).toBe(text);
}

/** A Slate note's text field (an editable box since calendarkit CK-56 / footykit FK-114). */
export const NOTE_FIELD = '[data-testid="note-text"][contenteditable="true"]';

/** GT-120: a stamp just added asks for its category: left in "Unsorted". */
export async function noCategory(page: Page) {
  await expect(page.getByTestId("stamp-category")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("stamp-category")).toHaveCount(0);
}
