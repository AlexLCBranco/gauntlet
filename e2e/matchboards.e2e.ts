import { readFile } from "node:fs/promises";

import { answer, standIn } from "./betsStandIn";
import { box, whiteboardSaved } from "./helpers";
import { expect, test, type Locator, type Page } from "./test";

/**
 * GT-145: a football match has a board of its own, made and opened as an NBA game's: "Board" on its card in the Football
 * Slate and the NBA + Football one, at `/?match=<footykit's match id>`, with the match's bar on top, in the list of game
 * boards and in the backup. The matches are footykit's recorded ones (local /football/); live scores are answered here.
 */

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1600, height: 900 } });

test.setTimeout(90_000);

const DAY = "2026-11-21"; // matches still to come
const PLAYED = "2026-11-07"; // matches that are over
type SnapMatch = { id: string; t: string; tbd?: 1; c: string; st: string; h: string; a: string; hs?: number; as?: number };
type Snap = { teams: Record<string, { name: string; short: string }>; comps: Record<string, { name: string }>; matches: SnapMatch[] };
const matchDb = (id: string) => `TLDRAW_DOCUMENT_v2gauntlet-match-${id}`;

const slate = (page: Page) => page.getByTestId("sport-slate-widget");
const bar = (page: Page) => page.getByTestId("game-strip");
const barCard = (page: Page) => page.getByTestId("game-bar-card");
const boards = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("gauntlet:game-boards") ?? "{}") as Record<string, any>);

