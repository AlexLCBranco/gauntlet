import { readFile } from "node:fs/promises";

import { bet, realBets } from "./betsReal";
import { answer, finishedLadder, ladder, openBoard, place as placeBets, standIn, widget as betsWidget } from "./betsStandIn";
import { whiteboardSaved } from "./helpers";
import { expect, test, type Page } from "./test";

/**
 * GT-79: the Ladder widget (src/bets/LadderWidget.tsx, AddLadder.tsx): a ladder from bettracker, picked from the list of
 * open ones (GT-123: or the finished ones under them), drawn with bettracker's own code. bettracker is a stand-in
 * (e2e/betsStandIn.ts), but for the last two tests: the real local one, with throwaway ladders made and deleted. Fresh browser profile.
 */

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1600, height: 1000 } });

const NOON = new Date("2026-12-08T15:00:00Z");
const DAY = "2026-12-07";

const shapes = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "bets-ladder").map((s: any) => ({ id: s.id, props: s.props, meta: s.meta }))) as Promise<{ id: string; props: { ladder: string; name: string; w: number; h: number; scale: number }; meta: Record<string, any> }[]>;
const widgets = (page: Page) => page.getByTestId("ladder-widget");
const picker = (page: Page) => page.getByTestId("ladder-picker");
const place = (page: Page, id: string, shape = "shape:ladder", x = 200) =>
  page.evaluate(({ id, shape, x }) => void (window as any).editor.createShape({ id: shape, type: "bets-ladder", x, y: 150, props: { ladder: id, name: "To 20k" } }), { id, shape, x });
const tab = (page: Page, state: "hidden" | "visible") =>
  page.evaluate((state) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
    document.dispatchEvent(new Event("visibilitychange"));
  }, state);

test("the Ladder button, next to Bets, lists the open ladders by name; a click puts one on the page, one undo step; its name opens it in bettracker; it is there after a reload", async ({ page, context }) => {
  const s = await standIn(page);
  s.ladders = { l1: ladder("l1", "To 20k", 3), l2: ladder("l2", "Small one") };
  await openBoard(page);
  // nothing of bettracker is asked before the list opens
  expect(s.requests).toEqual([]);
  const order = await page.locator('[data-testid^="tools."]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
  expect(order.indexOf("tools.ladder")).toBe(order.indexOf("tools.bets") + 1);

  await page.getByTestId("tools.ladder").click();
  await expect(picker(page).getByTestId("ladder-pick").locator("b")).toHaveText(["To 20k", "Small one"]);
  await picker(page).getByTestId("ladder-pick").first().click();
  await expect(picker(page)).toHaveCount(0);
  const w = widgets(page);
  await expect(w).toHaveAttribute("data-state", "ready");
  await expect(w.getByTestId("ladder-row")).toHaveCount(3);
  await expect(w).toContainText("R$ 30,00");
  await expect(w.getByTestId("ladder-next")).toHaveText("next: R$ 40,00 @ 1.90");
  expect(s.askedLadders).toEqual(["l1"]);
  // GT-136: the card is at the very top, with no title line over it, and the refresh mark is inside it
  await expect(w.getByTestId("ladder-pill")).toHaveText("Alive R$ 40,00");
  await expect(w.locator(".gb-head")).toHaveCount(0);
  const [top, card, mark] = [(await w.boundingBox())!, (await w.getByTestId("ladder-card").boundingBox())!, (await w.getByTestId("ladder-refresh").boundingBox())!];
  expect(Math.abs(card.y - top.y)).toBeLessThan(1);
  expect(mark.y > card.y && mark.x + mark.width < card.x + card.width).toBe(true);

  // its box is the size of what is drawn, and it is picked
  await expect.poll(async () => (await shapes(page))[0]!.props.scale).toBeGreaterThan(0);
  const [shape] = await shapes(page);
  expect(shape!.props).toMatchObject({ ladder: "l1", name: "To 20k" });
  const box = (await w.boundingBox())!;
  expect(Math.abs(box.width - shape!.props.w)).toBeLessThan(1);
  expect(Math.abs(box.height - shape!.props.h)).toBeLessThan(1);
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds())).toEqual([shape!.id]);

  const popup = context.waitForEvent("page");
  await w.getByTestId("ladder-name").click();
  const opened = await popup;
  expect(opened.url()).toMatch(/\/bets\/ladders\?sel=rollover%3Al1$/);
  await opened.close();

  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(widgets(page).getByTestId("ladder-row")).toHaveCount(3);

  // with the keys: J, ↓, Enter; Ctrl+Z takes it off again
  await page.keyboard.press("j");
  await expect(picker(page).getByTestId("ladder-pick")).toHaveCount(2);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(widgets(page)).toHaveCount(2);
  await expect(page.locator('[data-testid="ladder-widget"][data-ladder="l2"]').getByTestId("ladder-row")).toHaveCount(2);
  await page.keyboard.press("Control+z");
  await expect(widgets(page)).toHaveCount(1);
});

