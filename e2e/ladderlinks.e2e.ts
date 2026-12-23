import { ladder, linkedLadder, openBoard, standIn } from "./betsStandIn";
import { openGameBoard } from "./rostersStandIn";
import { useTestFolder } from "./savedDays";
import { expect, test, type BrowserContext, type Locator, type Page } from "./test";

/**
 * GT-104: the Ladder widget's links (its title, a rung, a leg, what started it) open in a new tab, on the whiteboard, a
 * game's board and a saved board; a click on one neither picks nor moves the widget, a drag on its empty space moves it.
 * The links are bettracker's (its BT-170), drawn by its kit: a stand-in here.
 */
test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1600, height: 1000 } });

const w = (page: Page) => page.getByTestId("ladder-widget");
const put = (page: Page, id: string) =>
  page.evaluate((id) => {
    const e = (window as any).editor;
    e.createShape({ id: "shape:ladder", type: "bets-ladder", x: 200, y: 200, props: { ladder: id, name: "To 20k" } });
    e.selectNone();
  }, id);
const state = (page: Page) =>
  page.evaluate(() => {
    const e = (window as any).editor;
    const s = e.getShape("shape:ladder");
    return { x: Math.round(s.x), y: Math.round(s.y), picked: e.getSelectedShapeIds() as string[] };
  });

/** Clicks each link: the right address in a new tab, and the widget as it was, never picked, not even for a moment. */
async function linksOpen(page: Page, context: BrowserContext) {
  await context.route("https://gauntlet-home.vercel.app/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>a game's board</title>" }));
  await expect(w(page).getByTestId("ladder-row")).toHaveCount(3);
  await expect(w(page).getByTestId("ladder-origin")).toHaveText("Started from: AD or Trae dutch · both won");
  await page.waitForTimeout(400);
  const before = await state(page);
  expect(before.picked).toEqual([]);
  await page.evaluate(() => {
    const seen = ((window as any).picks = [] as string[]);
    (window as any).editor.store.listen(() => seen.push(...(window as any).editor.getSelectedShapeIds()));
  });
  const click = async (link: Locator, to: RegExp) => {
    const [tab] = await Promise.all([context.waitForEvent("page"), link.click()]);
    await expect.poll(() => tab.url()).toMatch(to);
    await tab.close();
  };
  await click(w(page).getByTestId("ladder-name"), /\/bets\?sel=rollover%3Al1$/);
  await click(w(page).getByTestId("ladder-from"), /\/bets\?sel=dutch%3Aad$/);
  await click(w(page).getByTestId("ladder-rung").nth(1), /\/bets\?sel=bet%3Al1-2$/);
  await click(w(page).getByTestId("ladder-leg"), /^https:\/\/gauntlet-home\.vercel\.app\/\?game=0022600001$/);
  expect(await state(page)).toEqual(before);
  expect(await page.evaluate(() => (window as any).picks)).toEqual([]);
}

test("on the whiteboard every link opens in a new tab and leaves the widget alone; a drag on empty space, or on a link, moves it; no record, no line", async ({ page, context }) => {
  const s = await standIn(page);
  s.ladders = { l1: linkedLadder("l1", "To 20k"), old: ladder("old", "To 20k") };
  await openBoard(page);
  await put(page, "l1");
  await linksOpen(page, context);

  const drag = async (x: number, y: number) => {
    const from = await state(page);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 90, y + 60, { steps: 8 });
    await page.mouse.up();
    const to = await state(page);
    expect([to.x - from.x, to.y - from.y]).toEqual([90, 60]);
    await page.evaluate(() => void (window as any).editor.selectNone());
  };
  const row = (await w(page).getByTestId("ladder-row").first().boundingBox())!;
  await drag(row.x + row.width / 2, row.y + row.height / 2);
  const link = (await w(page).getByTestId("ladder-rung").first().boundingBox())!;
  await drag(link.x + 10, link.y + link.height / 2);
  expect(context.pages()).toHaveLength(1);

  await page.evaluate(() => void (window as any).editor.updateShape({ id: "shape:ladder", type: "bets-ladder", props: { ladder: "old" } }));
  await expect(w(page)).toHaveAttribute("data-ladder", "old");
  await expect(w(page).getByTestId("ladder-row")).toHaveCount(2);
  await expect(w(page).getByTestId("ladder-origin")).toHaveCount(0);
});

test("on a game's board the links open too", async ({ page, context }) => {
  const s = await standIn(page);
  s.ladders = { l1: linkedLadder("l1", "To 20k") };
  await openGameBoard(page);
  await put(page, "l1");
  await linksOpen(page, context);
});

test("on a saved board the links open too", async ({ page, context }) => {
  const s = await standIn(page);
  s.ladders = { l1: linkedLadder("l1", "To 20k") };
  await openBoard(page);
  await useTestFolder(page);
  await put(page, "l1");
  await expect(w(page).getByTestId("ladder-row")).toHaveCount(3);
  const id = await page.evaluate(async () => {
    await (window as any).gauntletLibrary.saveNow();
    return (window as any).editor.getCurrentPageId() as string;
  });
  await page.goto(`/library/?open=${id.replace(/^page:/, "")}.json`);
  await expect(page.getByTestId("saved-board-view")).toHaveAttribute("data-ready", "true", { timeout: 30_000 });
  await linksOpen(page, context);
});
