import { answer, cardsOf, openBoard, place, shapeOf, standIn, widget, type Answer } from "./betsStandIn";
import { bet, realBets } from "./betsReal";
import { copyKey, whiteboardSaved } from "./helpers";
import { expect, test, type Page } from "./test";

/**
 * GT-53: the Bets widget's cards in a row (as bettracker draws them) or one under the other, chosen in its bar
 * (Cards: Row · Column) and kept with the widget; and the day's plus / minus beside its title, from bettracker's
 * BT-99 (each card's `settled` and `net`): one number per kind of money, pending bets left out and counted.
 * bettracker is the stand-in (e2e/betsStandIn.ts), but for the last test (the real local one, throwaway bets).
 */

test.use({ viewport: { width: 1600, height: 1000 } });

const DAY = "2026-12-11";

/** A day of cards with BT-99's fields: `[money, settled, net]` each. */
function settledDay(date: string, rows: [string, boolean, number][]): Answer {
  const a = answer(date, rows.length);
  a.cards = a.cards.map((c, i) => ({ ...c, money: rows[i]![0], settled: rows[i]![1], net: rows[i]![2] }) as typeof c);
  return a;
}

const lefts = (page: Page, id = "shape:bets") => cardsOf(page, id).evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
const tops = (page: Page, id = "shape:bets") => cardsOf(page, id).evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
const select = (page: Page, id = "shape:bets") =>
  page.evaluate((id) => {
    const editor = (window as any).editor;
    editor.select(id);
    editor.getContainer().focus();
  }, id);

test("Cards: Row · Column in the bar: Column puts one card per line at the same size, one undo step; kept after a reload and by copy and paste", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await standIn(page, { [DAY]: answer(DAY, 3) });
  await openBoard(page);
  await page.evaluate(() => void (window as any).editor.setCamera({ x: 0, y: 0, z: 1 }));
  await place(page, DAY);
  const w = widget(page);
  await expect(cardsOf(page)).toHaveCount(3);
  // a new widget: a row, as bettracker draws them
  await expect(w).toHaveAttribute("data-layout", "row");
  expect((await shapeOf(page))!.props).toMatchObject({ layout: "row" });
  expect(new Set(await tops(page)).size).toBe(1);
  const width = await cardsOf(page).first().evaluate((el) => (el as HTMLElement).offsetWidth);

  await select(page);
  const bar = page.getByTestId("bets-layout");
  await expect(bar).toBeVisible();
  await expect(page.getByTestId("bets-layout-row")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("bets-layout-column").click();
  await expect(w).toHaveAttribute("data-layout", "column");
  await expect(page.getByTestId("bets-layout-column")).toHaveAttribute("aria-pressed", "true");
  // one card per line, one above the other, the same size
  await expect.poll(() => lefts(page).then((l) => new Set(l).size)).toBe(1);
  const t = await tops(page);
  expect(t[0]! < t[1]! && t[1]! < t[2]!, t.join(",")).toBe(true);
  expect(await cardsOf(page).evaluateAll((els) => els.map((el) => (el as HTMLElement).offsetWidth))).toEqual([width, width, width]);
  // the box follows: taller than wide now
  await expect.poll(async () => { const p = (await shapeOf(page))!.props; return p.h > p.w; }).toBe(true);

  // one undo step back to the row, and redo
  await page.keyboard.press("Control+z");
  await expect(w).toHaveAttribute("data-layout", "row");
  await page.keyboard.press("Control+Shift+z");
  await expect(w).toHaveAttribute("data-layout", "column");

  // copy and paste: the copy is a column too
  await select(page);
  await copyKey(page, "Control+c");
  await page.keyboard.press("Control+v");
  const copyId = await expect
    .poll(() => page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).filter((s) => s.type === "bets-day").length))
    .toBe(2)
    .then(() => page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).find((s) => s.type === "bets-day" && s.id !== "shape:bets").id as string));
  expect((await shapeOf(page, copyId))!.props.layout).toBe("column");
  await expect(widget(page, copyId)).toHaveAttribute("data-layout", "column");

  // still a column after a reload
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(w).toHaveAttribute("data-layout", "column");
  await expect(cardsOf(page)).toHaveCount(3);
  await expect.poll(() => lefts(page).then((l) => new Set(l).size)).toBe(1);
  await select(page);
  await expect(page.getByTestId("bets-layout-column")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("bets-layout-row").click();
  await expect(w).toHaveAttribute("data-layout", "row");
  await expect.poll(() => tops(page).then((t) => new Set(t).size)).toBe(1);
});

