import { expect, test, type Locator, type Page } from "./test";

import { answer, standIn, type Answer } from "./betsStandIn";
import { box, whiteboardSaved } from "./helpers";

/**
 * GT-72: on a game's own board the game is a fixed bar on top of every page, not a card on page 1: it can't be picked
 * or moved, the page starts under it, and everything of the Slate's card works in it (chips, pop-ups, notes, hidden
 * scores), with links to both teams' calendars and to "Both schedules". A board made before loses its card and keeps
 * everything else where it was.
 */

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1600, height: 900 } });

type Team = { teamId: number; teamTricode: string };
type RawGame = { gameId: string; gameStatus: number; gameDateEst: string; awayTeam: Team; homeTeam: Team };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
const dayOf = (g: RawGame) => g.gameDateEst.slice(0, 10);
const gameDb = (id: string) => `TLDRAW_DOCUMENT_v2gauntlet-game-${id}`;

/** A finished regular-season game some weeks into the season (it has a score, records, streaks). */
async function aGame(page: Page) {
  await page.context().route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }));
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const all = raw.leagueSchedule.gameDates.flatMap((d) => d.games).filter((g) => g.gameId.startsWith("002") && g.gameStatus === 3);
  const g = all.at(-5)!;
  expect(g, "a finished game").toBeTruthy();
  await page.route("**/calendar/api/odds**", (r) =>
    r.fulfill({ json: { date: new URL(r.request().url()).searchParams.get("date"), games: { [`${g.awayTeam.teamTricode}@${g.homeTeam.teamTricode}`]: { away: 2.15, home: 1.72, provider: "Test" } }, finals: {}, live: false } }),
  );
  return g;
}

/** The game's board, opened with its line already in the list (as after a click on "Board"). */
async function openBoard(page: Page, g: RawGame, more: object = {}) {
  await page.goto("/library/");
  await page.evaluate(([id, line]) => localStorage.setItem("gauntlet:game-boards", JSON.stringify({ [id as string]: line })), [g.gameId, { away: "Aways", home: "Homes", day: dayOf(g), made: 1, ...more }] as const);
  await page.goto(`/?game=${g.gameId}`);
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await expect(card(page)).toBeVisible({ timeout: 30_000 });
}

const bar = (page: Page) => page.getByTestId("game-strip");
const card = (page: Page) => page.getByTestId("game-bar-card").locator(".ck-slate-card[data-game-id]");
const pops = (page: Page) => page.getByTestId("slate-popups");
const picked = (page: Page) => page.evaluate(() => (window as any).editor.getSelectedShapeIds().length as number);
const shapes = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().map((s: any) => [s.id, s.type, s.x, s.y]).sort() as [string, string, number, number][]);

async function clickAt(page: Page, l: Locator) {
  const b = await box(l);
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
}

/** A click on `l` opens a new tab: its address. */
async function tabOf(page: Page, l: Locator) {
  const [tab] = await Promise.all([page.context().waitForEvent("page"), clickAt(page, l)]);
  await tab.waitForLoadState("commit");
  const url = new URL(tab.url());
  await tab.close();
  return url;
}

test("GT-72: the bar is on every page, can't be picked or moved, and the page starts under it", async ({ page }) => {
  const g = await aGame(page);
  await openBoard(page, g);
  // no card on the page: nothing is put there
  expect(await shapes(page)).toEqual([]);
  const b = await box(bar(page));
  expect([b.x, b.y, b.width]).toEqual([0, 0, 1600]);
  expect(b.height).toBeLessThanOrEqual(80);
  const sheet = await page.evaluate(() => (window as any).editor.getViewportScreenBounds());
  expect(sheet.y).toBe(b.height);

  // picked by nothing: Ctrl+A, a click, a drag; the Delete key leaves it
  const name = card(page).locator(".ck-slate-status");
  await name.click();
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Delete");
  expect(await picked(page)).toBe(0);
  const from = await box(name);
  await page.mouse.move(from.x + 5, from.y + 5);
  await page.mouse.down();
  await page.mouse.move(600, 500, { steps: 6 });
  await page.mouse.up();
  expect(await box(bar(page))).toEqual(b);
  expect(await shapes(page)).toEqual([]);

  // a drawing made right under the bar starts at the page's top edge, below the bar
  await page.evaluate(() => void (window as any).editor.setCurrentTool("geo"));
  await page.mouse.move(300, b.height + 2);
  await page.mouse.down();
  await page.mouse.move(420, b.height + 90, { steps: 6 });
  await page.mouse.up();
  const drawn = await shapes(page);
  expect(drawn.map((s) => s[1])).toEqual(["geo"]);
  expect(drawn[0]![3]).toBeGreaterThanOrEqual(0);
  expect(drawn[0]![3]).toBeLessThanOrEqual(4);

  // the same bar on a second page
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByTestId("page-position")).toContainText("2 / 2");
  expect(await box(bar(page))).toEqual(b);
  await expect(card(page)).toBeVisible();
});

