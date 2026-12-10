import { expect, test, type Page } from "./test";

/**
 * GT-32 step 2: the "Saved boards" page (/library/). It lists every copy of
 * the library (step 1) newest first, with a search, and opens one look-only
 * and alive. As in library.e2e.ts, the "picked folder" is a folder in the
 * browser's private file system (OPFS): the picker itself can't be clicked
 * by a test.
 */

const FOLDER_DB = "gauntlet-backup-folder";
const DIR = "test-saved-boards";

async function useTestFolder(page: Page) {
  await page.evaluate(
    async ({ db: name, dir }) => {
      const root = await navigator.storage.getDirectory();
      // A fresh folder for every test (OPFS is per origin, as the test's browser is new each time).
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

/** Two pages saved to the library: "Board 3/12 NBA" (a text, a linked box, a picture) and "Board 8/12" (a text). Returns their page ids. */
async function twoSavedPages(page: Page) {
  await openWhiteboard(page);
  await useTestFolder(page);
  const ids = await page.evaluate(async () => {
    const editor = (window as any).editor;
    const text = (t: string, y: number) =>
      editor.createShape({ type: "text", x: 200, y, props: { richText: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] } } });
    const first = editor.getCurrentPageId();
    editor.renamePage(first, "Board 3/12 NBA");
    text("saved board one", 200);
    editor.createShape({ type: "geo", x: 200, y: 320, props: { w: 160, h: 90, url: "https://example.com/saved-link" } });
    const c = document.createElement("canvas");
    c.width = 200;
    c.height = 120;
    const g = c.getContext("2d")!;
    g.fillStyle = "#3a6";
    g.fillRect(0, 0, 200, 120);
    const blob = await new Promise<Blob>((done) => c.toBlob((b) => done(b!), "image/png"));
    await editor.putExternalContent({ type: "files", files: [new File([blob], "saved.png", { type: "image/png" })], point: { x: 600, y: 300 } });
    editor.createPage({ name: "Board 8/12" });
    const second = editor.getPages().at(-1).id;
    editor.setCurrentPage(second);
    text("saved board two", 200);
    editor.setCurrentPage(first);
    editor.selectNone();
    return { first, second };
  });
  await expect.poll(() => page.evaluate(() => ((window as any).editor.getAssets() as any[]).every((a) => a.props.src?.startsWith("asset:")))).toBe(true);
  const result = await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
  expect(result.failed).toEqual({});
  expect(result.written).toEqual(expect.arrayContaining([ids.first, ids.second]));
  return ids;
}

const fileOf = (pageId: string) => `${pageId.replace(/^page:/, "")}.json`;

/** The page's records in the whiteboard's own store, as text (to show that looking changes nothing). */
const whiteboardRecords = (page: Page) =>
  page.evaluate(() => {
    const editor = (window as any).editor;
    return JSON.stringify(
      editor.store
        .allRecords()
        .filter((r: any) => ["page", "shape", "binding", "asset"].includes(r.typeName))
        .sort((a: any, b: any) => (a.id < b.id ? -1 : 1)),
    );
  });

test.describe("GT-32 Saved boards page", () => {
  test("lists every saved board newest day first, finds one by name or day, and opens it", async ({ page }) => {
    test.setTimeout(90_000);
    const { first, second } = await twoSavedPages(page);
    await page.goto("/library/");
    const items = page.getByTestId("saved-board");
    await expect(items).toHaveCount(2);
    // Newest day first: 8/12 before 3/12.
    await expect(items.nth(0)).toHaveAttribute("data-file", fileOf(second));
    await expect(items.nth(1)).toHaveAttribute("data-file", fileOf(first));
    await expect(items.nth(1)).toContainText("Board 3/12 NBA");
    await expect(items.nth(1)).toContainText(/December \d{4}/);

    const search = page.getByTestId("saved-boards-search");
    await search.fill("nba");
    await expect(items).toHaveCount(1);
    await expect(items.first()).toHaveAttribute("data-file", fileOf(first));
    await search.fill("8/12");
    await expect(items).toHaveCount(1);
    await expect(items.first()).toHaveAttribute("data-file", fileOf(second));
    await search.fill("football");
    await expect(items).toHaveCount(0);
    await expect(page.getByText('No saved board has "football"')).toBeVisible();
    await search.fill("");

    await items.nth(1).click();
    await expect(page).toHaveURL(new RegExp(`/library/\\?open=${fileOf(first)}$`));
    await expect(page.getByTestId("saved-board-view")).toBeVisible();
    await expect(page.getByTestId("saved-board-name")).toHaveText("Board 3/12 NBA");
    await expect(page.getByTestId("canvas").getByText("saved board one")).toBeVisible();
    // Its picture comes from the save folder.
    await expect.poll(() => page.locator(".tl-image").first().getAttribute("src"), { timeout: 15_000 }).toMatch(/^blob:/);
    // No archive badge: it is not a frozen copy.
    await expect(page.getByTestId("frozen-badge")).toHaveCount(0);

    // Back to the list (the bar's button, then the browser's Back from the next one).
    await page.getByTestId("saved-board-back").click();
    await expect(items).toHaveCount(2);
    await items.nth(0).click();
    await expect(page.getByTestId("canvas").getByText("saved board two")).toBeVisible();
    await page.goBack();
    await expect(items).toHaveCount(2);
  });

  test("an opened board is look-only: nothing moves, nothing is deleted, and the whiteboard is never touched", async ({ page }) => {
    test.setTimeout(90_000);
    const { first } = await twoSavedPages(page);
    const before = await whiteboardRecords(page);
    await page.goto(`/library/?open=${fileOf(first)}`);
    await expect(page.getByTestId("canvas").getByText("saved board one")).toBeVisible();
    expect(await page.evaluate(() => (window as any).editor.getIsReadonly())).toBe(true);
    const shapes = () => page.evaluate(() => JSON.stringify((window as any).editor.getCurrentPageShapes().map((s: any) => [s.id, s.x, s.y, s.props.richText ?? null])));
    const was = await shapes();
    const count = await page.evaluate(() => (window as any).editor.getCurrentPageShapes().length);
    expect(count).toBe(3);

    // A drag on the text, select all + Delete, typing: nothing changes.
    const box = (await page.getByTestId("canvas").getByText("saved board one").boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 200, box.y + 150, { steps: 8 });
    await page.mouse.up();
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Delete");
    await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
    await page.keyboard.type("changed");
    await page.keyboard.press("Escape");
    expect(await shapes()).toBe(was);

    // The whiteboard's own records are as they were.
    await openWhiteboard(page);
    expect(await whiteboardRecords(page)).toBe(before);
  });

  test("an opened board is alive: an item's link opens", async ({ page, context }) => {
    test.setTimeout(90_000);
    const { first } = await twoSavedPages(page);
    await context.route("https://example.com/**", (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<title>linked</title>" }));
    await page.goto(`/library/?open=${fileOf(first)}`);
    const badge = page.locator(".gk-link-badge");
    await expect(badge).toHaveCount(1);
    const [opened] = await Promise.all([context.waitForEvent("page"), badge.click()]);
    await expect.poll(() => opened.url()).toBe("https://example.com/saved-link");
    await opened.close();
  });

  test("an opened board is alive: a live NBA Slate shows its night and its hover windows open", async ({ page, request }) => {
    test.setTimeout(120_000);
    // A night two weeks or more into the season (teams have streaks), as slatehover.e2e.ts picks it.
    const raw = (await (await request.get("/calendar/data/schedule.json")).json()) as { leagueSchedule: { gameDates: { games: { gameId: string; gameDateEst: string }[] }[] } };
    const by: Record<string, number> = {};
    for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (/^00[2456]/.test(g.gameId)) by[g.gameDateEst.slice(0, 10)] = (by[g.gameDateEst.slice(0, 10)] ?? 0) + 1;
    const date = Object.keys(by).sort().filter((d, k) => k >= 14 && by[d]! >= 5)[0]!;
    await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
    await openWhiteboard(page);
    await useTestFolder(page);
    await page.getByTestId("tools.slate").click();
    await page.keyboard.press("1");
    const slate = page.locator("[data-testid=slate-widget]");
    await expect(slate).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
    const pageId = await page.evaluate(() => (window as any).editor.getCurrentPageId());
    const result = await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
    expect(result.written).toContain(pageId);

    await page.goto(`/library/?open=${fileOf(pageId)}`);
    await expect(slate).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
    // Live: no mark to draw from the copy.
    expect(await page.evaluate(() => (window as any).editor.getCurrentPageShapes().find((s: any) => s.type === "calendarkit-slate").meta.frozen ?? null)).toBeNull();
    const target = slate.locator('[data-side="away"] [data-testid="slate-streak"][data-streak]').first();
    const b = (await target.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
    await expect(page.getByTestId("streak-popup")).toBeVisible();
  });

  test("a Slate whose day the live schedule no longer has draws from the copy, without a badge", async ({ page }) => {
    test.setTimeout(90_000);
    await openWhiteboard(page);
    await useTestFolder(page);
    // A copy written by hand: one NBA Slate on a day long gone (2001-01-02), the copy's schedule has that day.
    const file = await page.evaluate(async (dir) => {
      const editor = (window as any).editor;
      const pageRecord = editor.getCurrentPage();
      const slate = {
        id: "shape:oldslate",
        typeName: "shape",
        type: "calendarkit-slate",
        parentId: pageRecord.id,
        index: "a1",
        x: 100,
        y: 100,
        rotation: 0,
        isLocked: false,
        opacity: 1,
        meta: {},
        props: { ...editor.getShapeUtil("calendarkit-slate").getDefaultProps(), date: "2001-01-02" },
      };
      const copy = {
        format: "gauntlet-library",
        version: 1,
        savedAt: "2001-01-03T12:00:00.000Z",
        site: location.origin,
        pageId: "page:oldslate",
        page: "Board 2/1",
        day: "2001-01-02",
        print: "x",
        content: { pageRecord: { ...pageRecord, id: "page:oldslate", name: "Board 2/1" }, shapes: [{ ...slate, parentId: "page:oldslate" }], bindings: [], assets: [], schema: editor.store.schema.serialize() },
        pictures: {},
        images: [],
        boards: {},
        maps: {},
        slate: { schedule: { leagueSchedule: { gameDates: [{ games: [{ gameId: "0012000001", gameDateEst: "2001-01-02T00:00:00Z" }] }] } }, odds: {}, notes: {} },
        bets: {},
      };
      const root = await navigator.storage.getDirectory();
      const lib = await (await root.getDirectoryHandle(dir)).getDirectoryHandle("gauntlet-library", { create: true });
      const w = await (await lib.getFileHandle("oldslate.json", { create: true })).createWritable();
      await w.write(JSON.stringify(copy));
      await w.close();
      return "oldslate.json";
    }, DIR);
    await page.goto(`/library/?open=${file}`);
    await expect(page.getByTestId("saved-board-view")).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => (window as any).editor?.getShape("shape:oldslate")?.meta?.frozen ?? null))
      .toEqual({ kind: "slate", savedAt: "2001-01-03T12:00:00.000Z", bundle: "library:page:oldslate:2001-01-03T12:00:00.000Z" });
    await expect(page.getByTestId("frozen-badge")).toBeHidden();
  });

  test("with no save folder it says how to pick one", async ({ page }) => {
    await page.goto("/library/");
    await expect(page.getByTestId("saved-boards-no-folder")).toBeVisible();
  });
});
