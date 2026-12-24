import { answer, cardsOf, openBoard, place, shapeOf, standIn, widget, type Answer } from "./betsStandIn";
import { bet, realBets } from "./betsReal";
import { copyKey, whiteboardSaved } from "./helpers";
import { expect, test, type Page } from "./test";

/**
 * GT-77: the Bets widget shows a day as bettracker's rows (each LIVE or PRE) or its cards, chosen in its bar (Show as:
 * Rows · Cards) and kept with the widget; GT-53: the day's plus / minus beside its title, from bettracker's BT-99 (each
 * card's `settled` and `net`): one number per kind of money, pending bets left out and counted. bettracker is the
 * stand-in (e2e/betsStandIn.ts), but for the tests that say the real one (local, throwaway bets).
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

test("Show as: Rows · Cards in the bar: rows of one height, each LIVE or PRE; Cards puts bettracker's cards side by side, one undo step; kept after a reload and by copy and paste", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const day = answer(DAY, 3);
  Object.assign(day.cards[1]!, { situation: "live" });
  await standIn(page, { [DAY]: day });
  await openBoard(page);
  await page.evaluate(() => void (window as any).editor.setCamera({ x: 0, y: 0, z: 1 }));
  await place(page, DAY);
  const w = widget(page);
  await expect(cardsOf(page)).toHaveCount(3);
  // a new widget: rows, one under the other, the same height and width
  await expect(w).toHaveAttribute("data-layout", "rows");
  expect((await shapeOf(page))!.props).toMatchObject({ layout: "rows" });
  await expect(w.getByTestId("bet-row")).toHaveCount(3);
  await expect(w.getByTestId("bet-card")).toHaveCount(0);
  expect(await w.locator(".fx-when").allTextContents()).toEqual(["PRE", "LIVE", "PRE"]);
  const t = await tops(page);
  expect(t[0]! < t[1]! && t[1]! < t[2]!, t.join(",")).toBe(true);
  expect(new Set(await lefts(page)).size).toBe(1);

  await select(page);
  await expect(page.getByTestId("bets-layout")).toBeVisible();
  // Rows first
  expect(await page.getByTestId("bets-layout").locator("button").allTextContents()).toEqual(["Rows", "Cards"]);
  await expect(page.getByTestId("bets-layout-rows")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("bets-layout-cards").click();
  await expect(w).toHaveAttribute("data-layout", "cards");
  await expect(page.getByTestId("bets-layout-cards")).toHaveAttribute("aria-pressed", "true");
  await expect(w.getByTestId("bet-card")).toHaveCount(3);
  await expect(w.getByTestId("bet-row")).toHaveCount(0);
  await expect.poll(() => tops(page).then((l) => new Set(l).size)).toBe(1);

  // one undo step back to the rows, and redo
  await page.keyboard.press("Control+z");
  await expect(w).toHaveAttribute("data-layout", "rows");
  await page.keyboard.press("Control+Shift+z");
  await expect(w).toHaveAttribute("data-layout", "cards");

  // copy and paste: the copy shows cards too
  await select(page);
  await copyKey(page, "Control+c");
  await page.keyboard.press("Control+v");
  const copyId = await expect
    .poll(() => page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).filter((s) => s.type === "bets-day").length))
    .toBe(2)
    .then(() => page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).find((s) => s.type === "bets-day" && s.id !== "shape:bets").id as string));
  expect((await shapeOf(page, copyId))!.props.layout).toBe("cards");
  await expect(widget(page, copyId)).toHaveAttribute("data-layout", "cards");

  // still cards after a reload
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(w).toHaveAttribute("data-layout", "cards");
  await expect(w.getByTestId("bet-card")).toHaveCount(3);
  await select(page);
  await expect(page.getByTestId("bets-layout-cards")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("bets-layout-rows").click();
  await expect(w).toHaveAttribute("data-layout", "rows");
  await expect(w.getByTestId("bet-row")).toHaveCount(3);
});

test("with the real bettracker: a new widget shows a day as rows of one height, each saying LIVE or PRE; nothing wraps, and it is as tall as its rows, with no scroll bar", async ({ page }, info) => {
  test.skip(!process.env.BETS_PASSWORD, "needs the local bettracker's test password (npm run e2e)");
  const D = "2000-04-02";
  await openBoard(page);
  const real = await realBets(page);
  const on = (game: string) => ({ legs: [{ sport: "basketball", league: "NBA", game, selection: "", market: "", odds: null, result: "pending", actual: "" }] });
  try {
    const rolloverId = `e2e-roll-${Date.now()}`;
    await real.make([
      bet(D, "Nuggets ML", { situation: "live", ...on("Nuggets @ Bulls") }),
      bet(D, "Tatum 25+ pts", { situation: "pregame", result: "won", ...on("Celtics @ Warriors") }),
      ...Array.from({ length: 14 }, (_, i) => bet(D, `Curry ${i + 20}+ pts`, { situation: i % 2 ? "live" : "pregame", result: i % 3 ? "lost" : "won", ...on("Celtics @ Warriors") })),
      bet(D, "Blazers ML", { rolloverId, situation: "pregame", result: "won", banked: true, ...on("Blazers @ Kings") }),
      bet(D, "Coward 4 4q pts", { rolloverId, situation: "live", stake: 20, ...on("Suns @ Grizzlies") }),
    ]);
    await place(page, D);
    const w = widget(page);
    await expect(w).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
    const rows = w.getByTestId("bet-row");
    await expect(rows).toHaveCount(19); // 16 bets, the rollover and its two pieces
    const seen = await rows.evaluateAll((els) => els.map((el) => ({ h: (el as HTMLElement).offsetHeight, text: el.textContent ?? "", tag: /LIVE|PRE/.test(el.querySelector('[data-col="when"]')!.textContent ?? "") })));
    expect(seen.filter((r) => !r.tag), "rows with neither LIVE nor PRE").toEqual([]);
    // one height, but for the rollover with a PRE and a LIVE piece: it has both tags, one over the other
    const both = seen.filter((r) => r.text.startsWith("PRELIVE"));
    expect(both).toHaveLength(1);
    expect(both[0]!.h).toBeLessThan(40);
    expect([...new Set(seen.filter((r) => r !== both[0]).map((r) => r.h))], JSON.stringify(seen)).toHaveLength(1);
    // no part of the widget scrolls or is cut, and its box is as tall as what is in it
    const scrolls = await w.evaluate((el) => [el, ...el.querySelectorAll("*")].filter((e) => e.scrollHeight > e.clientHeight + 1 && /auto|scroll|hidden/.test(getComputedStyle(e).overflowY)).map((e) => e.className));
    expect(scrolls).toEqual([]);
    const box = (await w.boundingBox())!;
    await expect.poll(async () => Math.abs((await page.locator('[id="shape:bets"]').boundingBox())!.height - box.height)).toBeLessThan(2);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(1000);
    await page.screenshot({ path: info.outputPath("rows.png") });

    await select(page);
    await page.getByTestId("bets-layout-cards").click();
    await expect(w.getByTestId("bet-card")).toHaveCount(17);
    await expect(rows).toHaveCount(0);
  } finally {
    await real.cleanUp();
  }
});

test("GT-115: with the real bettracker, a new widget is about half as wide as before, as rows and as cards, with low lines and nothing cut; one from before keeps its width and gets the low lines", async ({ page }) => {
  test.skip(!process.env.BETS_PASSWORD, "needs the local bettracker's test password (npm run e2e)");
  const D = "2000-04-03";
  await openBoard(page);
  const real = await realBets(page);
  const on = (game: string) => ({ legs: [{ sport: "basketball", league: "NBA", game, selection: "", market: "", odds: null, result: "pending", actual: "" }] });
  try {
    const dutchId = `e2e-dutch-${Date.now()}`;
    const rolloverId = `e2e-roll-${Date.now()}`;
    const long = "Spurs Live ML (DOWN 4 4ISH LEFT IN DA 3RD)";
    await real.make([
      bet(D, "Grizzlies ML", { stake: 1000, result: "lost", ...on("Grizzlies @ Pistons") }),
      bet(D, "Acuff 10 ass", { dutchId, stake: 428.57, odds: 4, result: "lost", ...on("Kings @ Suns") }),
      bet(D, "Acuff 30 pts", { dutchId, stake: 571.43, odds: 3, result: "won", ...on("Kings @ Suns") }),
      bet(D, long, { rolloverId, stake: 1400, result: "won", banked: true, ...on("Raptors @ Spurs") }),
      bet(D, "Brunson 14 2h pts", { stake: 1000, label: "Injury", ...on("Knicks @ Bucks") }),
    ]);
    await place(page, D);
    const w = widget(page);
    await expect(w).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
    await expect(cardsOf(page)).toHaveCount(4);
    /** What sticks out of its row or card, or is cut with "…". */
    const cut = (id: string) =>
      widget(page, id).evaluate((el) =>
        [...el.querySelectorAll('[data-testid="bet-row"], [data-testid="bet-card"]')].flatMap((box) => {
          const b = box.getBoundingClientRect();
          return [...box.querySelectorAll("*")].filter((x) => x.getBoundingClientRect().right > b.right + 0.5 || getComputedStyle(x).textOverflow === "ellipsis").map((x) => x.textContent);
        }),
      );
    const rowsOf = (id: string) => widget(page, id).getByTestId("bet-row").evaluateAll((els) => els.map((el) => ({ piece: (el as HTMLElement).dataset.kind === "piece", h: (el as HTMLElement).offsetHeight, text: el.textContent })));

    // rows: 983 wide before
    const rows = (await shapeOf(page))!;
    expect(rows.props.w).toBeLessThan(983 * 0.58);
    expect(rows.meta.small).toBe(true);
    // still readable at 100%: a bet's name is over 10 px
    expect(await cardsOf(page).first().locator('[data-col="bet"]').evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(10 / rows.props.scale);
    const lines = await rowsOf("shape:bets");
    // a dutch's and a rollover's pieces: one line each, also a long one (44 high before)
    expect(lines.filter((l) => l.piece)).toHaveLength(3);
    for (const l of lines) expect(l.h, l.text!).toBeLessThanOrEqual(l.piece || !l.text!.includes(long) ? 26 : 40);
    // the dutch's tag is on its name's line, and its columns are under each other
    const dutch = w.locator('[data-kind="dutch"]');
    const [name, tag] = [(await dutch.locator('[data-col="bet"]').boundingBox())!, (await dutch.getByTestId("card-tag").boundingBox())!];
    expect(name.height).toBeLessThan(tag.height * 1.8);
    expect(new Set(await w.locator('[data-col="game"]').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)))).size).toBe(1);
    expect(await cut("shape:bets")).toEqual([]);

    // cards: 4 side by side were 1216 wide
    await page.evaluate((D) => void (window as any).editor.createShape({ id: "shape:cards", type: "bets-day", x: 200, y: 500, props: { date: D, layout: "cards" } }), D);
    await expect(widget(page, "shape:cards")).toBeVisible();
    await expect(widget(page, "shape:cards").getByTestId("bet-card")).toHaveCount(4);
    expect((await shapeOf(page, "shape:cards"))!.props.w).toBeLessThan(1216 * 0.58);
    expect(new Set(await tops(page, "shape:cards")).size).toBe(1);
    expect(await cut("shape:cards")).toEqual([]);

    // one from before: its size stays; only its lines are lower
    await page.evaluate((D) => void (window as any).editor.createShape({ id: "shape:old", type: "bets-day", x: 300, y: 300, props: { date: D, scale: 0.8, w: 983 * 0.8, h: 400 } }), D);
    await expect(widget(page, "shape:old").getByTestId("bet-row")).toHaveCount(7);
    await expect.poll(async () => (await shapeOf(page, "shape:old"))!.props.h).toBeLessThan(300);
    const old = (await shapeOf(page, "shape:old"))!;
    expect(old.props.scale).toBe(0.8);
    expect(Math.abs(old.props.w - 983 * 0.8)).toBeLessThan(1);
    expect(old.meta.small).toBeUndefined();
    for (const l of await rowsOf("shape:old")) if (l.piece) expect(l.h, l.text!).toBeLessThanOrEqual(26);
  } finally {
    await real.cleanUp();
  }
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
    await expect(cardsOf(page)).toHaveCount(5);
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