test("GT-72: everything of the game's card works in the bar: odds, pop-ups, notes, the score, the links", async ({ page }) => {
  test.setTimeout(120_000);
  const g = await aGame(page);
  await openBoard(page, g);
  await expect(card(page)).toHaveAttribute("data-game-id", g.gameId);
  await expect(card(page).getByTestId("slate-odds")).toHaveText(["2.15", "1.72"]);
  // the Slate's own top line is not there, but for "Underdog"
  await expect(bar(page).locator(".ck-slate-underdog")).toBeVisible();
  expect(await page.getByTestId("game-bar-card").innerText()).not.toMatch(/SLATE/i);
  // nothing lies over anything: the parts of the bar, left to right
  const parts = await page.evaluate(() =>
    [".gs-bar-where", ".ck-slate-info", ".ck-gnote", ".ck-gnote-head", ".ck-marks", ".ck-slate-underdog", ".gs-bar-links"].map((s) => document.querySelector(`.gs-game-bar ${s}`)!.getBoundingClientRect()).map((r) => [r.left, r.right, r.top, r.bottom]),
  );
  for (let i = 1; i < parts.length; i++) expect(parts[i]![0], `part ${i}`).toBeGreaterThanOrEqual(parts[i - 1]![1]! - 1);
  for (const p of parts) expect(p[2]! >= 0 && p[3]! <= 72).toBe(true);

  // pop-ups: on hover, kept by a click, closed by a press elsewhere; nothing on the page is picked
  for (const chip of ["[data-streak]", "[data-series-game]", "[data-game-links]"]) {
    const l = card(page).locator(chip).first();
    await l.hover();
    await expect(pops(page).locator(".ck-series-pop, .ck-tooltip").first(), chip).toBeVisible();
    await clickAt(page, l);
    await page.mouse.move(800, 700, { steps: 4 });
    await page.waitForTimeout(400);
    const pop = pops(page).locator("[data-pinned]").first();
    await expect(pop, `${chip} stays open`).toBeVisible();
    const p = await box(pop);
    expect(p.y >= 0 && p.x >= 0 && p.x + p.width <= 1600, "inside the window").toBe(true);
    await page.mouse.click(800, 800);
    await expect(pops(page).locator("[data-pinned]"), `${chip} closes`).toHaveCount(0);
  }

  // the note: typed in the bar, kept; a long one scrolls inside it and the bar stays as it is
  const high = (await box(bar(page))).height;
  await card(page).getByTestId("note").click();
  await page.keyboard.type("Bench is thin");
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.type(`line ${i}`);
  }
  await page.mouse.click(800, 800);
  expect((await box(bar(page))).height).toBe(high);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("ck:notes:v1"))).toContain("Bench is thin");
  const camera = () => page.evaluate(() => JSON.stringify((window as any).editor.getCamera()));
  const cam = await camera();
  const n = await box(card(page).getByTestId("note"));
  await page.mouse.move(n.x + n.width / 2, n.y + n.height / 2);
  const top = () => page.evaluate(() => Math.max(...[...document.querySelectorAll(".gs-game-bar .ck-gnote, .gs-game-bar .ck-gnote *")].map((e) => e.scrollTop)));
  await page.mouse.wheel(0, -2000);
  await expect.poll(top).toBe(0);
  await page.mouse.wheel(0, 60);
  await expect.poll(top).toBeGreaterThan(0);
  expect(await camera()).toBe(cam);
  await page.reload();
  await expect(card(page).getByTestId("note")).toContainText("Bench is thin", { timeout: 30_000 });
  // PRE / LIVE / POST: the switch shows another note
  await card(page).getByTestId("note-switch").click();
  await expect(card(page).getByTestId("note")).not.toContainText("Bench is thin");

  // the links, each in a new tab
  for (const [id, team] of [["game-bar-away", g.awayTeam], ["game-bar-home", g.homeTeam]] as const) {
    const u = await tabOf(page, page.getByTestId(id));
    expect(u.pathname).toBe("/calendar/");
    const name = card(page).locator(`.ck-slate-row[data-side="${id.slice(9)}"] .ck-slate-name`);
    expect((await tabOf(page, name)).href, `${team.teamTricode}: the team's name goes to the same page`).toBe(u.href);
  }
  for (const l of [page.getByTestId("game-bar-both"), card(page).locator('.ck-slate-row[data-side="home"] .ck-slate-at')]) {
    const u = await tabOf(page, l);
    expect([u.searchParams.get("view"), u.searchParams.get("game")]).toEqual(["matchup", g.gameId]);
  }

  // the score: hidden and shown again, kept after a reload
  const score = card(page).locator(".ck-slate-score").first();
  await expect(score).toBeVisible();
  await page.getByTestId("game-bar-scores").click();
  await expect(page.getByTestId("game-bar-card")).toHaveAttribute("data-scores", "hidden");
  expect(await score.evaluate((el) => getComputedStyle(el).visibility === "hidden" || getComputedStyle(el).display === "none" || !el.getClientRects().length)).toBe(true);
  await page.reload();
  await expect(page.getByTestId("game-bar-card")).toHaveAttribute("data-scores", "hidden", { timeout: 30_000 });
  await page.getByTestId("game-bar-scores").click();
  await expect(score).toBeVisible();
  expect(await shapes(page)).toEqual([]);
});

