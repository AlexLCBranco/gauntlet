import { expect, test, type Page } from "./test";

import { whiteboardSaved } from "./helpers";

/**
 * GT-60 speed rule (the owner's standing one): game boards are documents of their own, so the main whiteboard loads
 * nothing of them. With 50 game boards in the browser, the main whiteboard starts as fast as with none, and opens
 * none of their databases while it starts. Runs as the "perf" project (alone, after the other e2e).
 */

const BOARDS = 50;
const gameDb = (id: string) => `TLDRAW_DOCUMENT_v2gauntlet-game-${id}`;
const mid = (xs: number[]) => [...xs].sort((p, q) => p - q)[Math.floor(xs.length / 2)]!;

/** Every IndexedDB database the page opens, from its first script on. */
const watchOpens = () => {
  const opened: string[] = [];
  (window as any).__opened = opened;
  const open = IDBFactory.prototype.open;
  IDBFactory.prototype.open = function (name: string, version?: number) {
    opened.push(name);
    return version === undefined ? open.call(this, name) : open.call(this, name, version);
  };
};

/** The same main whiteboard in both browsers: 3 pages with a few things on each. */
async function mainBoard(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate(() => {
    const editor = (window as any).editor;
    for (let p = 0; p < 3; p++) {
      if (p) {
        editor.createPage({ name: `Page ${p + 1}` });
        editor.setCurrentPage(editor.getPages().at(-1).id);
      }
      for (let i = 0; i < 20; i++) editor.createShape({ type: "geo", x: 40 + (i % 5) * 120, y: 40 + Math.floor(i / 5) * 110, props: { w: 100, h: 90 } });
    }
    editor.setCurrentPage(editor.getPages()[0].id);
  });
  await whiteboardSaved(page);
}

/** 50 game boards: one drawn for real (3 pages, 60 things), copied 49 times, all in the list. */
async function gameBoards(page: Page) {
  const ids = Array.from({ length: BOARDS }, (_, i) => `perf${String(i).padStart(3, "0")}`);
  await page.evaluate((ids) => {
    const list = Object.fromEntries(ids.map((id) => [id, { away: "Knicks", home: "Rockets", day: "2026-12-14", made: 1, seeded: true }]));
    localStorage.setItem("gauntlet:game-boards", JSON.stringify(list));
  }, ids);
  await page.goto(`/?game=${ids[0]}`);
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("game-strip")).toBeVisible();
  await page.evaluate(() => {
    const editor = (window as any).editor;
    for (let p = 0; p < 3; p++) {
      if (p) {
        editor.createPage({ name: `Page ${p + 1}` });
        editor.setCurrentPage(editor.getPages().at(-1).id);
      }
      for (let i = 0; i < 20; i++) editor.createShape({ type: "geo", x: 40 + (i % 5) * 120, y: 40 + Math.floor(i / 5) * 110, props: { w: 100, h: 90 } });
    }
  });
  await whiteboardSaved(page, gameDb(ids[0]!));
  await page.evaluate(
    async ({ from, to }) => {
      const req = <T,>(r: IDBRequest<T>) => new Promise<T>((res, rej) => ((r.onsuccess = () => res(r.result)), (r.onerror = () => rej(r.error))));
      const src = await req(indexedDB.open(from));
      const stores = [...src.objectStoreNames].map((name) => {
        const s = src.transaction(name).objectStore(name);
        return { name, keyPath: s.keyPath, autoIncrement: s.autoIncrement };
      });
      const data: Record<string, { keys: IDBValidKey[]; values: unknown[] }> = {};
      for (const { name } of stores) {
        const s = src.transaction(name).objectStore(name);
        data[name] = { keys: await req(s.getAllKeys()), values: await req(s.getAll()) };
      }
      const version = src.version;
      src.close();
      for (const name of to) {
        const open = indexedDB.open(name, version);
        open.onupgradeneeded = () => {
          for (const s of stores) open.result.createObjectStore(s.name, { keyPath: s.keyPath ?? undefined, autoIncrement: s.autoIncrement });
        };
        const db = await req(open);
        for (const s of stores) {
          const tx = db.transaction(s.name, "readwrite");
          const os = tx.objectStore(s.name);
          data[s.name]!.values.forEach((v, i) => (s.keyPath ? os.put(v) : os.put(v, data[s.name]!.keys[i])));
          await new Promise((res) => (tx.oncomplete = res));
        }
        db.close();
      }
    },
    { from: gameDb(ids[0]!), to: ids.slice(1).map(gameDb) },
  );
  expect((await page.evaluate(() => indexedDB.databases())).filter((d) => d.name?.includes("gauntlet-game-")).length).toBe(BOARDS);
}

test("GT-60: with 50 game boards in the browser, the main whiteboard starts as fast as with none and opens none of them", async ({ browser, baseURL }) => {
  test.setTimeout(300_000);
  const make = async (boards: boolean) => {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 1600, height: 1000 } });
    await ctx.addInitScript(watchOpens);
    const page = await ctx.newPage();
    await mainBoard(page);
    if (boards) await gameBoards(page);
    await page.goto("/");
    await page.waitForFunction(() => "editor" in window);
    return { ctx, page };
  };
  const files = { with: await make(true), without: await make(false) };
  /** Reload: wall-clock ms to the whiteboard drawn (its sheet); and the game databases opened by then. */
  const open = async (page: Page) => {
    const t0 = Date.now();
    await page.reload();
    await page.waitForFunction(() => "editor" in window && document.querySelector('[data-testid="sheet"]'), null, { polling: 16 });
    const ready = Date.now() - t0;
    const games = await page.evaluate(() => ((window as any).__opened as string[]).filter((n) => n.includes("gauntlet-game-")));
    return { ready, games };
  };
  const times: Record<"with" | "without", number[]> = { with: [], without: [] };
  for (let r = 0; r < 5; r++)
    for (const v of ["with", "without"] as const) {
      const t = await open(files[v].page);
      times[v].push(t.ready);
      expect(t.games, "the main whiteboard's start opens no game board").toEqual([]);
    }
  const result = { with: mid(times.with), without: mid(times.without) };
  console.log(`50 game boards: main whiteboard start (median of 5 interleaved, ms from reload) ${JSON.stringify(result)}; runs ${JSON.stringify(times)}`);
  test.info().annotations.push({ type: "50 game boards", description: JSON.stringify(result) });
  expect(await files.with.page.evaluate(() => (window as any).editor.getPages().length)).toBe(3);
  expect(result.with).toBeLessThan(result.without * 1.25 + 100);
  await files.with.ctx.close();
  await files.without.ctx.close();
});
