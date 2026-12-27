import fs from "node:fs";
import { readFile } from "node:fs/promises";

import { expect, test, type Page, sendBypass } from "./test";

import { box, whiteboardSaved } from "./helpers";

/**
 * GT-61: game boards (GT-60) are backed up, listed and can be deleted. A backup (the file "Save a backup" downloads,
 * and the copy written to the backup folder, its pictures as files beside it) holds every game board, and a restore
 * into an empty browser brings back every page and picture. "Game boards" (main menu, Saved boards) lists them newest
 * day first as "14 Dec · Knicks @ Rockets · 3 pages"; Delete asks first and takes the board, its card's mark and its
 * place in the next backup. A link to a game with no board makes nothing until the click. Each test runs in a fresh,
 * empty browser profile with throwaway boards.
 */

const FOLDER_DB = "gauntlet-backup-folder";
const DIR = "gt61-backups";
const gameDb = (id: string) => `TLDRAW_DOCUMENT_v2gauntlet-game-${id}`;

/** Two throwaway game boards in the list (their first card already "seeded": no Slate needed). */
const BOARDS = {
  "e2e-g1": { away: "Knicks", home: "Rockets", day: "2026-12-14", made: 1, seeded: true },
  "e2e-g2": { away: "Wolves", home: "Heat", day: "2026-12-13", made: 2, seeded: true },
};

const listBoards = (page: Page) => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("gauntlet:game-boards") ?? "{}")).sort());
const databases = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name!).sort());

/** Puts a picture (a plain canvas PNG) on the current page of the open board. */
const dropPicture = (page: Page, name: string, w = 200, h = 120) =>
  page.evaluate(
    async ({ name, w, h }) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const g = c.getContext("2d")!;
      g.fillStyle = "#24507a";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#fff";
      g.fillText(`${name} ${Math.random().toString(36).slice(2)}`, 10, 30);
      const blob = await new Promise<Blob>((done) => c.toBlob((b) => done(b!), "image/png"));
      await (window as any).editor.putExternalContent({ type: "files", files: [new File([blob], `${name}.png`, { type: "image/png" })], point: { x: 600, y: 300 } });
    },
    { name, w, h },
  );
const assetsStored = (page: Page) =>
  expect.poll(() => page.evaluate(() => ((window as any).editor.getAssets() as any[]).length > 0 && ((window as any).editor.getAssets() as any[]).every((a) => a.props.src?.startsWith("asset:"))), { timeout: 15_000 }).toBe(true);

async function openGame(page: Page, id: string) {
  await page.goto(`/?game=${id}`);
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("game-strip")).toBeVisible();
}

/** What a game board holds, read in the board itself: its pages, its shapes, its pictures' stored bytes. */
async function boardContents(page: Page, id: string) {
  await openGame(page, id);
  return page.evaluate(async (dbName) => {
    const editor = (window as any).editor;
    const pages = editor.getPages().map((p: any) => p.name);
    const shapes = editor.getPages().map((p: any) => [...editor.getPageShapeIds(p.id)].length);
    const assetIds = editor.getAssets().map((a: any) => a.id);
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const o = indexedDB.open(dbName);
      o.onsuccess = () => res(o.result);
      o.onerror = () => rej(o.error);
    });
    const sizes: number[] = [];
    for (const a of assetIds) {
      const blob = await new Promise<Blob | undefined>((res) => (db.transaction("assets").objectStore("assets").get(a).onsuccess = (e) => res((e.target as IDBRequest).result)));
      sizes.push(blob?.size ?? 0);
    }
    db.close();
    return { pages, shapes, pictures: sizes.length, pictureBytes: sizes.every((s) => s > 0) };
  }, gameDb(id));
}