test("GT-72: a board made before loses its card, and what was drawn stays in place; a score hidden on the card stays hidden", async ({ page }) => {
  const g = await aGame(page);
  await openBoard(page, g);
  // as GT-60 made it: the game's own card on page 1 (here locked), drawings round it; a whole night's Slate stays
  await page.evaluate(
    ([id, date]) => {
      const e = (window as any).editor;
      e.createShape({ id: "shape:card", type: "calendarkit-slate", x: 40, y: 40, isLocked: true, props: { date, onlyGame: id, hideScores: true }, meta: { corner: true } });
      e.createShape({ id: "shape:top", type: "geo", x: 500, y: 2, props: { w: 100, h: 60 } });
      e.createShape({ id: "shape:low", type: "geo", x: 620, y: 300, props: { w: 80, h: 80 } });
      e.createShape({ id: "shape:night", type: "calendarkit-slate", x: 900, y: 300, props: { date, scale: 0.4 }, meta: { corner: true } });
    },
    [g.gameId, dayOf(g)],
  );
  await page.waitForTimeout(1000);
  const before = (await shapes(page)).filter((s) => s[0] !== "shape:card");
  expect(before).toHaveLength(3);
  await whiteboardSaved(page, gameDb(g.gameId));
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(card(page)).toBeVisible({ timeout: 30_000 });
  expect(await shapes(page)).toEqual(before);
  await expect(page.getByTestId("game-bar-card")).toHaveAttribute("data-scores", "hidden");
  // the drawing at the page's top edge is whole, under the bar
  const top = await page.evaluate(() => (window as any).editor.pageToScreen({ x: 500, y: 2 }).y);
  expect(top).toBeGreaterThanOrEqual((await box(bar(page))).height);
  // Ctrl+Z never brings the card back
  await page.mouse.click(1200, 800);
  await page.keyboard.press("Control+z");
  expect(await shapes(page)).toEqual(before);
});

test("GT-72: the bets on the game are in the bar: their number in its menu button and a line in its pop-up", async ({ page }) => {
  const g = await aGame(page);
  const day = dayOf(g);
  const a = answer(day, 1);
  await standIn(page, { [day]: { ...a, cards: [{ ...a.cards[0]!, game: `${g.awayTeam.teamTricode} @ ${g.homeTeam.teamTricode}` }] } as unknown as Answer });
  await openBoard(page, g);
  const menu = card(page).locator("[data-game-links]");
  await expect(menu).toHaveAttribute("data-gs-bets", "1");
  // GT-76: inside the button's green box
  expect(await menu.evaluate((el) => [getComputedStyle(el, "::before").content, getComputedStyle(el).backgroundColor])).toEqual(['"1"', "rgb(18, 53, 42)"]);
  await menu.hover();
  await expect(pops(page).getByTestId("game-bet")).toHaveCount(1);
});
