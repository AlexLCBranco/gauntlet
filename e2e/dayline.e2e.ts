import { whiteboardSaved } from "./helpers";
import { useTestFolder } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * GT-163: the line of links on top of a day's boards ("Tue 15 Dec › NBA › Spurs @ Cavaliers"; src/pages/dayLine.ts), and a
 * day's boards that go to the Library, and come back, together.
 */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const line = (page: Page) => page.getByTestId("day-line");
const go = (page: Page, words: string) => line(page).getByRole("button", { name: words, exact: true }).click();
const names = (page: Page) => page.evaluate(() => ((window as any).editor.getPages() as any[]).map((p) => p.name as string));
const now = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPage().name as string);

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window && "gauntletLibrary" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}
/** "Before", a page with no day, then a page a day; shows the first of them. */
const dayPages = (page: Page, days: readonly string[]) =>
  page.evaluate((days) => {
    const e = (window as any).editor;
    e.updatePage({ id: e.getCurrentPageId(), name: "Before", meta: { ...e.getCurrentPage().meta, made: "2026-12-01" } });
    days.forEach((day, i) => e.createPage({ id: `page:day-${i}`, name: `Board ${i + 1}`, meta: { day } }));
    e.setCurrentPage("page:day-0");
  }, days);
/** Game boards of 15 December, as the list has them (their own whiteboards are made when they open). */
const gameBoards = (page: Page, ids: Record<string, { away: string; home: string }>) =>
  page.evaluate((ids) => {
    const all = Object.fromEntries(Object.entries(ids).map(([id, g], i) => [id, { ...g, day: "2026-12-15", made: i + 1 }]));
    const newValue = JSON.stringify(all);
    localStorage.setItem("gauntlet:game-boards", newValue);
    window.dispatchEvent(new StorageEvent("storage", { key: "gauntlet:game-boards", newValue }));
  }, ids);

test("GT-163: hop from the day to NBA, to a game, and back by the line", async ({ page }) => {
  test.setTimeout(90_000);
  await open(page);
  // a page with no day has no line
  await expect(line(page)).toHaveCount(0);
  await dayPages(page, ["2026-12-15", "2026-12-16"]);
  await expect(line(page)).toHaveText("Tue 15 Dec");
  await page.getByTestId("day-sport-nba").click({ timeout: 20_000 });
  await expect(line(page)).toHaveText("Tue 15 Dec›NBA");
  // beside the toolbar: over no Slate
  const [l, bar] = [(await line(page).boundingBox())!, (await page.locator(".gk-toolbar").boundingBox())!];
  expect(l.x).toBeGreaterThanOrEqual(bar.x + bar.width);
  expect(l.y + l.height).toBeLessThanOrEqual(bar.y + bar.height + 1);

  const card = page.locator(".ck-slate-card").first();
  await expect(card).toBeVisible({ timeout: 20_000 });
  await whiteboardSaved(page);
  await card.hover();
  await page.getByTestId("game-board-button").click();
  const title = page.getByTestId("game-strip-title");
  await expect(title).toBeVisible({ timeout: 20_000 });
  const teams = (await title.textContent())!;
  await expect(page.getByTestId("game-bar-line")).toHaveText(new RegExp(`^Tue 15 Dec›NBA›${teams}`));
  await page.screenshot({ path: test.info().outputPath("game.png") });
  expect((await page.getByTestId("game-strip").boundingBox())!.height).toBe(72);

  await page.getByTestId("game-strip-sport").click();
  await page.waitForFunction(() => "gauntletLibrary" in window);
  expect(await now(page)).toBe("Tue 15 Dec · NBA");
  expect(new URL(page.url()).search).toBe("");
  await expect(line(page)).toHaveText(`Tue 15 Dec›NBA›${teams}`);
  await page.screenshot({ path: test.info().outputPath("nba.png") });
  await line(page).getByRole("link", { name: teams }).click();
  await expect(title).toHaveText(teams, { timeout: 20_000 });
  // the day itself, though the tab was on its NBA board
  await page.getByTestId("game-strip-day").click();
  await page.waitForFunction(() => "gauntletLibrary" in window);
  expect(await now(page)).toBe("Board 1");
  // the game hangs under NBA, not under the day too
  await expect(line(page)).toHaveText("Tue 15 Dec›NBA");
  await go(page, "NBA");
  expect(await now(page)).toBe("Tue 15 Dec · NBA");
  await go(page, "Tue 15 Dec");
  expect(await now(page)).toBe("Board 1");
  // the keys are still the whiteboard's
  await page.keyboard.press("PageDown");
  expect(await now(page)).toBe("Tue 15 Dec · NBA");
});

