import { expect, test, type Locator, type Page } from "./test";

import fs from "node:fs";

import { box, whiteboardSaved } from "./helpers";

/**
 * GT-60: a board for every NBA game. Every NBA card of a Slate has a "Board" button (on hover) that makes, or
 * opens, a whiteboard just for that game, at its own address (`/?game=<id>`), with a strip on top ("‹ Back to
 * whiteboard", the game and day, "Not in your backup yet"). Page 1 starts with that game's own card. It is a document
 * of its own: the main whiteboard is never touched by it, and the 7-page rule never moves its pages. Before GT-60
 * there was no such button and `/?game=` opened the main whiteboard.
 */

const TZ = "America/Sao_Paulo";

/** calendarkit's team table (its source, read as text: the names its cards show): team id → name. */
const TEAM_BY_ID = new Map(
  [...fs.readFileSync("node_modules/calendarkit/src/data/teams.ts", "utf8").matchAll(/T\((\d+), '\w+', '[^']*', '([^']+)'/g)].map((m) => [1610612700 + Number(m[1]), { name: m[2]! }]),
);
test.use({ timezoneId: TZ, viewport: { width: 1600, height: 1000 } });

type RawTeam = { teamId: number };
type RawGame = { gameId: string; gameStatus: number; gameStatusText?: string; gameDateEst: string; gameDateTimeUTC: string; awayTeam: RawTeam; homeTeam: RawTeam };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`;
/** "Knicks @ Rockets": the names calendarkit's cards show (the feed has only team ids). */
const teams = (g: RawGame) => `${TEAM_BY_ID.get(g.awayTeam.teamId)!.name} @ ${TEAM_BY_ID.get(g.homeTeam.teamId)!.name}`;
const gameDb = (id: string) => `TLDRAW_DOCUMENT_v2gauntlet-game-${id}`;

/** A regular-season night of 3 or more games, the whiteboard open at its noon with an NBA Slate of it. */
async function open(page: Page) {
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const night = raw.leagueSchedule.gameDates
    .map((d) => d.games.filter((g) => g.gameId.startsWith("002") && g.gameDateTimeUTC))
    .find((gs, i) => i > 20 && gs.length >= 3)!;
  expect(night, "a night of 3 or more games").toBeTruthy();
  const date = night[0]!.gameDateEst.slice(0, 10);
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate((date) => void (window as any).editor.createShape({ id: "shape:night", type: "calendarkit-slate", x: 100, y: 100, props: { date } }), date);
  const w = slate(page);
  await expect(w).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => (window as any).editor.getShape("shape:night").props.scale)).toBeGreaterThan(0);
  await page.evaluate(() => void (window as any).editor.selectNone());
  return { date, night };
}

const slate = (page: Page) => page.locator('[id="shape:night"] [data-testid="slate-widget"]');
const card = (page: Page, id: string) => slate(page).locator(`.ck-slate-card[data-game-id="${id}"]`);
const pages = (page: Page) => page.evaluate(() => (window as any).editor.getPages().map((p: any) => p.name) as string[]);
const shapesOf = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().map((s: any) => ({ type: s.type, props: s.props })) as { type: string; props: any }[]);

async function hover(page: Page, l: Locator) {
  const b = await box(l);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
}

/** Hover a game's card, click its Board button: the game's board opens in this tab. */
async function openBoard(page: Page, id: string) {
  await page.mouse.move(5, 500);
  await expect(page.locator(`[data-testid="game-board-button"]`)).toHaveCount(0);
  await hover(page, card(page, id));
  const button = page.locator(`[data-testid="game-board-button"][data-board-game="${id}"]`);
  await expect(button).toBeVisible();
  await expect(button).toHaveText("Board");
  await Promise.all([page.waitForURL(`**/?game=${id}`), button.click()]);
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

test("GT-60: the Board button makes a game's own board: its address, strip and first card; drawings and pages stay; the main whiteboard is untouched; a second game's board is separate", async ({ page }) => {
  test.setTimeout(240_000);
  const { date, night } = await open(page);
  const [g1, g2] = night;
  // a page of the main whiteboard of its own, to see it is still there after
  await page.evaluate(() => {
    const editor = (window as any).editor;
    editor.createShape({ id: "shape:main-box", type: "geo", x: 900, y: 600, props: { w: 100, h: 80 } });
  });
  await whiteboardSaved(page);
  const mainPages = await pages(page);
  const mainShapes = (await shapesOf(page)).length;
  // no board yet, so no mark; nothing is made by hovering
  await expect(page.getByTestId("game-board-mark")).toHaveCount(0);
  await hover(page, card(page, g1!.gameId));
  await expect(page.getByTestId("game-board-button")).toHaveCount(1);
  expect(await page.evaluate(() => localStorage.getItem("gauntlet:game-boards"))).toBeNull();
  expect(await page.evaluate(async (db) => (await indexedDB.databases()).some((d) => d.name === db), gameDb(g1!.gameId))).toBe(false);

  // ---- the first game's board ----
  await openBoard(page, g1!.gameId);
  expect(new URL(page.url()).search).toBe(`?game=${g1!.gameId}`);
  const label = `${teams(g1!)} · ${short(date)}`;
  await expect(page.getByTestId("game-strip-title")).toHaveText(label);
  await expect(page.getByTestId("game-strip-back")).toHaveText("‹ Back to whiteboard");
  // GT-61: game boards are in every backup, so the strip no longer says otherwise
  await expect(page.getByTestId("game-strip-backup")).toHaveCount(0);
  await expect(page).toHaveTitle(`Gauntlet · ${label}`);
  // page 1 starts with that game's own card, and nothing else
  const first = await shapesOf(page);
  expect(first.map((s) => s.type)).toEqual(["calendarkit-slate"]);
  expect(first[0]!.props).toMatchObject({ date, onlyGame: g1!.gameId });
  const one = page.locator('[data-testid="slate-widget"]');
  await expect(one).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect(one.locator(".ck-slate-card[data-game-id]")).toHaveCount(1);
  await expect(one.locator(`.ck-slate-card[data-game-id="${g1!.gameId}"]`)).toHaveCount(1);
  // the page's day is in the strip, not beside the page arrows; no "Move to Saved boards"
  await expect(page.locator(".gauntlet-pages__day-box")).toHaveCount(0);

  // draw, add two pages, reload: all there
  await page.evaluate(() => {
    const editor = (window as any).editor;
    editor.createShape({ id: "shape:g1-box", type: "geo", x: 400, y: 400, props: { w: 120, h: 90 } });
    const p1 = editor.getCurrentPageId();
    editor.createPage({ name: "Page 2" });
    editor.createPage({ name: "Page 3" });
    editor.setCurrentPage(editor.getPages().at(-1).id);
    editor.createShape({ id: "shape:g1-p3", type: "geo", x: 300, y: 300, props: { w: 60, h: 60 } });
    editor.setCurrentPage(p1);
  });
  await whiteboardSaved(page, gameDb(g1!.gameId));
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("game-strip-title")).toHaveText(label);
  expect(await pages(page)).toEqual(["Page 1", "Page 2", "Page 3"]);
  expect((await shapesOf(page)).map((s) => s.type).sort()).toEqual(["calendarkit-slate", "geo"]);
  // the card is put on page 1 once only: never again after a reload
  expect((await shapesOf(page)).filter((s) => s.type === "calendarkit-slate")).toHaveLength(1);

  // ---- back: the main whiteboard as it was ----
  await Promise.all([page.waitForURL((u) => u.pathname === "/" && !u.search), page.getByTestId("game-strip-back").click()]);
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("game-strip")).toHaveCount(0);
  expect(await pages(page)).toEqual(mainPages);
  expect((await shapesOf(page)).length).toBe(mainShapes);
  expect(await page.evaluate(() => !!(window as any).editor.getShape("shape:g1-box"))).toBe(false);
  await expect(page).toHaveTitle(/^Gauntlet/);
  await expect(page).not.toHaveTitle(new RegExp(TEAM_BY_ID.get(g1!.awayTeam.teamId)!.name));
  // the card now shows its mark all the time; the other games none
  await expect(slate(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await page.mouse.move(5, 500);
  await expect(page.getByTestId("game-board-mark")).toHaveCount(1);
  await expect(page.locator(`[data-testid="game-board-mark"][data-board-game="${g1!.gameId}"]`)).toBeVisible();

  // ---- a second game: a board of its own ----
  await openBoard(page, g2!.gameId);
  await expect(page.getByTestId("game-strip-title")).toHaveText(`${teams(g2!)} · ${short(date)}`);
  expect(await pages(page)).toEqual(["Page 1"]);
  const second = await shapesOf(page);
  expect(second.map((s) => s.type)).toEqual(["calendarkit-slate"]);
  expect(second[0]!.props.onlyGame).toBe(g2!.gameId);
  // the browser's back button goes back to the main whiteboard
  await page.goBack();
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("game-strip")).toHaveCount(0);
  // the press on Board picked nothing: coming back, no Slate is picked (its date bar would cover the top cards' buttons)
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds())).toEqual([]);
  expect(await pages(page)).toEqual(mainPages);
  await expect(slate(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await page.mouse.move(5, 500);
  await expect(page.getByTestId("game-board-mark")).toHaveCount(2);
  // the first board opens again with what was drawn on it
  await openBoard(page, g1!.gameId);
  expect(await pages(page)).toEqual(["Page 1", "Page 2", "Page 3"]);
  expect(await page.evaluate(() => !!(window as any).editor.getShape("shape:g1-box"))).toBe(true);
});

test("a Slate added when the games are already here has the Board button on its cards too", async ({ page }) => {
  const { date, night } = await open(page);
  const id = night[0]!.gameId;
  await page.evaluate((date) => {
    const e = (window as any).editor;
    e.createShape({ id: "shape:nba2", type: "calendarkit-slate", x: 100, y: 100, props: { date, scale: 0.5 }, meta: { corner: true } });
    e.createShape({ id: "shape:mix2", type: "sport-slate", x: 850, y: 100, props: { date, sports: "nba+football", scale: 0.5 }, meta: { corner: true } });
    e.selectNone();
  }, date);
  for (const s of ["nba2", "mix2"]) {
    const c = page.locator(`[id="shape:${s}"] .ck-slate-card[data-game-id="${id}"]`);
    await expect(c).toBeVisible({ timeout: 30_000 });
    await page.mouse.move(5, 500);
    await hover(page, c);
    await expect(page.locator(`[id="shape:${s}"] [data-testid="game-board-button"][data-board-game="${id}"]`), s).toBeVisible();
  }
});

test("GT-60: the 7-page rule moves nothing out of a game board, and its menu has no Move to Saved boards", async ({ page }) => {
  test.setTimeout(180_000);
  const { night } = await open(page);
  const id = night[0]!.gameId;
  await openBoard(page, id);
  // 11 pages, most of them old (made weeks ago): on the main whiteboard, past 7 would leave for Saved boards
  await page.evaluate(() => {
    const editor = (window as any).editor;
    for (let i = 2; i <= 11; i++) {
      editor.createPage({ name: `Page ${i}`, meta: { made: `2026-0${(i % 9) + 1}-01` } });
      editor.setCurrentPage(editor.getPages().at(-1).id);
      editor.createShape({ type: "geo", x: 200, y: 200, props: { w: 50, h: 50 } });
    }
  });
  await whiteboardSaved(page, gameDb(id));
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await page.waitForTimeout(4000);
  expect((await pages(page)).length).toBe(11);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  expect((await pages(page)).length).toBe(11);
  await page.getByTestId("main-menu.button").click();
  await expect(page.getByTestId("main-menu.move-page")).toHaveCount(0);
  await expect(page.getByTestId("main-menu.saved-boards")).toBeVisible();
});