/** Makes the two throwaway boards: g1 with 3 pages and a picture, g2 with 2 pages and a picture. */
async function makeTwoBoards(page: Page) {
  await page.goto("/backup/");
  await page.evaluate((b) => localStorage.setItem("gauntlet:game-boards", JSON.stringify(b)), BOARDS);
  for (const [id, pages] of [
    ["e2e-g1", 3],
    ["e2e-g2", 2],
  ] as const) {
    await openGame(page, id);
    await page.evaluate((pages) => {
      const editor = (window as any).editor;
      const first = editor.getCurrentPageId();
      editor.createShape({ type: "geo", x: 200, y: 200, props: { w: 120, h: 90 } });
      for (let i = 2; i <= pages; i++) {
        editor.createPage({ name: `Page ${i}` });
        editor.setCurrentPage(editor.getPages().at(-1).id);
        editor.createShape({ type: "geo", x: 300, y: 300, props: { w: 60, h: 60 } });
      }
      editor.setCurrentPage(first);
    }, pages);
    await dropPicture(page, id);
    await assetsStored(page);
    await whiteboardSaved(page, gameDb(id));
  }
  return {
    "e2e-g1": { pages: ["Page 1", "Page 2", "Page 3"], shapes: [2, 1, 1], pictures: 1, pictureBytes: true },
    "e2e-g2": { pages: ["Page 1", "Page 2"], shapes: [2, 1], pictures: 1, pictureBytes: true },
  };
}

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
    },
    { db: FOLDER_DB, dir: DIR },
  );
}

/** The backup folder's newest automatic copy, as text, and how many picture files are beside it. */
const folderCopy = (page: Page) =>
  page.evaluate(async (dir) => {
    const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir);
    const names: string[] = [];
    for await (const entry of (folder as any).values()) if (entry.kind === "file" && entry.name.startsWith("gauntlet-auto-")) names.push(entry.name);
    names.sort();
    let pictures = 0;
    try {
      for await (const _ of ((await folder.getDirectoryHandle("gauntlet-images")) as any).values()) pictures++;
    } catch {
      // none
    }
    return { text: await (await (await folder.getFileHandle(names.at(-1)!)).getFile()).text(), pictures };
  }, DIR);

async function saveBackup(page: Page): Promise<Record<string, any>> {
  await page.goto("/backup/");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a backup" }).click()]);
  await expect(page.getByRole("status")).toContainText("Saved");
  return JSON.parse(await readFile((await download.path())!, "utf-8"));
}

async function restoreFile(page: Page, text: string) {
  await page.goto("/backup/");
  await page.getByLabel("Backup file").setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(text) });
  const dialog = page.getByRole("dialog", { name: "Replace what's here with this backup?" });
  await expect(dialog).toBeVisible();
  await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Replace with this backup" }).click()]);
  await expect(page.getByRole("status")).toContainText("Restored", { timeout: 30_000 });
}

/** The main menu's "Game boards" list: its rows' text, top to bottom. */
async function openList(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await page.getByTestId("main-menu.button").click();
  await page.getByTestId("main-menu.game-boards").click();
  await expect(page.getByTestId("game-boards")).toBeVisible();
}
const rows = (page: Page) => page.getByTestId("game-board-open").allTextContents();