test("the title shows the day's plus / minus: one win and three losses add up right, pending bets left out and counted, each money on its own", async ({ page }) => {
  await standIn(page, {
    [DAY]: settledDay(DAY, [
      ["real", true, 90],
      ["real", true, -10],
      ["real", true, -20],
      ["real", true, -30.5],
      ["real", false, 0],
      ["real", false, 0],
    ]),
    "2026-12-12": settledDay("2026-12-12", [
      ["real", true, -50],
      ["bonus", true, 12],
      ["hypothetical", true, 0],
    ]),
    // a bettracker from before BT-99: its cards do not say how they came out
    "2026-12-13": answer("2026-12-13", 2),
  });
  await openBoard(page);
  await place(page, DAY);
  const w = widget(page);
  await expect(w).toHaveAttribute("data-state", "ready");
  // 90 − 10 − 20 − 30,50 = +29,50, in the cards' money format, green
  await expect(w.getByTestId("bets-total-real")).toHaveText("+R$ 29,50");
  await expect(w.getByTestId("bets-total-real")).toHaveAttribute("data-sign", "up");
  expect(await w.getByTestId("bets-total-real").evaluate((el) => getComputedStyle(el).color)).toBe("rgb(74, 222, 128)");
  await expect(w.getByTestId("bets-pending")).toHaveText("2 pending");
  await expect(w.getByTestId("bets-total-bonus")).toHaveCount(0);
  // beside the title, on its line
  const title = (await w.getByTestId("bets-title").boundingBox())!;
  const total = (await w.getByTestId("bets-total").boundingBox())!;
  expect(total.x).toBeGreaterThan(title.x + title.width);
  expect(Math.abs(total.y + total.height / 2 - (title.y + title.height / 2))).toBeLessThan(12);

  await place(page, "2026-12-12", "shape:mixed", { x: 200, y: 600 });
  const m = widget(page, "shape:mixed");
  await expect(m.getByTestId("bets-total").locator(".gb-net")).toHaveText(["−R$ 50,00", "+B$ 12,00", "H$ 0,00"]);
  await expect(m.getByTestId("bets-total-real")).toHaveAttribute("data-sign", "down");
  expect(await m.getByTestId("bets-total-real").evaluate((el) => getComputedStyle(el).color)).toBe("rgb(248, 113, 113)");
  await expect(m.getByTestId("bets-pending")).toHaveCount(0);

  // no won / lost amounts in the cards: no total rather than a wrong 0
  await place(page, "2026-12-13", "shape:old", { x: 900, y: 600 });
  await expect(widget(page, "shape:old")).toHaveAttribute("data-state", "ready");
  await expect(widget(page, "shape:old").getByTestId("bets-total")).toHaveCount(0);
});

