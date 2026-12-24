import { readFile } from "node:fs/promises";

import { answer, betsShapes, cardsOf, openBoard, place, shapeOf, standIn, titles, widget } from "./betsStandIn";
import { copyKey, whiteboardSaved } from "./helpers";
import { expect, test, type Page } from "./test";

/**
 * GT-27: the Bets widget (src/bets/): one day's bets from bettracker as bettracker's own cards, drawn with its
 * betkit loaded from /bets/betkit/ and the day's answer from /bets/api/cards. bettracker is a stand-in here
 * (e2e/betsStandIn.ts: fixture answers and a fixture kit), so every state can be asked for; the last test uses the
 * real one that scripts/local-e2e.mjs starts (an empty database of its own, a throwaway bet made and deleted).
 * Fresh browser profile.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1600, height: 1000 } });

const DAY = "2026-12-07";
const OTHER = "2026-12-06";
/** 12:00 in São Paulo on 8 Dec 2026. */
const NOON = new Date("2026-12-08T15:00:00Z");

const selected = (page: Page) => page.evaluate(() => (window as any).editor.getSelectedShapeIds() as string[]);
const keptDays = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("gauntlet:bets-day:")).sort());
/** The kit's two files are kept in this browser (so old cards can be drawn with bettracker down). */
const kitKept = (page: Page) => page.evaluate(async () => (await (await caches.open("gauntlet-betkit")).keys()).length);

test("the Bets button, next to Slate, puts today's bets on the page as bettracker's cards: pinned to the day, fitted to the window, one undo step; its title opens bettracker", async ({ page, context }) => {
  // 02:00 on 9 Dec in São Paulo: still the 8th, a day runs until 5:00
  await page.clock.install({ time: new Date("2026-12-09T05:00:00Z") });
  const s = await standIn(page, { "2026-12-08": answer("2026-12-08", 6) });
  await openBoard(page);

  const order = await page.locator('[data-testid^="tools."]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
  expect(order.indexOf("tools.bets")).toBe(order.indexOf("tools.slate") + 1);
  await expect(page.getByTestId("tools.bets")).toHaveAttribute("title", /Bets/);

  await page.getByTestId("tools.bets").click();
  await expect.poll(async () => (await betsShapes(page)).length).toBe(1);
  const id = (await betsShapes(page))[0]!.id;
  const w = widget(page, id);
  await expect(w).toHaveAttribute("data-state", "ready");
  await expect(w).toHaveAttribute("data-date", "2026-12-08");
  await expect(w).toHaveAttribute("data-kit-version", "9.9.9");
  await expect(w.getByTestId("bets-title")).toHaveText("Bets · 08/12/2026");
  expect(await titles(page, id)).toEqual(["Bet 1", "Bet 2", "Bet 3", "Bet 4", "Bet 5", "Bet 6"]);
  // the kit's stylesheet is in the page, and reaches the cards
  await expect(page.locator("link[data-betkit]")).toHaveAttribute("href", "/bets/betkit/fixture-kit-A.css");
  expect(await cardsOf(page, id).first().evaluate((el) => getComputedStyle(el).display)).toBe("grid");
  expect(s.asked).toEqual(["2026-12-08"]);

  // only the day and the size are stored, never the bets
  const shape = (await shapeOf(page, id))!;
  expect(Object.keys(shape.props).sort()).toEqual(["date", "h", "layout", "only", "scale", "w"]);
  expect(shape.props.date).toBe("2026-12-08");
  // it arrives inside the window, at bettracker's own size or smaller, its box the size of what is drawn, selected
  expect(shape.props.scale).toBeGreaterThan(0);
  expect(shape.props.scale).toBeLessThanOrEqual(1);
  const box = (await w.boundingBox())!;
  const shapeBox = (await page.locator(`[id="${id}"]`).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(1600);
  expect(box.y + box.height).toBeLessThanOrEqual(1000);
  expect(Math.abs(box.width - shapeBox.width)).toBeLessThan(2);
  expect(Math.abs(box.height - shapeBox.height)).toBeLessThan(2);
  expect(await selected(page)).toEqual([id]);

  // one undo step takes it away, redo brings it back
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await betsShapes(page)).length).toBe(0);
  await page.keyboard.press("Control+Shift+z");
  await expect(cardsOf(page, id)).toHaveCount(6);

  // the title opens bettracker in a new tab; the widget stays where it is
  const before = (await shapeOf(page, id))!;
  const popup = context.waitForEvent("page");
  await w.getByTestId("bets-title").click();
  const tab = await popup;
  expect(new URL(tab.url()).pathname).toBe("/bets");
  await tab.close();
  expect((await shapeOf(page, id))!.x).toBe(before.x);
});