test("GT-61: the backup file and the folder backup hold every game board; a restore brings back every page and picture", async ({ page, browser, baseURL }) => {
  test.setTimeout(240_000);
  const want = await makeTwoBoards(page);

  // ---- the backup file ("Save a backup") ----
  const file = await saveBackup(page);
  expect((file.indexedDB as { name: string }[]).map((d) => d.name)).toEqual(expect.arrayContaining([gameDb("e2e-g1"), gameDb("e2e-g2")]));
  expect(Object.keys(JSON.parse(file.localStorage["gauntlet:game-boards"]))).toEqual(["e2e-g1", "e2e-g2"]);
  // the backup page names them
  await expect(page.getByTestId("here")).toContainText("2 game boards");

  // into an empty browser (a wiped one, a new computer)
  const empty = await browser.newContext();
  await sendBypass(empty, baseURL);
  const fresh = await empty.newPage();
  await restoreFile(fresh, JSON.stringify(file));
  expect(await boardContents(fresh, "e2e-g1")).toEqual(want["e2e-g1"]);
  expect(await boardContents(fresh, "e2e-g2")).toEqual(want["e2e-g2"]);
  await empty.close();

  // ---- the folder backup (its pictures as files beside it) ----
  await page.goto("/backup/");
  await useTestFolder(page);
  await page.reload();
  await page.getByRole("button", { name: "Back up in this browser now" }).click();
  await expect(page.getByRole("status")).toContainText(/Backed up in this browser|Nothing changed/);
  await expect.poll(async () => (await folderCopy(page)).pictures, { timeout: 20_000 }).toBeGreaterThanOrEqual(2);
  const copy = await folderCopy(page);
  expect((JSON.parse(copy.text).indexedDB as { name: string }[]).map((d) => d.name)).toEqual(expect.arrayContaining([gameDb("e2e-g1"), gameDb("e2e-g2")]));

  // wipe this browser's data (all but the picked folder), then restore the folder's copy
  await page.evaluate(async (keep) => {
    for (const d of await indexedDB.databases()) {
      if (d.name && d.name !== keep)
        await new Promise<void>((res, rej) => {
          const r = indexedDB.deleteDatabase(d.name!);
          r.onsuccess = () => res();
          r.onerror = () => rej(r.error);
          r.onblocked = () => rej(new Error(`${d.name} is held open`));
        });
    }
    localStorage.clear();
  }, FOLDER_DB);
  expect(await databases(page)).toEqual([FOLDER_DB]);
  await restoreFile(page, copy.text);
  expect(await listBoards(page)).toEqual(["e2e-g1", "e2e-g2"]);
  expect(await boardContents(page, "e2e-g1")).toEqual(want["e2e-g1"]);
  expect(await boardContents(page, "e2e-g2")).toEqual(want["e2e-g2"]);
});

test("GT-61: the list shows every game board, newest day first, with its pages; Delete asks, then takes the board out of the list and the next backup", async ({ page }) => {
  test.setTimeout(180_000);
  await makeTwoBoards(page);

  await openList(page);
  await expect.poll(() => rows(page)).toEqual(["14 Dec · Knicks @ Rockets · 3 pages", "13 Dec · Wolves @ Heat · 2 pages"]);
  // a click opens it
  await Promise.all([page.waitForURL("**/?game=e2e-g2"), page.getByTestId("game-board-open").nth(1).click()]);
  await expect(page.getByTestId("game-strip-title")).toHaveText("Wolves @ Heat");

  // Delete asks first, naming the game and its pages; "No" keeps it
  await openList(page);
  await expect.poll(() => rows(page)).toHaveLength(2);
  const g1 = page.locator('[data-testid="game-board-row"][data-game="e2e-g1"]');
  await g1.getByTestId("game-board-delete").click();
  await expect(g1.getByTestId("game-board-ask")).toContainText("Delete the board of Knicks @ Rockets · 14 Dec?");
  await expect(g1.getByTestId("game-board-ask")).toContainText("Its 3 pages will be gone for good.");
  await g1.getByTestId("game-board-delete-no").click();
  expect(await rows(page)).toHaveLength(2);
  expect(await databases(page)).toContain(gameDb("e2e-g1"));

  // "Yes": gone from the list, from this browser and from the next backup
  await g1.getByTestId("game-board-delete").click();
  await g1.getByTestId("game-board-delete-yes").click();
  await expect(page.getByTestId("game-boards-note")).toHaveText("The board of Knicks @ Rockets · 14 Dec is deleted.");
  await expect.poll(() => rows(page)).toEqual(["13 Dec · Wolves @ Heat · 2 pages"]);
  expect(await listBoards(page)).toEqual(["e2e-g2"]);
  expect(await databases(page)).not.toContain(gameDb("e2e-g1"));
  const next = await saveBackup(page);
  expect((next.indexedDB as { name: string }[]).map((d) => d.name)).not.toContain(gameDb("e2e-g1"));
  expect((next.indexedDB as { name: string }[]).map((d) => d.name)).toContain(gameDb("e2e-g2"));
  expect(Object.keys(JSON.parse(next.localStorage["gauntlet:game-boards"]))).toEqual(["e2e-g2"]);

  // its old link now makes nothing until the click
  await page.goto("/?game=e2e-g1");
  await expect(page.getByTestId("new-game-board")).toBeVisible();
  expect(await databases(page)).not.toContain(gameDb("e2e-g1"));

  // the last one gone: the list says how to make one
  await openList(page);
  await page.getByTestId("game-board-delete").click();
  await page.getByTestId("game-board-delete-yes").click();
  await expect(page.getByTestId("game-boards-empty")).toHaveText("No game boards yet. On a Slate, point at an NBA game and click “Board” to make one.");
});

