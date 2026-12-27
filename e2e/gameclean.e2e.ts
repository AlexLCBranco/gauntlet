import { expect, test, type Page } from "./test";

import { box, whiteboardSaved } from "./helpers";

/**
 * GT-73: a game's own board without the things that make no sense there: no "Board" button or mark for the game whose
 * board it is, the way back goes to that day's page, ‹ › and a list for the night's other game boards, the ☰ button
 * level with the toolbar, "Add a page", and the day with its weekday.
 */

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1600, height: 900 } });

type RawGame = { gameId: string; gameStatus: number; gameDateEst: string; gameDateTimeUTC: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
const dayOf = (g: RawGame) => g.gameDateEst.slice(0, 10);
const title = (page: Page) => page.getByTestId("game-strip-title");
const ready = async (page: Page) => {
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
};

/** A night of 3 or more games, with a line in the list of game boards for the first `boards` of them. */
async function night(page: Page, boards: number) {
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const games = raw.leagueSchedule.gameDates.map((d) => d.games.filter((g) => g.gameId.startsWith("002") && g.gameDateTimeUTC)).find((gs, i) => i > 20 && gs.length >= 3)!;
  const day = dayOf(games[0]!);
  await page.goto("/library/");
  const names = [["Knicks", "Wizards"], ["Bulls", "Heat"], ["Suns", "Jazz"]];
  const list = Object.fromEntries(games.slice(0, boards).map((g, i) => [g.gameId, { away: names[i]![0], home: names[i]![1], day, made: 10 - i }]));
  // a board of another night never counts
  await page.evaluate((l) => localStorage.setItem("gauntlet:game-boards", JSON.stringify(l)), { ...list, "e2e-other": { away: "Magic", home: "Nets", day: "2026-11-02", made: 99 } });
  return { day, games };
}

test("GT-73: no Board button or mark for the game whose board is open; still there on the other cards", async ({ page }) => {
  const { day, games } = await night(page, 2);
  const [own, other, none] = games as [RawGame, RawGame, RawGame];
  await page.goto(`/?game=${own.gameId}`);
  await ready(page);
  await page.evaluate((date) => {
    const e = (window as any).editor;
    e.createShape({ id: "shape:night", type: "calendarkit-slate", x: 300, y: 100, props: { date, scale: 0.7 }, meta: { corner: true } });
    e.selectNone();
  }, day);
  const card = (id: string) => page.locator(`[id="shape:night"] .ck-slate-card[data-game-id="${id}"]`);
  await expect(card(own.gameId)).toBeVisible({ timeout: 30_000 });
  // the mark: the other game's only
  await expect(page.getByTestId("game-board-mark")).toHaveCount(1);
  await expect(page.locator(`[data-testid="game-board-mark"][data-board-game="${other.gameId}"]`)).toHaveCount(1);
  const button = page.getByTestId("game-board-button");
  for (const [g, n] of [[other, 1], [own, 0], [none, 1]] as const) {
    const b = await box(card(g.gameId));
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
    await expect(button, g.gameId).toHaveCount(n);
    await page.waitForTimeout(200);
    await expect(button, g.gameId).toHaveCount(n);
  }
  // and none in the bar
  const bar = await box(page.getByTestId("game-bar-card"));
  await page.mouse.move(bar.x + 100, bar.y + 10, { steps: 4 });
  await expect(button).toHaveCount(0);
});

test("GT-73: the way back goes to the whiteboard's page of that day; with no such page the whiteboard opens as it was, saying nothing", async ({ page }) => {
  const { day, games } = await night(page, 1);
  const back = async () => {
    await page.goto(`/?game=${games[0]!.gameId}`);
    await ready(page);
    await page.getByTestId("game-strip-back").click();
    await page.waitForURL((u) => u.pathname === "/" && !u.searchParams.has("game"));
    await ready(page);
    await expect.poll(() => new URL(page.url()).search).toBe("");
    return page.evaluate(() => (window as any).editor.getCurrentPage().name as string);
  };
  await page.goto("/");
  await ready(page);
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.renamePage(e.getCurrentPageId(), "First");
    e.createPage({ name: "Second" });
    e.createPage({ name: "Third" });
    e.setCurrentPage(e.getPages()[1].id);
  });
  await whiteboardSaved(page);
  // no page of that day: the page it was on, no note, not sent to Saved boards
  expect(await back()).toBe("Second");
  await page.waitForTimeout(1500);
  expect(new URL(page.url()).pathname).toBe("/");
  await expect(page.getByText(/No board for/)).toHaveCount(0);

  // pages of that day: the first one, as a day link does (GT-117)
  await page.evaluate((day) => {
    const e = (window as any).editor;
    const [a, , c] = e.getPages();
    for (const [p, id] of [[a, "shape:a"], [c, "shape:c"]]) e.createShape({ id, type: "calendarkit-slate", parentId: p.id, x: 50, y: 50, props: { date: day } });
  }, day);
  await whiteboardSaved(page);
  expect(await back()).toBe("First");
  // left from another page of that day: back to that one
  await page.evaluate(() => void (window as any).editor.setCurrentPage((window as any).editor.getPages().find((p: any) => p.name === "Third").id));
  await whiteboardSaved(page);
  expect(await back()).toBe("Third");
});