test("a new Bets widget takes the day in the page's name when it has one, otherwise today; it never follows the clock afterwards", async ({ page }) => {
  await page.clock.install({ time: NOON });
  await standIn(page);
  await openBoard(page);
  for (const [name, date] of [
    ["24/11/2026 NBA", "2026-11-24"],
    ["Board 07/12", "2026-12-07"],
    ["2/1 slate", "2027-01-02"],
    ["2026-11-30", "2026-11-30"],
    ["Page 1", "2026-12-08"],
  ] as const) {
    await page.evaluate((name) => {
      const e = (window as any).editor;
      e.renamePage(e.getCurrentPageId(), name);
      e.deleteShapes(e.getCurrentPageShapes().map((x: any) => x.id));
    }, name);
    await page.getByTestId("tools.bets").click();
    await expect.poll(async () => (await betsShapes(page)).map((b) => b.props.date), name).toEqual([date]);
  }
  // two days later, after a reload, it still shows the day it was placed with
  const id = (await betsShapes(page))[0]!.id;
  await expect(widget(page, id)).toHaveAttribute("data-state", "empty");
  await whiteboardSaved(page);
  await page.clock.fastForward("48:00:00");
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(widget(page, id)).toHaveAttribute("data-date", "2026-12-08");
  await expect(widget(page, id).getByTestId("bets-title")).toHaveText("Bets · 08/12/2026");
});

test("never an empty box: a day with no bets says so; not logged in, it says so and opens bettracker's login", async ({ page, context }) => {
  const s = await standIn(page, { [OTHER]: 401 });
  await openBoard(page);
  await place(page, DAY);
  await expect(widget(page)).toHaveAttribute("data-state", "empty");
  await expect(widget(page).getByTestId("bets-message")).toHaveText("No bets on 07/12");
  const box = (await widget(page).boundingBox())!;
  expect(box.width).toBeGreaterThan(200);
  expect(box.height).toBeGreaterThan(60);

  await place(page, OTHER, "shape:login", { x: 200, y: 500 });
  const w = widget(page, "shape:login");
  await expect(w).toHaveAttribute("data-state", "login");
  await expect(w.getByTestId("bets-login")).toHaveText("Log in to bettracker");
  await expect(w.getByTestId("bet-card")).toHaveCount(0);
  const popup = context.waitForEvent("page");
  await w.getByTestId("bets-login").click();
  const tab = await popup;
  expect(new URL(tab.url()).pathname).toBe("/bets/login");
  await tab.close();
  expect(s.asked.sort()).toEqual([OTHER, DAY]);
});