test("GT-163: a game with no sport board is straight under the day; more games are a list; Extras is in the line; another day has only its own", async ({ page }) => {
  await open(page);
  await dayPages(page, ["2026-12-15", "2026-12-16"]);
  await gameBoards(page, { "0022600901": { away: "Spurs", home: "Cavaliers" }, "0022600902": { away: "Nuggets", home: "Blazers" } });
  await page.getByTestId("day-extras").click();
  await expect(line(page)).toHaveText("Tue 15 Dec›Extras");
  await go(page, "Tue 15 Dec");
  await expect(line(page)).toHaveText("Tue 15 Dec›Extras2 game boards ▾");
  await page.getByTestId("day-line-games").click();
  await expect(page.getByTestId("day-line-game")).toHaveText(["Nuggets @ Blazers", "Spurs @ Cavaliers"]);
  await page.screenshot({ path: test.info().outputPath("list.png") });
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("day-line-game")).toHaveCount(0);
  await page.getByTestId("day-line-games").click();
  await page.getByTestId("day-line-game").last().click();
  await expect(page.getByTestId("game-bar-line")).toHaveText(/^Tue 15 Dec›‹Spurs @ Cavaliers›/, { timeout: 20_000 });
  await expect(page.getByTestId("game-strip-sport")).toHaveCount(0);
  await page.getByTestId("game-strip-day").click();
  await page.waitForFunction(() => "gauntletLibrary" in window);
  expect(await now(page)).toBe("Board 1");
  await page.evaluate(() => void (window as any).editor.setCurrentPage("page:day-1"));
  await expect(line(page)).toHaveText("Wed 16 Dec");
});

// narrower, it folds to a button: e2e/narrow.e2e.ts (GT-166)
for (const width of [1280])
  test(`GT-163: a window ${width} wide: the whole line is in sight and clear of the toolbar`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    await dayPages(page, ["2026-12-15"]);
    await gameBoards(page, { "m-901": { away: "Chelsea", home: "Arsenal" }, "m-902": { away: "Spurs", home: "Leeds" } });
    await page.getByTestId("day-sport-nba").click({ timeout: 20_000 });
    await go(page, "Tue 15 Dec");
    await page.getByTestId("day-extras").click();
    await go(page, "Tue 15 Dec");
    await expect(line(page)).toContainText("NBAExtras2 game boards");
    const [l, bar] = [(await line(page).boundingBox())!, (await page.locator(".gk-toolbar").boundingBox())!];
    expect(l.x).toBeGreaterThanOrEqual(0);
    expect(l.x + l.width).toBeLessThanOrEqual(width);
    expect(l.x >= bar.x + bar.width || l.y >= bar.y + bar.height).toBe(true);
    await page.screenshot({ path: test.info().outputPath(`w${width}.png`) });
  });

test("GT-163: a copied picture has no line", async ({ page }) => {
  await open(page);
  await dayPages(page, ["2026-12-15"]);
  await expect(line(page)).toBeVisible();
  const svg = await page.evaluate(async () => {
    const e = (window as any).editor;
    e.createShape({ type: "geo", x: 100, y: 100, props: { w: 100, h: 100 } });
    return (await e.getSvgString([...e.getCurrentPageShapeIds()])).svg as string;
  });
  expect(svg).toContain("<svg");
  expect(svg).not.toContain("15 Dec");
});

test("GT-163: a day goes to the Library with its sport board and Extras, and all come back together; Undo takes all out", async ({ page, context }) => {
  test.setTimeout(150_000);
  await open(page);
  await useTestFolder(page);
  await dayPages(page, ["2026-12-15", "2026-12-16"]);
  await page.getByTestId("day-sport-nba").click({ timeout: 20_000 });
  await go(page, "Tue 15 Dec");
  await page.getByTestId("day-extras").click();
  await go(page, "Tue 15 Dec");
  const whole = await names(page);
  expect(whole).toEqual(["Before", "Board 1", "Tue 15 Dec · Extras", "Tue 15 Dec · NBA", "Board 2"]);
  await page.getByTestId("main-menu.button").click();
  await page.getByTestId("main-menu.move-page").click();
  await expect.poll(() => names(page), { timeout: 40_000 }).toEqual(["Before", "Board 2"]);
  await expect(page.getByTestId("day-link-note")).toContainText('"Board 1", "Tue 15 Dec · Extras" and "Tue 15 Dec · NBA" moved to the Library.');

  // sent back from any one of them
  const lib = await context.newPage();
  await lib.goto("/library/");
  await lib.getByRole("button", { name: /NBA$/ }).click();
  await lib.getByTestId("saved-board-send").click({ timeout: 20_000 });
  await expect(lib.getByTestId("saved-board-sent")).toContainText("It is in the whiteboard now, with 2 more boards of its day.");
  await expect.poll(() => names(page), { timeout: 20_000 }).toEqual(whole);
  await expect(page.getByTestId("day-link-note")).toContainText('"Tue 15 Dec · NBA" is back in the whiteboard.');
  await page.evaluate(() => { const e = (window as any).editor; e.setCurrentPage(e.getPages()[1].id); });
  await expect(line(page)).toHaveText("Tue 15 Dec›NBAExtras");

  await lib.getByTestId("saved-board-send-undo").click();
  await expect.poll(() => names(page), { timeout: 20_000 }).toEqual(["Before", "Board 2"]);
  await expect(lib.getByTestId("saved-board-send-undone")).toBeVisible();
});