test("GT-61: Saved boards lists the game boards (with no save folder too), and a day's game boards show under that day's board", async ({ page }) => {
  test.setTimeout(180_000);
  await makeTwoBoards(page);
  // no save folder: the page says so, and still lists the game boards
  await page.goto("/library/");
  await expect(page.getByTestId("saved-boards-no-folder")).toBeVisible();
  await expect.poll(() => rows(page)).toEqual(["14 Dec · Knicks @ Rockets · 3 pages", "13 Dec · Wolves @ Heat · 2 pages"]);

  // a saved board of 14 Dec: its game board shows under it, and in the Pages list under that day
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window && "gauntletLibrary" in window);
  await useTestFolder(page);
  await page.evaluate(() => window.dispatchEvent(new Event("gauntlet:backup-folder-changed")));
  await page.evaluate(() => {
    const editor = (window as any).editor;
    editor.renamePage(editor.getCurrentPageId(), "Board 14/12 NBA");
    editor.createShape({ type: "geo", x: 200, y: 200, props: { w: 100, h: 80 } });
  });
  const saved = await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
  expect(saved.failed).toEqual({});
  await page.goto("/library/");
  // GT-75: under its picture on the page where you pick a board, then inside the board's top line
  await expect(page.getByTestId("pick-board").getByTestId("day-game-board")).toHaveText(["Knicks @ Rockets"]);
  await page.getByTestId("pick-open").click();
  await expect(page.getByTestId("saved-board-view")).toBeVisible({ timeout: 30_000 });
  const line = page.locator('[data-testid="day-game-boards"]:not(.compact)');
  await expect(line).toHaveAttribute("data-day", "2026-12-14");
  await expect(line.getByTestId("day-game-board")).toHaveText(["Knicks @ Rockets"]);
  await page.getByTestId("day-picker-toggle").click();
  await expect(page.getByTestId("day-picker").getByTestId("day-game-board")).toHaveText(["Knicks @ Rockets"]);
  await page.getByTestId("day-picker-close").click();
  // "Game boards" in the bar: every game board, beside the board
  await page.getByTestId("game-boards-toggle").click();
  await expect(page.getByTestId("game-boards-side").getByTestId("game-board-open")).toHaveText(["14 Dec · Knicks @ Rockets · 3 pages", "13 Dec · Wolves @ Heat · 2 pages"]);
  await Promise.all([page.waitForURL("**/?game=e2e-g1"), line.getByTestId("day-game-board").click()]);
  await expect(page.getByTestId("game-strip-title")).toHaveText("Knicks @ Rockets");
});

// ---- a real night's Slate: the card's mark, and a link to a game with no board ----

const TEAM_BY_ID = new Map(
  [...fs.readFileSync("node_modules/calendarkit/src/data/teams.ts", "utf8").matchAll(/T\((\d+), '\w+', '[^']*', '([^']+)'/g)].map((m) => [1610612700 + Number(m[1]), m[2]!]),
);
type RawGame = { gameId: string; gameDateEst: string; gameDateTimeUTC: string; awayTeam: { teamId: number }; homeTeam: { teamId: number } };

async function night(page: Page) {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
  return raw.leagueSchedule.gameDates.map((d) => d.games.filter((g) => g.gameId.startsWith("002") && g.gameDateTimeUTC)).find((gs, i) => i > 20 && gs.length >= 3)!;
}

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1600, height: 1000 } });