test("bettracker not answering: with no cards kept the widget says so and \"Try again\" works; with cards kept it shows them, marked as old", async ({ page }) => {
  await page.clock.install({ time: NOON });
  const s = await standIn(page, { [DAY]: 500 });
  await openBoard(page);
  // the day's read is broken, nothing kept yet
  await place(page, DAY);
  await expect(widget(page)).toHaveAttribute("data-state", "failed");
  await expect(widget(page).getByTestId("bets-message")).toContainText("bettracker did not answer");
  s.days[DAY] = answer(DAY, 5, "Kept");
  // (a day is asked at most once every 30 seconds, GT-28: e2e/betslive.e2e.ts)
  await page.clock.fastForward(31_000);
  await widget(page).getByTestId("bets-retry").click();
  await expect(widget(page)).toHaveAttribute("data-state", "ready");
  expect(await titles(page)).toEqual(["Kept 1", "Kept 2", "Kept 3", "Kept 4", "Kept 5"]);
  await expect(widget(page).getByTestId("bets-old")).toHaveCount(0);
  await expect.poll(() => keptDays(page)).toEqual([`gauntlet:bets-day:${DAY}`]);
  await expect.poll(() => kitKept(page)).toBe(2);
  await whiteboardSaved(page);

  // the read breaks again: the last cards, marked as old
  s.days[DAY] = 500;
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(widget(page)).toHaveAttribute("data-state", "old");
  await expect(widget(page).getByTestId("bets-old")).toHaveText("Old: bettracker did not answer");
  expect(await titles(page)).toEqual(["Kept 1", "Kept 2", "Kept 3", "Kept 4", "Kept 5"]);

  // bettracker cannot be reached at all (its kit neither): still the last cards, drawn with the kit kept here
  s.down = true;
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(widget(page)).toHaveAttribute("data-state", "old", { timeout: 20_000 });
  expect(await titles(page)).toEqual(["Kept 1", "Kept 2", "Kept 3", "Kept 4", "Kept 5"]);
  expect(await cardsOf(page).first().evaluate((el) => getComputedStyle(el).display)).toBe("grid");
  await expect(widget(page).getByTestId("bets-old")).toBeVisible();

  // a day with nothing kept, bettracker still down: it says so, and works once bettracker is back
  await place(page, OTHER, "shape:none", { x: 200, y: 600 });
  await expect(widget(page, "shape:none")).toHaveAttribute("data-state", "failed");
  s.down = false;
  s.days[OTHER] = answer(OTHER, 2, "Back");
  await page.clock.fastForward(31_000);
  await widget(page, "shape:none").getByTestId("bets-retry").click();
  await expect(widget(page, "shape:none")).toHaveAttribute("data-state", "ready");
  expect(await titles(page, "shape:none")).toEqual(["Back 1", "Back 2"]);
});

test("speed: a page without a Bets widget loads none of it (no kit, no stylesheet, no request)", async ({ page }) => {
  const s = await standIn(page, { [DAY]: answer(DAY, 3) });
  await openBoard(page);
  // a Slate-free, Bets-free page; and a Bets widget on ANOTHER page, which is not drawn
  await page.evaluate((date) => {
    const e = (window as any).editor;
    e.createPage({ id: "page:other", name: "Other" });
    e.createShape({ id: "shape:far", type: "bets-day", x: 100, y: 100, parentId: "page:other", props: { date } });
    e.createShape({ id: "shape:geo", type: "geo", x: 100, y: 100, props: { w: 100, h: 100 } });
  }, DAY);
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(page.locator('[data-shape-id="shape:geo"]')).toBeVisible();
  await page.waitForTimeout(1500);
  expect(s.requests).toEqual([]);
  await expect(page.locator("[data-betkit]")).toHaveCount(0);
  expect(await page.evaluate(() => "__betkitHost" in globalThis)).toBe(false);

  // with one on the page in view: the manifest, the kit's two files, one read of the day
  await place(page, DAY);
  await expect(cardsOf(page)).toHaveCount(3);
  expect(s.asked).toEqual([DAY]);
  expect(s.requests.filter((r) => r.startsWith("/bets/betkit/manifest.json")).length).toBe(1);
});

test("speed: the widget draws at once from the last answer kept in this browser; a slow bettracker holds up neither drawing, panning nor page changes", async ({ page }) => {
  const s = await standIn(page, { [DAY]: answer(DAY, 4, "First") });
  await openBoard(page);
  await place(page, DAY);
  await expect(cardsOf(page)).toHaveCount(4);
  await expect.poll(() => keptDays(page)).toHaveLength(1);
  await expect.poll(() => kitKept(page)).toBe(2);
  await whiteboardSaved(page);

  // bettracker now answers nothing (its manifest and the day both wait) and has new bets
  let release = () => {};
  s.hold = new Promise<void>((r) => (release = r));
  s.days[DAY] = answer(DAY, 5, "Second");
  s.asked.length = 0;
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(cardsOf(page)).toHaveCount(4);
  expect(await titles(page)).toEqual(["First 1", "First 2", "First 3", "First 4"]);
  await expect(widget(page)).toHaveAttribute("data-state", "ready");
  await expect(widget(page).getByTestId("bets-old")).toHaveCount(0);
  await expect.poll(() => s.asked).toEqual([DAY]); // asked, not answered yet

  // panning and changing page work meanwhile
  const cam = await page.evaluate(() => {
    const e = (window as any).editor;
    // zoomed in to 200% (so there is somewhere to pan to), then panned
    e.setCamera({ x: 0, y: 0, z: 2 });
    const c = e.getCamera();
    e.setCamera({ x: c.x - 120, y: c.y - 80, z: c.z });
    return { was: c, now: e.getCamera() };
  });
  expect(cam.was.z).toBe(2);
  expect(cam.now.x).toBe(cam.was.x - 120);
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.createPage({ id: "page:two", name: "Two" });
    e.setCurrentPage("page:two");
    e.createShape({ id: "shape:p2", type: "geo", x: 200, y: 200, props: { w: 100, h: 100 } });
  });
  await expect(page.locator('[data-shape-id="shape:p2"]')).toBeVisible();
  await page.evaluate(() => void (window as any).editor.setCurrentPage((window as any).editor.getPages()[0].id));
  await expect(cardsOf(page)).toHaveCount(4);
  expect(s.asked).toEqual([DAY]);

  // bettracker answers: the new bets
  release();
  await expect(cardsOf(page)).toHaveCount(5);
  expect(await titles(page)).toEqual(["Second 1", "Second 2", "Second 3", "Second 4", "Second 5"]);
});

