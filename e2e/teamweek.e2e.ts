import { box } from "./helpers";
import { BEFORE, DAY, feed, GAME, openGameBoard } from "./rostersStandIn";
import { openNewest, useTestFolder } from "./savedDays";
import { expect, test, type Locator, type Page } from "./test";

/**
 * GT-110: hovering a team's logo shows that team's seven games around this one (calendarkit CK-170): in the bar on top of
 * a game board, on a Slate of any size and on a saved board. GT-133: its name, and the space after it, show nothing.
 * The game is the real Knicks @ Cavaliers of 21 December 2026, in the local calendarkit's own schedule.
 */

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1920, height: 950 } });
test.setTimeout(120_000);

const pop = (page: Page) => page.getByTestId("slate-popups").getByTestId("around-popup");
const games = (page: Page) => pop(page).getByTestId("around-game");
const name = (root: Locator, side: "away" | "home") => root.locator(`[data-game-id="${GAME}"] .ck-slate-row[data-side="${side}"] .ck-slate-name`);
const logo = (root: Locator, side: "away" | "home") => root.locator(`[data-game-id="${GAME}"] .ck-slate-row[data-side="${side}"] .ck-logo-backing`);

async function hover(page: Page, l: Locator) {
  const b = await box(l);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
}

/** The strip is open with its seven games, this game the fourth, whole inside the window. */
async function sevenGames(page: Page) {
  await expect(games(page)).toHaveCount(7);
  await expect(games(page).nth(3)).toHaveAttribute("data-current", "true");
  await expect(games(page).nth(3)).toHaveAttribute("data-game-id", GAME);
  await expect(pop(page).locator("[data-current]")).toHaveCount(1);
  const win = page.viewportSize()!;
  const b = await box(pop(page));
  expect(b.x >= 0 && b.y >= 0 && b.x + b.width <= win.width && b.y + b.height <= win.height, JSON.stringify(b)).toBe(true);
  return b;
}

/** GT-133: a team's name, and the space between it and the record, open nothing; from the logo onto the name the strip closes. */
async function onlyTheLogo(page: Page, root: Locator) {
  for (const side of ["away", "home"] as const) {
    const n = await box(name(root, side));
    const rec = await box(root.locator(`[data-game-id="${GAME}"] .ck-slate-row[data-side="${side}"] .ck-slate-rec`));
    const y = n.y + n.height / 2;
    const spots = { "the name": n.x + n.width / 2, "the name's first letter": n.x + 2, "the space after the name": (n.x + n.width + rec.x) / 2 };
    for (const [what, x] of Object.entries(spots)) {
      await page.mouse.move(960, 5);
      await expect(pop(page)).toHaveCount(0);
      // straight onto it, not over the logo
      await page.mouse.move(x, y);
      await page.waitForTimeout(400);
      await expect(pop(page), `${side}: ${what}`).toHaveCount(0);
    }
    await hover(page, logo(root, side));
    await sevenGames(page);
    await page.mouse.move(n.x + n.width / 2, y, { steps: 4 });
    await expect(pop(page), `${side}: from the logo onto the name`).toHaveCount(0);
  }
}

/** A Slate of that night, drawn at `scale` with its top-left at `x`, `y`. */
async function addSlate(page: Page, scale: number, x: number, y: number, hideScores = false) {
  await page.evaluate(
    ({ date, scale, x, y, hideScores }) => {
      const e = (window as any).editor;
      const p = e.screenToPage({ x, y });
      e.createShape({ id: "shape:s", type: "calendarkit-slate", x: p.x, y: p.y, props: { date, scale, hideNotes: true, hideScores }, meta: { corner: true } });
      e.selectNone();
    },
    { date: DAY, scale, x, y, hideScores },
  );
  const slate = page.locator('[id="shape:s"] [data-testid="slate-widget"]');
  await expect(slate).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect(name(slate, "away")).toBeVisible();
  return slate;
}