test("GT-73: ‹ › step between the night's game boards, the name lists them; a night with one board shows neither", async ({ page }) => {
  const { day, games } = await night(page, 2);
  const [a, b] = games as [RawGame, RawGame];
  await page.goto(`/?game=${a.gameId}`);
  await ready(page);
  await expect(title(page)).toHaveText("Knicks @ Wizards");
  await page.getByTestId("game-bar-after").click();
  await page.waitForURL(`**/?game=${b.gameId}`);
  await ready(page);
  await expect(title(page)).toHaveText("Bulls @ Heat");
  await page.getByTestId("game-bar-before").click();
  await page.waitForURL(`**/?game=${a.gameId}`);
  await ready(page);

  // the list: this night's two, over the page; Escape and a press elsewhere close it
  const list = page.getByTestId("game-bar-night");
  await title(page).click();
  await expect(list.locator("a")).toHaveText(["Knicks @ Wizards (you are here)", "Bulls @ Heat"]);
  const at = await box(list);
  expect(await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest('[data-testid="game-bar-night"]'), { x: at.x + 30, y: at.y + at.height - 15 })).toBe(true);
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  await title(page).click();
  await page.mouse.click(900, 600);
  await expect(list).toHaveCount(0);
  await title(page).click();
  await list.locator(`a[data-game="${b.gameId}"]`).click();
  await page.waitForURL(`**/?game=${b.gameId}`);

  // the title of the tab, and the day with its weekday in the bar
  await ready(page);
  const d = new Date(`${day}T12:00:00Z`);
  const part = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-US", { timeZone: "UTC", ...o });
  await expect(page).toHaveTitle(`Gauntlet · Bulls @ Heat · ${d.getUTCDate()} ${part({ month: "short" })}`);
  await expect(page.getByTestId("game-strip-day")).toHaveText(`${part({ weekday: "short" })} ${d.getUTCDate()} ${part({ month: "short" })}`);

  // the only board of its night: no arrows, the name is only a name
  await page.goto("/?game=e2e-other");
  await ready(page);
  await expect(title(page)).toHaveText("Magic @ Nets");
  await expect(page.getByTestId("game-bar-after")).toHaveCount(0);
  await expect(page.getByTestId("game-bar-before")).toHaveCount(0);
  await title(page).click();
  await expect(list).toHaveCount(0);
});

test("GT-73: ☰ and the toolbar share their top and height; Add a page makes one; the page arrows stay", async ({ page }) => {
  const { games } = await night(page, 1);
  await page.goto(`/?game=${games[0]!.gameId}`);
  await ready(page);
  const [menu, bar] = [await box(page.locator(".tlui-menu-zone")), await box(page.locator(".gk-toolbar"))];
  expect([menu.y, menu.height]).toEqual([bar.y, bar.height]);
  await expect(page.getByTestId("page-position")).toContainText("1 / 1");
  const add = page.getByTestId("add-page");
  await expect(add).toHaveText("+ Add a page");
  await add.click();
  await page.getByTestId("add-page-list").getByRole("menuitem", { name: "Blank page" }).click();
  await expect(page.getByTestId("page-position")).toContainText("2 / 2");
  await page.getByRole("button", { name: "Previous page" }).click();
  await expect(page.getByTestId("page-position")).toContainText("1 / 2");
  // from the first page too: the new one goes last
  await add.click();
  await page.getByTestId("add-page-list").getByRole("menuitem", { name: "Blank page" }).click();
  await expect(page.getByTestId("page-position")).toContainText("3 / 3");
  // the whiteboard itself has no such button
  await page.goto("/");
  await ready(page);
  await expect(page.getByTestId("page-position")).toBeVisible();
  await expect(add).toHaveCount(0);
});