test("speed: one request per day however many widgets show that day; widgets on other pages ask nothing", async ({ page }) => {
  const THIRD = "2026-12-05";
  const s = await standIn(page, { [DAY]: answer(DAY, 3), [OTHER]: answer(OTHER, 2), [THIRD]: answer(THIRD, 1) });
  await openBoard(page);
  await page.evaluate(
    ({ DAY, OTHER, THIRD }) => {
      const e = (window as any).editor;
      e.createPage({ id: "page:two", name: "Two" });
      e.createShape({ id: "shape:far", type: "bets-day", x: 100, y: 100, parentId: "page:two", props: { date: THIRD } });
      e.createShapes([
        { id: "shape:a", type: "bets-day", x: 100, y: 100, props: { date: DAY } },
        { id: "shape:b", type: "bets-day", x: 100, y: 400, props: { date: DAY } },
        { id: "shape:c", type: "bets-day", x: 100, y: 700, props: { date: DAY } },
        { id: "shape:d", type: "bets-day", x: 1200, y: 100, props: { date: OTHER } },
      ]);
    },
    { DAY, OTHER, THIRD },
  );
  for (const id of ["shape:a", "shape:b", "shape:c"]) await expect(cardsOf(page, id)).toHaveCount(3);
  await expect(cardsOf(page, "shape:d")).toHaveCount(2);
  await page.waitForTimeout(1000);
  expect([...s.asked].sort()).toEqual([OTHER, DAY]);
  expect(s.requests.filter((r) => r.startsWith("/bets/betkit/manifest.json")).length).toBe(1);

  // its page opened: now that day is asked, once
  await page.evaluate(() => void (window as any).editor.setCurrentPage("page:two"));
  await expect(cardsOf(page, "shape:far")).toHaveCount(1);
  expect([...s.asked].sort()).toEqual([THIRD, OTHER, DAY]);
});