async function openMain(page: Page) {
  await page.clock.install({ time: BEFORE });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

test("GT-110: a team's logo in the game bar: its seven games, this one in the middle; the bar stays readable", async ({ page }, info) => {
  await feed(page);
  await openGameBoard(page);
  const bar = page.getByTestId("game-bar-card");
  await expect(name(bar, "away")).toBeVisible({ timeout: 30_000 });
  for (const side of ["away", "home"] as const) {
    await hover(page, logo(bar, side));
    const b = await sevenGames(page);
    await page.screenshot({ path: info.outputPath(`bar-${side}.png`) });
    const other = await box(name(bar, side === "away" ? "home" : "away"));
    expect(b.y >= other.y + other.height || b.y + b.height <= other.y, "the other team is not covered").toBe(true);
    // into the strip: it stays, and a game is a link
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
    await page.waitForTimeout(300);
    await expect(games(page)).toHaveCount(7);
    await expect(games(page).nth(3)).toHaveAttribute("data-game-id", GAME);
    await expect(games(page).first().locator("a[href]")).toHaveAttribute("href", /^https:\/\/hoopsjunkie\.io\//);
    await page.mouse.move(900, 800, { steps: 4 });
    await expect(pop(page)).toHaveCount(0);
  }

  // a hidden score is not told by the strip; the other games keep theirs
  const score = games(page).nth(3).locator("[data-score]");
  await hover(page, logo(bar, "away"));
  await expect(score).toBeVisible();
  await page.mouse.move(900, 800, { steps: 4 });
  await page.getByTestId("game-bar-scores").click();
  await hover(page, logo(bar, "away"));
  await sevenGames(page);
  await expect(score).toBeHidden();
  await expect(games(page).nth(2).locator("[data-score]")).toBeVisible();
});

test("GT-110: the same on a Slate at 60 %, drawn at 60 %, also at the window's edges", async ({ page }, info) => {
  await openMain(page);
  const slate = await addSlate(page, 0.6, 300, 200);
  await hover(page, logo(slate, "away"));
  await sevenGames(page);
  const drawn = await pop(page).evaluate((p) => p.getBoundingClientRect().width / (p as HTMLElement).offsetWidth);
  expect(drawn).toBeCloseTo(0.6, 2);
  await page.screenshot({ path: info.outputPath("slate.png") });

  // that card against each corner of the window
  const card = slate.locator(`.ck-slate-card[data-game-id="${GAME}"]`);
  for (const [right, bottom] of [[false, false], [true, false], [false, true], [true, true]] as const) {
    await page.mouse.move(960, 5);
    await expect(pop(page)).toHaveCount(0);
    const [c, w] = [await box(card), await box(slate)];
    const at = { x: w.x + (right ? 1915 - c.x - c.width : 5 - c.x), y: w.y + (bottom ? 945 - c.y - c.height : 5 - c.y) };
    await page.evaluate((at) => {
      const e = (window as any).editor;
      const p = e.screenToPage(at);
      e.updateShape({ id: "shape:s", type: "calendarkit-slate", x: p.x, y: p.y });
    }, at);
    // the whiteboard's own buttons can lie over a corner: the page is told of the pointer directly
    await logo(slate, "home").dispatchEvent("mouseover");
    await sevenGames(page);
    await logo(slate, "home").dispatchEvent("mouseout", { relatedTarget: null });
  }
});

test("GT-110: a Slate that hides its scores does not tell this game's score in the strip", async ({ page }) => {
  await openMain(page);
  const slate = await addSlate(page, 0.8, 300, 200, true);
  await hover(page, logo(slate, "away"));
  await sevenGames(page);
  await expect(games(page).nth(3).locator("[data-score]")).toBeHidden();
  await expect(games(page).nth(2).locator("[data-score]")).toBeVisible();
  await page.mouse.move(1900, 900);
  await slate.locator(`[data-testid="show-score"][data-game="nba:${GAME}"]`).click();
  await hover(page, logo(slate, "away"));
  await expect(games(page).nth(3).locator("[data-score]")).toBeVisible();
});

test("GT-110: the same on a saved board", async ({ page }) => {
  await openMain(page);
  await page.waitForFunction(() => "gauntletLibrary" in window);
  await useTestFolder(page);
  await addSlate(page, 0.8, 300, 200);
  await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
  await openNewest(page);
  const slate = page.locator("[data-testid=slate-widget]");
  await expect(name(slate, "away")).toBeVisible({ timeout: 30_000 });
  await hover(page, logo(slate, "away"));
  await sevenGames(page);
});

test("GT-133: only the logo opens the strip, in the game bar", async ({ page }) => {
  await feed(page);
  await openGameBoard(page);
  const bar = page.getByTestId("game-bar-card");
  await expect(name(bar, "away")).toBeVisible({ timeout: 30_000 });
  await onlyTheLogo(page, bar);
});

test("GT-133: only the logo opens the strip, on an NBA Slate at 100 % and 60 %", async ({ page }) => {
  await openMain(page);
  const slate = await addSlate(page, 1, 300, 200);
  await onlyTheLogo(page, slate);
  await page.evaluate(() => (window as any).editor.deleteShapes(["shape:s"]));
  await onlyTheLogo(page, await addSlate(page, 0.6, 300, 200));
});

test("GT-133: only the logo opens the strip, on an NBA + Football Slate", async ({ page }) => {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await openMain(page);
  await page.evaluate((date) => {
    const e = (window as any).editor;
    const p = e.screenToPage({ x: 300, y: 200 });
    e.createShape({ id: "shape:mix", type: "sport-slate", x: p.x, y: p.y, props: { date, sports: "nba+football" }, meta: { corner: true } });
    e.selectNone();
  }, DAY);
  const mix = page.locator('[id="shape:mix"] [data-testid="sport-slate-widget"]');
  await expect(mix).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect(name(mix, "away")).toBeVisible();
  await onlyTheLogo(page, mix);
});