test("the list says so when there are no open ladders, when bettracker wants its password and when it does not answer", async ({ page }) => {
  const s = await standIn(page);
  await openBoard(page);
  await page.getByTestId("tools.ladder").click();
  await expect(picker(page)).toContainText("You have no ladders yet.");
  await page.keyboard.press("Escape");
  await expect(picker(page)).toHaveCount(0);

  s.ladderList = 401;
  await page.getByTestId("tools.ladder").click();
  await expect(picker(page).getByTestId("ladder-picker-login")).toHaveAttribute("href", "/bets/login");
  // logged in in the other tab, back here: the ladders
  s.ladderList = 0;
  s.ladders = { l1: ladder("l1", "To 20k") };
  await tab(page, "hidden");
  await tab(page, "visible");
  await expect(picker(page).getByTestId("ladder-pick")).toHaveCount(1);
  await page.getByTestId("tools.ladder").click();
  await expect(picker(page)).toHaveCount(0);

  s.down = true;
  await page.getByTestId("tools.ladder").click();
  await expect(picker(page)).toContainText("bettracker did not answer.");
  s.down = false;
  await picker(page).getByTestId("ladder-picker-retry").click();
  await expect(picker(page).getByTestId("ladder-pick")).toHaveCount(1);
});

const open = (page: Page) => picker(page).getByTestId("ladder-pick");
const over = (page: Page) => picker(page).getByTestId("ladder-pick-finished");
const search = (page: Page) => picker(page).getByTestId("ladder-search");

