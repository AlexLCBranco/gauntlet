import { readFile } from "node:fs/promises";

import { answer, standIn, type Answer } from "./betsStandIn";
import { box, whiteboardSaved } from "./helpers";
import { DAY, feed, GAME, GAME_DB, openGameBoard } from "./rostersStandIn";
import { expect, test, type Locator, type Page } from "./test";

/**
 * GT-91: the "Halftime" page (GT-130: in the list "+ Add a page" opens) on a game's board (Knicks @ Cavaliers, 21 Dec 2026): one page with the halftime lines, this
 * game's bets and two links, made once. bettracker, Hoop Rotations and ESPN are stand-ins; the links are caught.
 */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const LINKS = ["https://hoopsjunkie.io/games/2026-12-21/nyk-vs-cle", `https://www.nba.com/game/nyk-vs-cle-${GAME}/box-score`];
const button = (page: Page) => page.getByTestId("add-page");
const entry = (page: Page) => page.getByTestId("add-page-list").locator('[data-name="Halftime"]');
async function halftime(page: Page) {
  await button(page).click();
  await entry(page).click();
}
const linesBox = (page: Page) => page.getByTestId("lines-widget");
const bets = (page: Page) => page.getByTestId("bets-widget");
const link = (page: Page, i: number) => page.locator(`.tl-shape a[href="${LINKS[i]}"]`);
const pages = (page: Page) => page.evaluate(() => (window as any).editor.getPages().map((p: any) => p.name) as string[]);

function day(): Answer {
  const a = answer(DAY, 3) as Answer & { cards: any[] };
  const note = (text: string) => ({ text, stamp: text });
  ["Knicks @ Cavaliers", "Nuggets @ Bulls", "Knicks @ Cavaliers"].forEach((game, i) => Object.assign(a.cards[i], { game, notes: { of: { kind: "bet", id: String(i) }, pre: note("The Cavs make their 3s at home. ".repeat(4).trim()), post: note("") } }));
  return a;
}

/** The game's board, with the game in its bar; every other site is caught. */
async function open(page: Page) {
  await page.context().route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ json: { date: DAY, games: {}, finals: {}, live: false } }));
  await feed(page);
  const s = await standIn(page, { [DAY]: day() });
  // halftime: 22:40 in São Paulo
  await openGameBoard(page, new Date("2026-12-22T01:40:00Z"));
  await button(page).click();
  await expect(entry(page)).toBeEnabled({ timeout: 30_000 });
  await page.keyboard.press("Escape");
  await expect(entry(page)).toHaveCount(0);
  return s;
}

/** Each stands under the one before it, at the same left edge, the gap between them the same. */
async function stacked(page: Page) {
  const all: Locator[] = [linesBox(page), bets(page), link(page, 0), link(page, 1)];
  await expect
    .poll(async () => {
      const shapes = (await page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => typeof s.meta.column === "number").sort((a: any, b: any) => a.meta.column - b.meta.column).map((s: any) => (window as any).editor.getShapePageBounds(s.id)).map((b: any) => [b.x, b.y, b.h]))) as number[][];
      return shapes.map(([x, y], i) => [x, i ? Math.round(y! - shapes[i - 1]![1]! - shapes[i - 1]![2]!) : y]);
    })
    .toEqual([[228, 60], [228, 16], [228, 16], [228, 16]]);
  // and as drawn (a widget's box follows what it draws a moment later)
  await expect
    .poll(async () => {
      const boxes = await Promise.all(all.map(box));
      return boxes.slice(1).every((b, i) => b.y >= boxes[i]!.y + boxes[i]!.height);
    })
    .toBe(true);
}