test("GT-61: a link to a game with no board makes nothing until the click", async ({ page }) => {
  test.setTimeout(120_000);
  const g = (await night(page))[0]!;
  const teams = `${TEAM_BY_ID.get(g.awayTeam.teamId)} @ ${TEAM_BY_ID.get(g.homeTeam.teamId)}`;
  await page.goto(`/?game=${g.gameId}`);
  await expect(page.getByTestId("new-game-board-make")).toHaveText(`Make a board for ${teams}`);
  await page.waitForTimeout(1500);
  expect(await databases(page)).not.toContain(gameDb(g.gameId));
  expect(await listBoards(page)).toEqual([]);
  // Back goes to the whiteboard, still nothing made
  await page.getByTestId("new-game-board-back").click();
  await page.waitForFunction(() => "editor" in window);
  expect(await databases(page)).not.toContain(gameDb(g.gameId));
  // the click makes it and opens it
  await page.goto(`/?game=${g.gameId}`);
  await page.getByTestId("new-game-board-make").click();
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("game-strip-title")).toContainText(teams);
  expect(await listBoards(page)).toEqual([g.gameId]);
});

test("GT-61: a deleted game board's mark leaves its card", async ({ page }) => {
  test.setTimeout(180_000);
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  const games = await night(page);
  const date = games[0]!.gameDateEst.slice(0, 10);
  const id = games[0]!.gameId;
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await page.evaluate((date) => void (window as any).editor.createShape({ id: "shape:night", type: "calendarkit-slate", x: 100, y: 100, props: { date } }), date);
  const slate = page.locator('[id="shape:night"] [data-testid="slate-widget"]');
  await expect(slate).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await page.evaluate(() => void (window as any).editor.selectNone());
  // make its board with the card's Board button
  const b = await box(slate.locator(`.ck-slate-card[data-game-id="${id}"]`));
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
  await Promise.all([page.waitForURL(`**/?game=${id}`), page.locator(`[data-testid="game-board-button"][data-board-game="${id}"]`).click()]);
  await page.waitForFunction(() => "editor" in window);
  await whiteboardSaved(page, gameDb(id));
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(slate).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await page.mouse.move(5, 500);
  await expect(page.locator(`[data-testid="game-board-mark"][data-board-game="${id}"]`)).toBeVisible();
  // delete it from the list: the mark goes at once
  await page.getByTestId("main-menu.button").click();
  await page.getByTestId("main-menu.game-boards").click();
  await page.getByTestId("game-board-delete").click();
  await page.getByTestId("game-board-delete-yes").click();
  await expect(page.getByTestId("game-boards-note")).toContainText("is deleted.");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("game-board-mark")).toHaveCount(0);
  expect(await databases(page)).not.toContain(gameDb(id));
});

test("GT-61: opening a game board keeps the main whiteboard's smaller picture copies (and the other way round); a deleted board's copies go", async ({ page }) => {
  test.setTimeout(180_000);
  const cacheKeys = () =>
    page.evaluate(async () => {
      if (!(await indexedDB.databases()).some((d) => d.name === "gauntlet-picture-cache")) return [];
      const db = await new Promise<IDBDatabase>((res, rej) => {
        const o = indexedDB.open("gauntlet-picture-cache");
        o.onsuccess = () => res(o.result);
        o.onerror = () => rej(o.error);
      });
      const keys = await new Promise<IDBValidKey[]>((res) => (db.transaction("smaller").objectStore("smaller").getAllKeys().onsuccess = (e) => res((e.target as IDBRequest).result)));
      db.close();
      return keys.map(String).sort();
    });
  const shrink = () => page.evaluate(() => void (window as any).editor.updateShape({ ...(window as any).editor.getCurrentPageShapes().find((s: any) => s.type === "image"), props: { w: 900, h: 506 } }));
  // the main whiteboard: a screenshot-sized picture gets its half-size copy
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await dropPicture(page, "main", 1920, 1080);
  await assetsStored(page);
  await shrink();
  await expect.poll(cacheKeys, { timeout: 30_000 }).toHaveLength(1);
  const [mainKey] = await cacheKeys();
  // a game board with its own picture
  await page.evaluate((b) => localStorage.setItem("gauntlet:game-boards", JSON.stringify(b)), BOARDS);
  await openGame(page, "e2e-g1");
  await dropPicture(page, "game", 1920, 1080);
  await assetsStored(page);
  await shrink();
  await expect.poll(cacheKeys, { timeout: 30_000 }).toHaveLength(2);
  // its tidy-up (a few seconds after opening) leaves the main whiteboard's copy alone
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await page.waitForTimeout(6000);
  expect(await cacheKeys()).toContain(mainKey);
  // and back on the main whiteboard, its tidy-up leaves the game board's
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await page.waitForTimeout(6000);
  expect(await cacheKeys()).toHaveLength(2);
  // deleting the game board drops its copy only
  await page.getByTestId("main-menu.button").click();
  await page.getByTestId("main-menu.game-boards").click();
  await page.locator('[data-testid="game-board-row"][data-game="e2e-g1"]').getByTestId("game-board-delete").click();
  await page.getByTestId("game-board-delete-yes").click();
  await expect(page.getByTestId("game-boards-note")).toContainText("is deleted.");
  await expect.poll(cacheKeys).toEqual([mainKey]);
});