/** GT-108: "Slate" in the bar: the whole day's games on hover, each one a click from its board. Before, only the games that had a board were listed. */
test("GT-108: Slate in the bar lists the day's games in start order, this one marked; a click opens a game's board, or makes it", async ({ page }) => {
  const { games } = await night(page, 2);
  const [own, other, none] = games as [RawGame, RawGame, RawGame];
  await page.goto(`/?game=${own.gameId}`);
  await ready(page);
  await expect(page.getByTestId("game-bar-card")).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  const bar = await box(page.getByTestId("game-strip"));
  expect(bar.height).toBe(72);
  const slate = page.getByTestId("game-slate");
  const list = page.getByTestId("game-slate-list");
  const lines = page.getByTestId("game-slate-line");
  const line = (id: string) => page.locator(`[data-testid="game-slate-line"][data-game="${id}"]`);
  /** The mouse on the button, coming from the page. */
  const hover = async () => {
    await page.mouse.move(900, 600);
    const b = await box(slate);
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
  };

  await hover();
  await expect(lines).toHaveCount(games.length, { timeout: 20_000 });
  // every game of the day, by its start
  const start = new Map(games.map((g) => [g.gameId, g.gameDateTimeUTC]));
  const shown = await lines.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.game!));
  expect([...shown].sort()).toEqual(games.map((g) => g.gameId).sort());
  const starts = shown.map((id) => start.get(id)!);
  expect(starts).toEqual([...starts].sort());
  const time = new Date(own.gameDateTimeUTC).toLocaleTimeString("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });
  await expect(line(own.gameId).locator("time")).toHaveText(time);
  // this board's game marked, a dot on the two that have a board
  await expect(list.locator('[aria-current="page"]')).toHaveCount(1);
  await expect(line(own.gameId)).toContainText("(you are here)");
  await expect(page.getByTestId("game-slate-dot")).toHaveCount(2);
  await expect(line(other.gameId).getByTestId("game-slate-dot")).toHaveCount(1);
  await expect(line(none.gameId).getByTestId("game-slate-dot")).toHaveCount(0);
  // a finished night: the scores
  await expect(line(none.gameId)).toContainText(/ \d{2,3} @ .+ \d{2,3}$/);
  // the bar is as high as before, the list under it and wholly in the window
  const l = await box(list);
  expect((await box(page.getByTestId("game-strip"))).height).toBe(72);
  expect(l.y).toBeGreaterThanOrEqual(72);
  expect(l.x >= 0 && l.x + l.width <= 1600 && l.y + l.height <= 900).toBe(true);

  // from the button to the list it stays; off both it goes
  const own_ = await box(line(own.gameId));
  await page.mouse.move(own_.x + 40, own_.y + own_.height / 2, { steps: 12 });
  await page.waitForTimeout(500);
  await expect(list).toBeVisible();
  await page.mouse.move(900, 700, { steps: 4 });
  await expect(list).toHaveCount(0);
  // Escape closes it; a click on the button opens it again
  await hover();
  await expect(lines).toHaveCount(games.length);
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  await slate.click();
  await expect(lines).toHaveCount(games.length);

  // a hidden score gives none of the night away
  await page.mouse.move(900, 600);
  await expect(list).toHaveCount(0);
  await page.getByTestId("game-bar-scores").click();
  await hover();
  await expect(lines).toHaveCount(games.length);
  await expect(line(none.gameId)).not.toContainText(/ \d{2,3}/);
  await page.mouse.move(900, 600);
  await expect(list).toHaveCount(0);
  await page.getByTestId("game-bar-scores").click();

  // a game with a board: its board opens
  const boards = () => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("gauntlet:game-boards")!)));
  const before = await boards();
  await hover();
  await line(other.gameId).click();
  await page.waitForURL(`**/?game=${other.gameId}`);
  await ready(page);
  expect(await boards()).toEqual(before);
  // one without: made, then opened, with its teams' names
  await hover();
  await expect(line(none.gameId)).toBeVisible({ timeout: 20_000 });
  const words = (await line(none.gameId).locator("span").innerText()).replace(/ \d{2,3}(?= @|$)/g, "");
  await line(none.gameId).click();
  await page.waitForURL(`**/?game=${none.gameId}`);
  await ready(page);
  expect((await boards()).sort()).toEqual([...before, none.gameId].sort());
  await expect(title(page)).toHaveText(words);
});