test("GT-91: the button makes the page with the lines, the bets and the links, the cursor in the first line; a second press goes to it", async ({ page }) => {
  await open(page);
  await halftime(page);
  await expect(page.getByTestId("lines-type-text")).toBeFocused({ timeout: 20_000 });
  expect(await pages(page)).toEqual(["Page 1", "Halftime"]);
  await expect(page.getByTestId("page-position")).toContainText("2 / 2");
  await expect(page.getByTestId("lines-title")).toHaveText("Halftime lines");
  await expect(bets(page).getByTestId("bet-pre")).toHaveCount(2, { timeout: 20_000 });
  await expect(bets(page)).toContainText("Bet 1");
  await expect(bets(page)).not.toContainText("Bet 2");
  // still there once the bets have come
  await expect(page.getByTestId("lines-type-text")).toBeFocused();
  await expect(link(page, 0)).toHaveText("Box score on Hoops Junkie");
  await expect(link(page, 1)).toHaveText("Game on NBA.com");
  await stacked(page);

  // the list grows: what is under it makes room
  for (const l of ["Knicks 2H +3.5", "Brunson 3+ assists 2H", "Total 2H 108.5"]) {
    await page.keyboard.type(l);
    await page.keyboard.press("Enter");
  }
  await page.mouse.click(1200, 700);
  await expect(page.getByTestId("lines-text")).toHaveText(["Knicks 2H +3.5", "Brunson 3+ assists 2H", "Total 2H 108.5"]);
  await expect(page.getByTestId("lines-at").first()).toHaveText("22:40");
  await stacked(page);

  // the links open the game's pages in a new tab
  for (const [i, url] of LINKS.entries()) {
    await expect(link(page, i)).toHaveAttribute("href", url);
    const [tab] = await Promise.all([page.context().waitForEvent("page"), link(page, i).click()]);
    await tab.waitForLoadState("commit");
    expect(tab.url()).toBe(url);
    await tab.close();
  }
  // nothing of the column is under the menu, the panel that opens on a pick, or the toolbar
  const panel = await box(page.locator(".gk-style-panel"));
  expect((await box(linesBox(page))).x).toBeGreaterThanOrEqual(panel.x + panel.width);
  const bar = await box(page.locator(".gk-toolbar"));
  expect((await box(linesBox(page))).y).toBeGreaterThanOrEqual(bar.y + bar.height);
  await page.screenshot({ path: test.info().outputPath("halftime.png") });

  // from another page the button goes to it: never a second one, nor the typing again
  await page.keyboard.press("Escape");
  await page.evaluate(() => void (window as any).editor.setCurrentPage((window as any).editor.getPages()[0].id));
  await halftime(page);
  await expect(page.getByTestId("page-position")).toContainText("2 / 2");
  expect(await pages(page)).toEqual(["Page 1", "Halftime"]);
  await expect(page.getByTestId("lines-type-text")).toHaveCount(0);
  await whiteboardSaved(page, GAME_DB);
  await page.reload();
  await expect(page.getByTestId("lines-text")).toHaveCount(3, { timeout: 20_000 });
  await expect(page.getByTestId("lines-type-text")).toHaveCount(0);
  await halftime(page);
  expect(await pages(page)).toEqual(["Page 1", "Halftime"]);
});

test("GT-91: a thing moved out of the column stays where it was put; one undo takes the page back; the page is in the backup", async ({ page }) => {
  await open(page);
  await halftime(page);
  await expect(page.getByTestId("lines-type-text")).toBeFocused({ timeout: 20_000 });
  await expect(bets(page).getByTestId("bet-pre")).toHaveCount(2, { timeout: 20_000 });
  await stacked(page);
  await page.keyboard.press("Escape");
  await page.evaluate(() => void (window as any).editor.undo());
  await expect.poll(() => pages(page)).toEqual(["Page 1"]);

  await halftime(page);
  await expect(page.getByTestId("lines-type-text")).toBeFocused({ timeout: 20_000 });
  await expect(bets(page).getByTestId("bet-pre")).toHaveCount(2, { timeout: 20_000 });
  await stacked(page);
  const at = () => page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.meta.column > 0).sort((a: any, b: any) => a.meta.column - b.meta.column).map((s: any) => [Math.round(s.x), Math.round(s.y)]));
  await page.evaluate(() => {
    const e = (window as any).editor;
    const b = e.getCurrentPageShapes().find((s: any) => s.type === "bets-day");
    e.updateShape({ id: b.id, type: b.type, x: 700, y: 60 });
  });
  const before = await at();
  await page.keyboard.type("Knicks 2H +3.5");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Total 2H 108.5");
  await page.mouse.click(1200, 800);
  await expect(page.getByTestId("lines-text")).toHaveCount(2);
  expect(await at()).toEqual(before);

  await whiteboardSaved(page, GAME_DB);
  await page.goto("/backup/");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a backup" }).click()]);
  const file = JSON.parse(await readFile((await download.path())!, "utf-8")) as { indexedDB: { name: string }[] };
  const board = JSON.stringify(file.indexedDB.find((d) => d.name === GAME_DB));
  for (const words of ["Halftime lines", "Knicks 2H +3.5", ...LINKS]) expect(board).toContain(words);
});
