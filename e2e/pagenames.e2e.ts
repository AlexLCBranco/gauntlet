import { answer, standIn } from "./betsStandIn";
import { box, whiteboardSaved } from "./helpers";
import { DAY, feed, GAME_DB, openGameBoard } from "./rostersStandIn";
import { expect, test, type Page } from "./test";

/**
 * GT-130: on a game's board "+ Add a page" offers the names of the parts of a game, and a page made earlier can take one
 * of them from its menu. bettracker, Hoop Rotations and ESPN are stand-ins.
 */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const NAMES = ["Pregame", "1H live", "Halftime", "3Q live", "4Q", "4Q live"];
const list = (page: Page) => page.getByTestId("add-page-list");
const entry = (page: Page, name: string) => list(page).locator(`[data-name="${name}"]`);
const pages = (page: Page) => page.evaluate(() => (window as any).editor.getPages().map((p: any) => p.name) as string[]);
const current = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPage().name as string);
const types = (page: Page) => page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).filter((s) => typeof s.meta.column === "number").map((s) => s.type as string).sort());
const undo = (page: Page) => page.evaluate(() => void (window as any).editor.undo());

async function open(page: Page) {
  await page.context().route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ json: { date: DAY, games: {}, finals: {}, live: false } }));
  await feed(page);
  await standIn(page, { [DAY]: answer(DAY, 1) });
  await openGameBoard(page);
}
async function add(page: Page, name: string) {
  await page.getByTestId("add-page").click();
  await expect(entry(page, name)).toBeEnabled({ timeout: 30_000 });
  await entry(page, name).click();
  await expect(list(page)).toHaveCount(0);
}
/** The menu of the page called `name`, in the page list. */
async function menu(page: Page, name: string) {
  await page.getByTestId("page-position").click();
  await page.getByTestId("page-menu.item").filter({ hasText: new RegExp(`^${name}$`) }).getByTestId("page-menu.item-submenu").click();
  await expect(page.getByTestId("page-rename-to")).toBeVisible();
}
const closeList = async (page: Page) => {
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("page-menu.list")).toHaveCount(0);
};

test("GT-130: each name makes its page, in the order they are made; a used name goes to its page", async ({ page }) => {
  await open(page);
  await page.getByTestId("add-page").click();
  await expect(list(page).getByRole("menuitem")).toHaveCount(7);
  expect(await list(page).getByRole("menuitem").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.name))).toEqual([...NAMES, ""]);
  const [l, b] = [await box(list(page)), await box(page.getByTestId("add-page"))];
  expect([l.x >= 0, l.x + l.width <= 1600, l.y + l.height <= b.y]).toEqual([true, true, true]);
  await page.screenshot({ path: test.info().outputPath("names.png") });
  // a press beside it closes it and makes nothing
  await page.mouse.click(900, 500);
  await expect(list(page)).toHaveCount(0);
  expect(await pages(page)).toEqual(["Page 1"]);

  // not sorted: the last part first
  const order = ["4Q live", "Pregame", "1H live", "Halftime", "3Q live", "4Q"];
  for (const [i, name] of order.entries()) {
    await add(page, name);
    expect([await current(page), await pages(page)]).toEqual([name, ["Page 1", ...order.slice(0, i + 1)]]);
    expect(await types(page)).toEqual(name === "Halftime" ? ["bets-day", "lines", "text", "text"] : []);
  }
  await page.getByTestId("add-page").click();
  await expect(list(page).locator("[data-used]")).toHaveCount(6);
  await entry(page, "Pregame").click();
  expect(await current(page)).toBe("Pregame");
  await add(page, "Halftime");
  expect(await current(page)).toBe("Halftime");
  expect(await pages(page)).toHaveLength(7);
  await add(page, "");
  expect((await pages(page)).at(-1)).toBe("Page 8");
  // one undo takes one page back
  await undo(page);
  expect(await pages(page)).toEqual(["Page 1", ...order]);
});

test("GT-130: an old page takes a name from its menu; one called Halftime gets the widgets when asked, clear of what is on it", async ({ page }) => {
  await open(page);
  await add(page, "");
  await page.evaluate(() => void (window as any).editor.createShape({ type: "geo", x: 240, y: 80, props: { w: 300, h: 120 } }));
  await menu(page, "Page 2");
  await expect(page.getByTestId("add-halftime-widgets")).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath("rename.png") });
  await page.getByTestId("page-rename-to").locator('[data-name="Halftime"]').click();
  expect(await pages(page)).toEqual(["Page 1", "Halftime"]);
  expect(await types(page)).toEqual([]);
  await closeList(page);

  // another page cannot take the same name
  await menu(page, "Page 1");
  await expect(page.getByTestId("page-rename-to").locator('[data-name="Halftime"]')).toBeDisabled();
  await page.getByTestId("page-rename-to").locator('[data-name="Pregame"]').click();
  expect(await pages(page)).toEqual(["Pregame", "Halftime"]);
  await closeList(page);

  await menu(page, "Halftime");
  await expect(page.getByTestId("add-halftime-widgets")).toBeEnabled();
  await page.getByTestId("add-halftime-widgets").click();
  await expect.poll(() => types(page)).toEqual(["bets-day", "lines", "text", "text"]);
  expect(await pages(page)).toEqual(["Pregame", "Halftime"]);
  const clear = await page.evaluate(() => {
    const e = (window as any).editor;
    const [mine, ...rest] = [...e.getCurrentPageShapes()].sort((a: any) => (a.type === "geo" ? -1 : 1)).map((s: any) => e.getShapePageBounds(s.id));
    return rest.every((b: any) => !b.collides(mine));
  });
  expect(clear).toBe(true);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("page-menu.list")).toHaveCount(0);
  await menu(page, "Halftime");
  await expect(page.getByTestId("add-halftime-widgets")).toHaveCount(0);

  await page.keyboard.press("Escape");
  await whiteboardSaved(page, GAME_DB);
  await page.reload();
  await expect.poll(() => pages(page).catch(() => [])).toEqual(["Pregame", "Halftime"]);
});

test("GT-130: the main whiteboard has no list of names", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("page-position")).toBeVisible();
  await expect(page.getByTestId("add-page")).toHaveCount(0);
  await page.getByTestId("page-position").click();
  await page.getByTestId("page-menu.item-submenu").first().click();
  await expect(page.getByTestId("page-menu.rename")).toBeVisible();
  await expect(page.getByTestId("page-rename-to")).toHaveCount(0);
});