test("GT-123: the open ladders come first; \"Finished\" opens the ones that are over, newest first, with result and last day; a search finds an older lost one; a click puts its card on the page", async ({ page }) => {
  const s = await standIn(page);
  s.ladders = { old: finishedLadder("old", "Autumn run", "Lost", "2026-10-03"), won: finishedLadder("won", "To 20k", "Won", "2026-12-20"), l1: ladder("l1", "Going"), cash: finishedLadder("cash", "Small one", "Cashed out", "2026-12-01") };
  s.finishedListed = 2;
  await openBoard(page);
  await page.getByTestId("tools.ladder").click();
  await expect(open(page).locator("b")).toHaveText(["Going"]);
  await expect(over(page)).toHaveCount(0);
  await expect(search(page)).toHaveCount(0);

  const line = picker(page).getByTestId("ladder-finished");
  await expect(line).toHaveText("▸ Finished");
  expect((await line.boundingBox())!.y).toBeGreaterThan((await open(page).boundingBox())!.y);
  await line.click();
  await expect(over(page).locator("b")).toHaveText(["To 20k", "Small one"]);
  await expect(over(page).getByTestId("ladder-ending")).toHaveText(["Won · last bet Sun, Dec 20, 2026", "Cashed out · last bet Tue, Dec 1, 2026"]);
  await expect(picker(page).getByTestId("ladder-more")).toHaveText("1 older ladder is not shown here. Type a pick or a name to find it.");
  await expect(open(page)).toHaveCount(1);
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-finished.png` });

  // typed at once (the box has the keyboard), asked once; the whiteboard's own keys stay out of it
  await expect(search(page)).toBeFocused();
  await page.keyboard.type("autumn rung", { delay: 20 });
  await expect(over(page).locator("b")).toHaveText(["Autumn run"]);
  await expect(over(page).getByTestId("ladder-ending")).toHaveText("Lost · last bet Sat, Oct 3, 2026");
  expect(s.searches).toEqual(["autumn rung"]);
  await over(page).click();
  await expect(picker(page)).toHaveCount(0);
  await expect(widgets(page)).toHaveAttribute("data-ladder", "old");
  await expect(widgets(page).getByTestId("ladder-row")).toHaveCount(2);

  // with the keys: ↓ to the line, Enter opens it, Enter again takes the newest; the line folds again on a click
  await page.keyboard.press("j");
  await expect(open(page)).toHaveCount(1);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(over(page)).toHaveCount(2);
  await line.click();
  await expect(over(page)).toHaveCount(0);
  await line.click();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-testid="ladder-widget"][data-ladder="won"]').getByTestId("ladder-row")).toHaveCount(2);
});

test("GT-123: with no open ladder the list opens on the finished ones; a search with nothing found, and one bettracker does not answer, say so", async ({ page }) => {
  const s = await standIn(page);
  s.ladders = { a: finishedLadder("a", "To 20k", "Won", "2026-12-20"), b: finishedLadder("b", "Small one", "Lost", "2026-12-01") };
  await openBoard(page);
  await page.getByTestId("tools.ladder").click();
  await expect(over(page).locator("b")).toHaveText(["To 20k", "Small one"]);
  await expect(picker(page)).not.toContainText("You have no");
  await expect(picker(page).getByTestId("ladder-more")).toHaveCount(0);

  await search(page).fill("nobody");
  await expect(picker(page)).toContainText("No finished ladder has “nobody” in it.");
  // Enter with nothing found puts nothing on the page
  await page.keyboard.press("Enter");
  await expect(picker(page)).toBeVisible();
  expect(await shapes(page)).toEqual([]);

  s.down = true;
  await search(page).fill("small");
  await expect(picker(page)).toContainText("bettracker did not answer.");
  s.down = false;
  await picker(page).getByTestId("ladder-search-retry").click();
  await expect(over(page).locator("b")).toHaveText(["Small one"]);
  await search(page).fill("");
  await expect(over(page)).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(picker(page)).toHaveCount(0);
});

test("one request per ladder for the page, at most every 30 seconds, never on a timer; refreshed with the Bets widgets; a finished ladder stays, a deleted one says so", async ({ page }) => {
  await page.clock.install({ time: NOON });
  const s = await standIn(page, { [DAY]: answer(DAY, 2) });
  s.ladders = { l1: ladder("l1", "To 20k") };
  await openBoard(page);
  await place(page, "l1");
  await expect(widgets(page).getByTestId("ladder-row")).toHaveCount(2);
  await place(page, "l1", "shape:again", 900);
  await placeBets(page, DAY, "shape:bets", { x: 200, y: 600 });
  await expect(widgets(page).getByTestId("ladder-row")).toHaveCount(4);
  expect(s.askedLadders).toEqual(["l1"]);
  await page.clock.fastForward("10:00");
  expect(s.askedLadders).toEqual(["l1"]);

  // the Bets widget's refresh mark: the ladder too
  s.ladders.l1 = ladder("l1", "To 20k", 3);
  await betsWidget(page).getByTestId("bets-refresh").click();
  await expect(widgets(page).getByTestId("ladder-row")).toHaveCount(6);
  expect(s.askedLadders.length).toBe(2);
  // its own mark, too soon: it waits its turn
  const over = ladder("l1", "To 20k", 4);
  s.ladders.l1 = { ...over, ladder: { ...over.ladder, state: "won", line: "Finished: R$ 100,00" } };
  await widgets(page).first().getByTestId("ladder-refresh").click();
  await expect(widgets(page).first()).toHaveAttribute("data-waiting", "true");
  expect(s.askedLadders.length).toBe(2);
  await page.clock.fastForward(31_000);
  await expect(widgets(page).first().getByTestId("ladder-next")).toHaveText("Finished: R$ 100,00");
  await expect(widgets(page).first().getByTestId("ladder-row")).toHaveCount(4);

  // the tab comes back: bettracker is down, the last ladder stays, marked as old
  s.down = true;
  await page.clock.fastForward(31_000);
  await tab(page, "hidden");
  await tab(page, "visible");
  await expect(widgets(page).first().getByTestId("ladder-old")).toBeVisible();
  await expect(widgets(page).first().getByTestId("ladder-row")).toHaveCount(4);

  // deleted in bettracker: said in plain words, and not drawn from this browser's copy after a reload either
  s.down = false;
  s.ladders.l1 = 404;
  await page.clock.fastForward(31_000);
  await tab(page, "visible");
  await expect(widgets(page).first().getByTestId("ladder-message")).toContainText("This ladder was deleted in bettracker.");
  await expect(widgets(page).first().getByTestId("ladder-message")).toContainText("“To 20k”");
  await expect(widgets(page).getByTestId("ladder-row")).toHaveCount(0);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("gauntlet:bets-ladder:")))).toEqual([]);
});

test("not logged in to bettracker, the widget says the same as the Bets widget", async ({ page }) => {
  const s = await standIn(page);
  s.ladders = { l1: 401 };
  await openBoard(page);
  await place(page, "l1");
  await expect(widgets(page)).toHaveAttribute("data-state", "login");
  await expect(widgets(page).getByTestId("ladder-login")).toHaveText("Log in to bettracker");
  await expect(widgets(page).getByTestId("ladder-login")).toHaveAttribute("href", "/bets/login");
});

test("a board file keeps the ladder as it was; Go live shows it as it is now", async ({ page }) => {
  const s = await standIn(page);
  s.ladders = { l1: ladder("l1", "To 20k", 2) };
  await openBoard(page);
  await place(page, "l1");
  await expect(widgets(page).getByTestId("ladder-row")).toHaveCount(2);
  const download = page.waitForEvent("download");
  await page.getByTestId("main-menu.button").click();
  await page.getByTestId("main-menu.save-board-file").click();
  const path = (await (await download).path())!;
  expect(JSON.parse(await readFile(path, "utf8")).bets["ladder-l1"].ladder.rows).toHaveLength(2);

  s.ladders.l1 = ladder("l1", "To 20k", 5);
  await page.getByTestId("main-menu.button").click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByTestId("main-menu.open-board-file").click();
  await (await chooser).setFiles(path);
  await expect(page.getByTestId("frozen-badge")).toHaveAttribute("data-kind", "ladder");
  await expect(widgets(page).getByTestId("ladder-row")).toHaveCount(2);
  // a new visit, so that the 30 seconds between two requests are not in the way
  await whiteboardSaved(page);
  s.askedLadders.length = 0;
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(widgets(page).getByTestId("ladder-row")).toHaveCount(2);
  expect(s.askedLadders).toEqual([]);
  await page.getByTestId("go-live").click();
  await expect(widgets(page).getByTestId("ladder-row")).toHaveCount(5);
});

test("GT-123: with the real bettracker: a throwaway ladder that is lost is found by its pick and its card put on the page", async ({ page }) => {
  test.skip(!process.env.BETS_PASSWORD, "needs the local bettracker's test password (npm run e2e)");
  await openBoard(page);
  const real = await realBets(page);
  const id = `gt123-${Date.now()}`;
  try {
    await real.make([bet("2000-01-05", `${id} dead`, { rolloverId: id, money: "hypothetical", ladder: { goalRungs: null, goalAmount: null, taken: false }, result: "lost" })]);
    await page.getByTestId("tools.ladder").click();
    await expect(picker(page)).toHaveAttribute("data-state", "ready");
    if (await picker(page).getByTestId("ladder-finished").count()) await picker(page).getByTestId("ladder-finished").click();
    await search(page).fill(id);
    await expect(over(page)).toHaveCount(1);
    await expect(over(page).getByTestId("ladder-ending")).toHaveText("Dead · last bet Wed, Jan 5, 2000");
    await over(page).click();
    await expect(widgets(page).getByTestId("ladder-card")).toBeVisible({ timeout: 20_000 });
    await expect(widgets(page)).toContainText(/dead/i);
  } finally {
    await real.cleanUp();
  }
});

test("with the real bettracker: a throwaway ladder is picked from the list, its rows and amounts show with no scroll bar, a corner drag scales it, it survives a reload, and once deleted it says so", async ({ page }) => {
  test.skip(!process.env.BETS_PASSWORD, "needs the local bettracker's test password (npm run e2e)");
  await openBoard(page);
  const real = await realBets(page);
  const id = `gt79-${Date.now()}`;
  const more = { rolloverId: id, money: "hypothetical", ladder: { goalRungs: null, goalAmount: 20000, taken: false, planned: [{ id: "p1", selection: "Later pick", odds: 1.5, date: "" }] } };
  try {
    await real.make([bet("2000-01-05", "GT79 first", { ...more, stake: 2800, odds: 1.9, result: "won", situation: "live" }), bet("2000-01-06", "GT79 second", { ...more, stake: 5320, odds: 2.03 })]);
    await page.getByTestId("tools.ladder").click();
    const mine = page.locator(`[data-testid="ladder-pick"][data-ladder="${id}"]`);
    await expect(mine).toContainText("GT79 first");
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-list.png` });
    await mine.click();
    const w = widgets(page);
    await expect(w.getByTestId("ladder-card")).toBeVisible({ timeout: 20_000 });
    // two rungs, each with its bet on a line of its own (bettracker BT-205), and the planned pick
    await expect(w.getByTestId("ladder-row")).toHaveCount(5);
    await expect(w).toContainText(/2\.800,00/);
    // GT-136: the pill in the header, left of the refresh mark; no title line
    const pill = w.getByText(/^Alive H\$\s5\.320,00$/);
    await expect(pill).toBeVisible();
    const [pillAt, mark] = [(await pill.boundingBox())!, (await w.getByTestId("ladder-refresh").boundingBox())!];
    expect(pillAt.x + pillAt.width).toBeLessThanOrEqual(mark.x);
    expect(Math.abs(pillAt.y + pillAt.height / 2 - mark.y - mark.height / 2)).toBeLessThan(6);
    await expect(w.locator(".gb-head")).toHaveCount(0);
    await expect(w).toContainText(/5\.320,00/);
    await expect(w.getByTestId("ladder-next")).toContainText(/10\.799,60/);
    await expect(w.getByTestId("ladder-name")).toHaveAttribute("href", `/bets?sel=${encodeURIComponent(`rollover:${id}`)}`);
    // GT-104: each rung opens its bet; a ladder with no record of what started it says nothing
    await expect(w.getByTestId("ladder-rung")).toHaveCount(2);
    await expect(w.getByTestId("ladder-rung").first()).toHaveAttribute("href", /^\/bets\?sel=bet%3A/);
    await expect(w.getByTestId("ladder-origin")).toHaveCount(0);
    const scrolls = await w.evaluate((el) => [el, ...el.querySelectorAll("*")].filter((e) => (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) && /auto|scroll/.test(getComputedStyle(e).overflow)).length);
    expect(scrolls).toBe(0);
    await expect.poll(async () => (await shapes(page))[0]!.props.scale).toBeGreaterThan(0);
    await page.waitForTimeout(400);
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-widget.png` });

    // a corner drag scales it whole
    const before = (await shapes(page))[0]!.props;
    const at = (await w.boundingBox())!;
    await page.mouse.move(at.x + at.width, at.y + at.height);
    await page.mouse.down();
    await page.mouse.move(at.x + at.width * 0.8, at.y + at.height * 0.8, { steps: 6 });
    await page.mouse.up();
    const after = (await shapes(page))[0]!.props;
    expect(after.scale / before.scale).toBeGreaterThan(0.7);
    expect(after.scale / before.scale).toBeLessThan(0.9);
    expect(after.w / after.h).toBeCloseTo(before.w / before.h, 1);

    await whiteboardSaved(page);
    await page.reload();
    await page.waitForFunction(() => "editor" in window);
    await expect(widgets(page).getByTestId("ladder-row")).toHaveCount(5);
  } finally {
    await real.cleanUp();
  }
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(widgets(page).getByTestId("ladder-message")).toContainText("This ladder was deleted in bettracker.");
});