async function start(page: Page, live: { matches: object[]; odds: object } = { matches: [], odds: {} }) {
  await page.context().route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }));
  await page.context().route("**/football/api/day**", (r) => r.fulfill({ json: live }));
  await page.context().route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  return (await (await page.request.get("/football/data/snapshot.json")).json()) as Snap;
}
async function whiteboard(page: Page, date: string, sports = "football") {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate(
    ({ date, sports }) => {
      const e = (window as any).editor;
      if (!e.getShape("shape:s")) e.createShape({ id: "shape:s", type: "sport-slate", x: 230, y: 110, props: { date, sports, scale: 0.6 }, meta: { corner: true } });
      e.selectNone();
    },
    { date, sports },
  );
  await expect(slate(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
}
async function openMatch(page: Page) {
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await expect(barCard(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
}
/** The "Board" button of a card: the mouse on the card shows it. */
async function boardButton(page: Page, card: Locator) {
  const b = await box(card);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height - 6, { steps: 3 });
  const button = page.getByTestId("game-board-button");
  await expect(button).toBeVisible();
  return button;
}
const firstOf = async (page: Page, snap: Snap) => {
  const card = slate(page).locator(".fk-card").first();
  const id = (await card.getAttribute("data-match-id"))!;
  const m = snap.matches.find((x) => x.id === id)!;
  return { card, id, m, home: snap.teams[m.h]!.short || snap.teams[m.h]!.name, away: snap.teams[m.a]!.short || snap.teams[m.a]!.name };
};

test("Board on a football card makes the match's board with its bar; a second click opens the same one; it is in the list and in the backup", async ({ page }) => {
  await page.clock.install({ time: new Date(`${DAY}T10:00:00Z`) });
  const snap = await start(page);
  await whiteboard(page, DAY);
  const { card, id, m, home, away } = await firstOf(page, snap);
  await (await boardButton(page, card)).click();
  await page.waitForURL(`**/?match=${id}`);
  await openMatch(page);

  // the bar: home x away, the day, the competition, the start, and the links
  await expect(page.getByTestId("game-strip-title")).toHaveText(`${home} x ${away}`);
  await expect(page.getByTestId("game-strip-day")).toHaveText("Sat 21 Nov");
  await expect(page.getByTestId("game-bar-competition")).toHaveText(snap.comps[m.c]!.name);
  const time = new Date(Date.parse(m.t) - 3 * 3_600_000).toISOString().slice(11, 16);
  await expect(page.getByTestId("game-bar-kickoff")).toHaveText(`Starts at ${time}`);
  expect(await page.title()).toContain(`${home} x ${away}`);
  await expect(bar(page).locator(".gs-bar-links a")).toHaveText(["Sofascore ↗", "FotMob ↗", "FootyKit ↗"]);
  expect(await page.getByTestId("game-bar-footykit").getAttribute("href")).toBe(`/football/?day=${DAY}`);
  expect(await page.getByTestId("game-bar-sofascore").getAttribute("href")).toContain("site%3Asofascore.com");
  // the card is whole inside the bar
  const [b, c] = [await box(bar(page)), await box(barCard(page).locator(".fk-card-rows"))];
  expect(c.y).toBeGreaterThanOrEqual(b.y);
  expect(c.y + c.height).toBeLessThanOrEqual(b.y + b.height);

  // something drawn on it, then the same board again from the Slate: its card has the mark, and no second board is made
  await page.evaluate(() => void (window as any).editor.createShape({ id: "shape:mine", type: "geo", x: 400, y: 300, props: { w: 100, h: 80 } }));
  await whiteboardSaved(page, matchDb(id));
  await whiteboard(page, DAY);
  await expect(page.locator(`[data-testid="game-board-mark"][data-board-game="m-${id}"]`)).toBeVisible();
  await (await boardButton(page, slate(page).locator(`.fk-card[data-match-id="${id}"]`))).click();
  await page.waitForURL(`**/?match=${id}`);
  await openMatch(page);
  expect(await page.evaluate(() => !!(window as any).editor.getShape("shape:mine"))).toBe(true);
  expect(Object.keys(await boards(page))).toEqual([`m-${id}`]);

  // the list, and the backup
  await page.goto("/library/");
  await expect(page.getByTestId("game-board-open")).toHaveText([`21 Nov · ${home} x ${away} · 1 page`]);
  expect(await page.getByTestId("game-board-open").getAttribute("href")).toBe(`/?match=${id}`);
  await page.goto("/backup/");
  await expect(page.getByTestId("here")).toContainText("1 game board");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a backup" }).click()]);
  const text = await readFile(await file.path(), "utf8");
  expect(text).toContain(matchDb(id));
  expect(text).toContain("shape:mine");
});

test("a football board has no NBA tools and its own page names; Bets, Angle and stamps are there, and Your bets are the match's", async ({ page }) => {
  await page.clock.install({ time: new Date(`${DAY}T10:00:00Z`) });
  const snap = await start(page);
  const days: Parameters<typeof standIn>[1] = {};
  await standIn(page, days);
  await whiteboard(page, DAY);
  const { id, home, away } = await firstOf(page, snap);
  const base = answer(DAY, 3);
  days[DAY] = { ...base, cards: base.cards.map((c, i) => ({ ...c, title: ["Over 2.5 goals", "Home ML", "Knicks ML"][i]!, game: [`${home} x ${away}`, `${away} vs ${home}`, "Knicks @ Cavaliers"][i]! })) };
  // a link to a match with no board: named, and made on a click
  await page.goto(`/?match=${id}`);
  await expect(page.getByTestId("new-game-board-text")).toHaveText(`${home} x ${away} · 21 Nov has no board yet.`);
  await page.getByTestId("new-game-board-make").click();
  await openMatch(page);

  await expect(page.getByTestId("tools.bets")).toBeVisible();
  await expect(page.getByTestId("tools.angle")).toBeVisible();
  for (const tool of ["injuries", "rosters", "lines", "plays", "stats", "rotations"]) await expect(page.getByTestId(`tools.${tool}`)).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).editor.getCurrentPageShapes().length)).toBe(0); // no rosters put by themselves

  await page.getByTestId("game-bar-bets").click();
  const list = page.getByTestId("game-bar-bets-list");
  await expect(list.getByTestId("game-bet")).toHaveCount(2);
  await expect(list).toContainText("Over 2.5 goals");
  await expect(list).toContainText("Home ML");
  await expect(list).not.toContainText("Knicks");
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);

  await page.getByTestId("add-page").click();
  expect(await page.getByTestId("add-page-list").getByRole("menuitem").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.name))).toEqual(["Pregame", "1H live", "Halftime", "2H live", ""]);
  await page.getByTestId("add-page-list").locator('[data-name="Halftime"]').click();
  await expect.poll(() => page.evaluate(() => (window as any).editor.getCurrentPageShapes().map((s: any) => [s.type, s.props.only]))).toEqual([["bets-day", `${home} x ${away}`]]);
  // the Bets of the match: its two, not the Knicks'
  await expect(page.getByTestId("bets-widget")).toContainText("Over 2.5 goals", { timeout: 20_000 });
  await expect(page.getByTestId("bets-widget")).not.toContainText("Knicks ML");
});