test("it is a whiteboard item like the others: copy and paste, delete, undo, the lasso, a corner drag that scales the cards; it is still there after a reload", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const s = await standIn(page, { [DAY]: answer(DAY, 3) });
  await openBoard(page);
  await page.evaluate(() => void (window as any).editor.setCamera({ x: 0, y: 0, z: 1 }));
  await place(page, DAY);
  await expect(cardsOf(page)).toHaveCount(3);

  // copy, paste: a second widget of the same day, with its cards (and no new request)
  await page.evaluate(() => void (window as any).editor.select("shape:bets"));
  await page.evaluate(() => (window as any).editor.getContainer().focus());
  await copyKey(page, "Control+c");
  await page.keyboard.press("Control+v");
  await expect.poll(async () => (await betsShapes(page)).length).toBe(2);
  const copy = (await betsShapes(page)).find((b) => b.id !== "shape:bets")!;
  expect(copy.props.date).toBe(DAY);
  await expect(cardsOf(page, copy.id)).toHaveCount(3);
  expect(s.asked).toEqual([DAY]);

  // delete the copy, undo, delete again
  await page.evaluate((id) => void (window as any).editor.select(id), copy.id);
  await page.keyboard.press("Delete");
  await expect.poll(async () => (await betsShapes(page)).length).toBe(1);
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await betsShapes(page)).length).toBe(2);
  await page.keyboard.press("Delete");
  await expect.poll(async () => (await betsShapes(page)).length).toBe(1);

  // the lasso picks it
  await page.evaluate(() => void (window as any).editor.selectNone());
  const b = await page.evaluate(() => (window as any).editor.getShapePageBounds("shape:bets") as { x: number; y: number; w: number; h: number });
  const pt = (x: number, y: number) => page.evaluate((p) => (window as any).editor.pageToScreen(p), { x, y }) as Promise<{ x: number; y: number }>;
  await page.keyboard.press("w");
  const loop = [await pt(b.x - 20, b.y - 20), await pt(b.x + b.w + 20, b.y - 20), await pt(b.x + b.w + 20, b.y + b.h + 20), await pt(b.x - 20, b.y + b.h + 20), await pt(b.x - 20, b.y - 10)];
  await page.mouse.move(loop[0]!.x, loop[0]!.y);
  await page.mouse.down();
  for (const p of loop.slice(1)) await page.mouse.move(p.x, p.y, { steps: 6 });
  await page.mouse.up();
  expect(await selected(page)).toEqual(["shape:bets"]);
  await page.keyboard.press("v");

  // its bottom-right corner dragged in: the whole widget scales, cards and all, its shape kept
  const was = (await shapeOf(page))!.props;
  const corner = await pt(b.x + b.w, b.y + b.h);
  await page.mouse.move(corner.x, corner.y);
  await page.mouse.down();
  await page.mouse.move(corner.x - b.w / 4, corner.y - b.h / 4, { steps: 8 });
  await page.mouse.up();
  const now = (await shapeOf(page))!.props;
  expect(now.w).toBeLessThan(was.w * 0.9);
  expect(now.w / now.h).toBeCloseTo(was.w / was.h, 1);
  expect(now.scale / was.scale).toBeCloseTo(now.w / was.w, 2);
  const row = await cardsOf(page).first().evaluate((el) => ({ drawn: el.getBoundingClientRect().width, own: (el as HTMLElement).offsetWidth }));
  expect(row.drawn).toBeCloseTo(row.own * now.scale, 0);

  // kept with the page: there after a reload, the same day and size
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(cardsOf(page)).toHaveCount(3);
  expect((await shapeOf(page))!.props).toEqual(now);
});

/** Main menu → Save board to file: the file, read back. */
async function saveToFile(page: Page) {
  await page.getByTestId("main-menu.button").click();
  const download = page.waitForEvent("download");
  await page.getByTestId("main-menu.save-board-file").click();
  const d = await download;
  const path = await d.path();
  return { path, json: JSON.parse(await readFile(path, "utf8")) as any };
}
/** Main menu → Open board file…: on its new page. */
async function openFile(page: Page, path: string) {
  const before = await page.evaluate(() => (window as any).editor.getPages().length);
  await page.getByTestId("main-menu.button").click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByTestId("main-menu.open-board-file").click();
  await (await chooser).setFiles(path);
  await expect.poll(() => page.evaluate(() => (window as any).editor.getPages().length)).toBe(before + 1);
}