test("an old Bets widget on a saved board opens as rows, whatever it was before; one saved showing cards keeps them", async ({ page }) => {
  const DIR = "test-bets-layout";
  const D = "2001-02-03";
  // saved boards show the bets live (bettracker's answer of now)
  await standIn(page, { [D]: answer(D, 3) });
  await openBoard(page);
  await useTestFolder(page, DIR);
  // three copies written by hand: one saved now showing cards, one from GT-53 (a column), one from before it (no layout)
  await page.evaluate(
    async ({ dir, D, a }) => {
      const editor = (window as any).editor;
      const pageRecord = editor.getCurrentPage();
      const schema = editor.store.schema.serialize();
      const at = (version: number) => ({ ...schema, sequences: { ...schema.sequences, "com.tldraw.shape.bets-day": version } });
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
        "newbets.json": copy("newbets", [shape("shape:new", { date: D, w: 900, h: 200, scale: 1, layout: "cards", only: "" }, "page:newbets")], schema),
        "colbets.json": copy("colbets", [shape("shape:col", { date: D, w: 300, h: 600, scale: 1, layout: "column" }, "page:colbets")], at(1)),
        "oldbets.json": copy("oldbets", [shape("shape:old", { date: D, w: 900, h: 200, scale: 1 }, "page:oldbets")], at(0)),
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
  for (const [file, id, layout] of [["newbets.json", "shape:new", "cards"], ["colbets.json", "shape:col", "rows"], ["oldbets.json", "shape:old", "rows"]] as const) {
    await page.goto(`/library/?open=${file}`);
    await expect(page.getByTestId("saved-board-view")).toBeVisible();
    await expect.poll(() => page.evaluate((id) => (window as any).editor?.getShape(id)?.props.layout ?? null, id), file).toBe(layout);
    await expect(widget(page, id)).toHaveAttribute("data-layout", layout);
    await expect(cardsOf(page, id)).toHaveCount(3);
    const l = await lefts(page, id);
    expect(new Set(l).size, `${file}: ${l.join(",")}`).toBe(layout === "rows" ? 1 : 3);
  }
});