/**
 * GT-107: a page dragged to another place in the Pages list. Before, the whiteboard's own names stayed on the pages
 * ("Page 2" above "Page 1"), and nothing in the list said that a page can be dragged.
 */
test("GT-107: page 2 dragged above page 1 is page 1; kept by a reload, undone in one step, and a backup and restore keep it", async ({ page, browser, baseURL }) => {
  test.setTimeout(240_000);
  await page.goto("/backup/");
  await page.evaluate((b) => localStorage.setItem("gauntlet:game-boards", JSON.stringify(b)), { "e2e-g1": BOARDS["e2e-g1"] });
  await openGame(page, "e2e-g1");
  /** The list's pages, top to bottom: the name, and which drawing is on it (its width). */
  const order = (p: Page) => p.evaluate(() => ((window as any).editor.getPages() as any[]).map((x) => `${x.name}: ${[...(window as any).editor.getPageShapeIds(x.id)].map((id) => (window as any).editor.getShape(id).props.w)}`));
  const where = page.getByTestId("page-position");
  const draw = (w: number) => page.evaluate((w) => void (window as any).editor.createShape({ type: "geo", x: 300, y: 300, props: { w, h: 60 } }), w);
  await draw(101);
  await page.getByTestId("add-page").click();
  await page.getByTestId("add-page-list").getByRole("menuitem", { name: "Blank page" }).click();
  await draw(102);
  expect(await order(page)).toEqual(["Page 1: 101", "Page 2: 102"]);

  const item = (name: string) => page.getByTestId("page-menu.item").filter({ hasText: new RegExp(`^${name}$`) });
  await where.click();
  await expect(page.getByTestId("page-menu.list")).toBeVisible();
  const hint = await page.locator(".tlui-page-menu__wrapper").evaluate((el) => getComputedStyle(el, "::before").content);
  expect(hint).toContain("Drag a page to change its place");
  const [from, to] = [await box(item("Page 2")), await box(item("Page 1"))];
  await page.mouse.move(from.x + 40, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, to.y + 4, { steps: 12 });
  await page.mouse.up();
  const moved = ["Page 1: 102", "Page 2: 101"];
  await expect.poll(() => order(page)).toEqual(moved);
  // the page shown is still the one that was moved, now the first
  await expect(page.getByTestId("page-position")).toContainText("1 / 2");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("page-menu.list")).toBeHidden();

  // one undo puts it all back, one redo moves it again
  await page.keyboard.press("Control+z");
  await expect.poll(() => order(page)).toEqual(["Page 1: 101", "Page 2: 102"]);
  await page.keyboard.press("Control+y");
  await expect.poll(() => order(page)).toEqual(moved);

  await whiteboardSaved(page, gameDb("e2e-g1"));
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  expect(await order(page)).toEqual(moved);

  const file = await saveBackup(page);
  const empty = await browser.newContext();
  await sendBypass(empty, baseURL);
  const fresh = await empty.newPage();
  await restoreFile(fresh, JSON.stringify(file));
  await openGame(fresh, "e2e-g1");
  expect(await order(fresh)).toEqual(moved);
  await empty.close();

  // the page's own menu moves it too
  await openGame(page, "e2e-g1");
  await where.click();
  await item("Page 1").hover();
  await item("Page 1").getByTestId("page-menu.item-submenu").click();
  await page.getByRole("menuitem", { name: "Move down", exact: true }).click();
  await expect.poll(() => order(page)).toEqual(["Page 1: 101", "Page 2: 102"]);
});