test("frozen boards: a board file keeps the day's cards; opened, the widget shows them as saved and asks bettracker nothing; Go live shows today's again", async ({ page }) => {
  const s = await standIn(page, { [DAY]: answer(DAY, 3, "Saved") });
  await openBoard(page);
  await place(page, DAY);
  await expect(cardsOf(page)).toHaveCount(3);

  const file = await saveToFile(page);
  expect(file.json.bets[`day-${DAY}`].cards.map((c: any) => c.title)).toEqual(["Saved 1", "Saved 2", "Saved 3"]);
  const inFile = file.json.content.shapes.find((x: any) => x.type === "bets-day");
  expect(inFile.meta.frozen).toMatchObject({ kind: "bets", bundle: `day-${DAY}` });
  // the widget on the page itself stays live
  expect((await shapeOf(page))!.meta.frozen ?? null).toBeNull();

  // the bets change in bettracker afterwards
  s.days[DAY] = answer(DAY, 5, "Later");
  s.asked.length = 0;
  await openFile(page, file.path);
  const frozen = (await betsShapes(page))[0]!;
  expect(frozen.meta.frozen).toMatchObject({ kind: "bets" });
  await expect(cardsOf(page, frozen.id)).toHaveCount(3);
  expect(await titles(page, frozen.id)).toEqual(["Saved 1", "Saved 2", "Saved 3"]);
  const badge = page.locator(`[id="${frozen.id}"] [data-testid="frozen-badge"]`);
  await expect(badge).toHaveAttribute("data-kind", "bets");
  await expect(badge).toContainText("Frozen");
  await page.waitForTimeout(800);
  expect(s.asked).toEqual([]);

  // after a reload it still draws from the copy kept in this browser
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(cardsOf(page, frozen.id)).toHaveCount(3);
  expect(await titles(page, frozen.id)).toEqual(["Saved 1", "Saved 2", "Saved 3"]);
  expect(s.asked).toEqual([]);

  // saved again from the archive page, it carries the same frozen cards
  const again = await saveToFile(page);
  expect(Object.values(again.json.bets as Record<string, any>).map((a) => a.cards.length)).toEqual([3]);

  // Go live: bettracker's cards of now; Ctrl+Z: the frozen copy back
  await badge.getByTestId("go-live").click();
  await expect(cardsOf(page, frozen.id)).toHaveCount(5);
  expect(await titles(page, frozen.id)).toContain("Later 5");
  await expect(badge).toHaveCount(0);
  expect(s.asked).toEqual([DAY]);
  await page.keyboard.press("Control+z");
  await expect(cardsOf(page, frozen.id)).toHaveCount(3);
  await expect(page.locator(`[id="${frozen.id}"] [data-testid="frozen-badge"]`)).toBeVisible();
});

test("with the real bettracker at /bets: its own kit draws its own card; not logged in, the widget says so", async ({ page, context, request }) => {
  const PASSWORD = process.env.BETS_PASSWORD;
  test.skip(!PASSWORD, "needs the local bettracker's test password (npm run e2e)");
  const REAL_DAY = "2000-01-05";
  const manifest = (await (await request.get("/bets/betkit/manifest.json")).json()) as { api: number; version: string; js: string; css: string };
  expect(manifest.api).toBe(1);

  await openBoard(page);
  await place(page, REAL_DAY);
  await expect(widget(page)).toHaveAttribute("data-state", "login");
  await expect(widget(page).getByTestId("bets-login")).toBeVisible();

  // log in at /bets in another tab, as the owner would
  const tab = await context.newPage();
  await tab.goto("/bets");
  await expect(async () => {
    await tab.getByLabel("Password").fill(PASSWORD!);
    await tab.getByRole("button", { name: "Log in" }).click();
    await expect(tab.getByRole("link", { name: "Bets", exact: true })).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 30_000 });
  // a throwaway bet on that day, deleted at the end
  const made = await tab.request.post("/bets/api/bets", { data: { stake: 10, odds: 2, result: "pending", placedDate: REAL_DAY, gameDate: REAL_DAY, book: "E2E Book", betText: "Gauntlet widget e2e", legs: [] } });
  expect(made.status(), await made.text()).toBe(201);
  const bet = (await made.json()) as { id: string };
  try {
    await tab.close();
    await page.reload();
    await page.waitForFunction(() => "editor" in window);
    await expect(widget(page)).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
    await expect(widget(page)).toHaveAttribute("data-kit-version", manifest.version);
    await expect(page.locator("link[data-betkit]")).toHaveAttribute("href", manifest.css);
    // bettracker's own list of rows, with its own look (a dark list, not unstyled text)
    const row = cardsOf(page).first();
    await expect(row).toBeVisible();
    await expect(row).toContainText("Gauntlet widget e2e");
    const look = await widget(page).getByTestId("bet-rows").evaluate((el) => ({ w: (el as HTMLElement).offsetWidth, bg: getComputedStyle(el).backgroundColor, radius: getComputedStyle(el).borderTopLeftRadius }));
    expect(look.w).toBeGreaterThan(200);
    expect(look.bg).not.toBe("rgba(0, 0, 0, 0)");
    expect(look.radius).not.toBe("0px");
  } finally {
    const gone = await page.request.delete(`/bets/api/bets/${bet.id}`);
    expect(gone.ok(), `the throwaway bet ${bet.id} was deleted`).toBe(true);
  }
});