test("a finished match: its score is in the bar, can be hidden, and a live one follows the Slate's scores", async ({ page }) => {
  await page.clock.install({ time: new Date(`${PLAYED}T23:30:00Z`) });
  const snap = await start(page);
  const m = snap.matches.find((x) => x.st === "post" && !x.tbd && new Date(Date.parse(x.t) - 8 * 3_600_000).toISOString().slice(0, 10) === PLAYED)!;
  await page.goto(`/?match=${m.id}`);
  await page.getByTestId("new-game-board-make").click();
  await openMatch(page);
  const scores = barCard(page).locator(".fk-card-score");
  await expect(scores.first()).toHaveText(new RegExp(`^${m.hs}`));
  await expect(scores.nth(1)).toHaveText(new RegExp(`^${m.as}`));
  await expect(page.getByTestId("game-bar-kickoff")).toHaveText(/^Started at /);
  await page.getByTestId("game-bar-scores").click();
  await expect(barCard(page)).toHaveAttribute("data-scores", "hidden");
  await expect(scores.first()).toHaveCSS("visibility", "hidden");
  await page.getByTestId("show-score").click();
  await expect(scores.first()).toHaveCSS("visibility", "visible");

  // being played, as footykit's live scores say it
  await page.context().unroute("**/football/api/day**");
  await page.context().route("**/football/api/day**", (r) => r.fulfill({ json: { matches: [{ ...m, st: "in", hs: 7, as: 6, clk: "67'" }], odds: {} } }));
  await page.reload();
  await openMatch(page);
  await expect(scores).toHaveText([/^7/, /^6/]);
  await expect(barCard(page).locator(".fk-time")).toContainText("67'");
});

test("the Slate pop-up lists the day's football matches under the NBA games, on both kinds of board", async ({ page }) => {
  await page.clock.install({ time: new Date(`${DAY}T10:00:00Z`) });
  const snap = await start(page);
  await whiteboard(page, DAY);
  const { id, home, away } = await firstOf(page, snap);
  await page.goto(`/?match=${id}`);
  await page.getByTestId("new-game-board-make").click();
  await openMatch(page);
  await page.getByTestId("game-slate").click();
  const lines = page.getByTestId("game-slate-match");
  await expect(lines.first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("game-slate-line").first()).toBeVisible({ timeout: 30_000 });
  const here = page.locator(`[data-testid="game-slate-match"][data-game="m-${id}"]`);
  await expect(here).toContainText(`${home} x ${away} (you are here)`);
  await expect(here.getByTestId("game-slate-dot")).toBeVisible();
  // under the NBA games
  expect((await box(lines.first())).y).toBeGreaterThan((await box(page.getByTestId("game-slate-line").last())).y);
  // to an NBA game's board: the matches are listed there too, and lead back
  await page.getByTestId("game-slate-line").first().click();
  await page.waitForURL(/\?game=\d+/);
  await page.waitForFunction(() => "editor" in window);
  await page.getByTestId("game-slate").click();
  await expect(here).toBeVisible({ timeout: 30_000 });
  await here.click();
  await page.waitForURL(`**/?match=${id}`);
});

test("NBA + Football Slate: a football card's Board button and mark leave its eyes free, and its right-click menu", async ({ page }) => {
  await page.clock.install({ time: new Date(`${DAY}T10:00:00Z`) });
  const snap = await start(page);
  await whiteboard(page, DAY, "nba+football");
  const { card, id, home, away } = await firstOf(page, snap);
  const b = await box(card);
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { button: "right" });
  const menu = page.getByTestId("thing-menu");
  await expect(menu.locator("p").first()).toHaveText(`${home} x ${away}`);
  await expect(menu.getByTestId("thing-sofascore")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  const cell = page.locator(`.gs-sport-cell[data-id="${id}"]`);
  const eyes = await box(cell.getByTestId("card-eyes"));
  const free = (b: { x: number; y: number; width: number; height: number }) => b.x + b.width <= eyes.x + 1 || b.x >= eyes.x + eyes.width - 1 || b.y + b.height <= eyes.y + 1 || b.y >= eyes.y + eyes.height - 1;
  const button = await boardButton(page, card);
  expect(free(await box(button))).toBe(true);
  await button.click();
  await page.waitForURL(`**/?match=${id}`);
  await openMatch(page);
  await whiteboard(page, DAY, "nba+football");
  const mark = await box(page.locator(`[data-testid="game-board-mark"][data-board-game="m-${id}"]`));
  expect(free(mark)).toBe(true);
});