test("with the real bettracker: a day with one win and three losses shows the right total, a pending bet left out", async ({ page }) => {
  test.skip(!process.env.BETS_PASSWORD, "needs the local bettracker's test password (npm run e2e)");
  const D = "2000-04-01";
  await openBoard(page);
  const real = await realBets(page);
  try {
    await real.make([
      bet(D, "E2E win", { stake: 10, odds: 2, result: "won" }),
      bet(D, "E2E loss 1", { stake: 10, odds: 2, result: "lost" }),
      bet(D, "E2E loss 2", { stake: 5, odds: 2, result: "lost" }),
      bet(D, "E2E loss 3", { stake: 2.5, odds: 2, result: "lost" }),
      bet(D, "E2E pending", { stake: 100, odds: 2, result: "pending" }),
    ]);
    await place(page, D);
    const w = widget(page);
    await expect(w).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
    await expect(w.getByTestId("bet-card")).toHaveCount(5);
    // +10 − 10 − 5 − 2,50 = −7,50
    await expect(w.getByTestId("bets-total-real")).toHaveText("−R$ 7,50");
    await expect(w.getByTestId("bets-pending")).toHaveText("1 pending");
  } finally {
    await real.cleanUp();
  }
});

/** The "picked folder": a folder in the browser's private file system (OPFS), as in savedboards.e2e.ts (the picker
    itself can't be clicked by a test). */
async function useTestFolder(page: Page, dir: string) {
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

test("saved boards keep the column; a saved board from before this opens with its cards in a row", async ({ page }) => {
  const DIR = "test-bets-layout";
  const D = "2001-02-03";
  // saved boards show the bets live (bettracker's answer of now)
  await standIn(page, { [D]: answer(D, 3) });
  await openBoard(page);
  await useTestFolder(page, DIR);
  // two copies written by hand: one saved now with a column, one saved before GT-53 (no layout, the old schema)
  await page.evaluate(
    async ({ dir, D, a }) => {
      const editor = (window as any).editor;
      const pageRecord = editor.getCurrentPage();
      const schema = editor.store.schema.serialize();
      const oldSchema = { ...schema, sequences: { ...schema.sequences, "com.tldraw.shape.bets-day": 0 } };
      const shape = (id: string, props: Record<string, unknown>, pageId: string) => ({ id, typeName: "shape", type: "bets-day", parentId: pageId, index: "a1", x: 100, y: 100, rotation: 0, isLocked: false, opacity: 1, meta: {}, props });
      const copy = (name: string, shapes: unknown[], schema: unknown) => ({
        format: "gauntlet-library",
        version: 1,
        savedAt: "2001-02-04T12:00:00.000Z",
        site: location.origin,
        pageId: `page:${name}`,
        page: name,
        day: D,
        print: "x",
        content: { pageRecord: { ...pageRecord, id: `page:${name}`, name }, shapes, bindings: [], assets: [], schema },
        pictures: {},
        images: [],
        boards: {},
        maps: {},
        slate: null,
        bets: { [D]: a },
      });
      const files = {
        "newbets.json": copy("newbets", [shape("shape:col", { date: D, w: 300, h: 600, scale: 1, layout: "column" }, "page:newbets")], schema),
        "oldbets.json": copy("oldbets", [shape("shape:old", { date: D, w: 900, h: 200, scale: 1 }, "page:oldbets")], oldSchema),
      };
      const root = await navigator.storage.getDirectory();
      const lib = await (await root.getDirectoryHandle(dir)).getDirectoryHandle("gauntlet-library", { create: true });
      for (const [name, body] of Object.entries(files)) {
        const w = await (await lib.getFileHandle(name, { create: true })).createWritable();
        await w.write(JSON.stringify(body));
        await w.close();
      }
    },
    { dir: DIR, D, a: answer(D, 3) },
  );
  for (const [file, id, layout] of [["newbets.json", "shape:col", "column"], ["oldbets.json", "shape:old", "row"]] as const) {
    await page.goto(`/library/?open=${file}`);
    await expect(page.getByTestId("saved-board-view")).toBeVisible();
    await expect.poll(() => page.evaluate((id) => (window as any).editor?.getShape(id)?.props.layout ?? null, id), file).toBe(layout);
    await expect(widget(page, id)).toHaveAttribute("data-layout", layout);
    await expect(cardsOf(page, id)).toHaveCount(3);
    const l = await lefts(page, id);
    expect(new Set(l).size, `${file}: ${l.join(",")}`).toBe(layout === "column" ? 1 : 3);
  }
});
