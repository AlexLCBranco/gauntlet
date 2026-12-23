import { readFileSync } from "node:fs";

import { shortenPlays } from "../api/_lib/plays.js";
import { openBoard } from "./betsStandIn";
import { box, whiteboardSaved } from "./helpers";
import { DAY, GAME, GAME_DB, openGameBoard } from "./rostersStandIn";
import { expect, test, type Page } from "./test";

/**
 * GT-92: the Play check widget (src/plays/): one player's assists (or rebounds, steals, blocks) in a game, to tick off.
 * The plays are a saved copy of ESPN's, made short by the site's own code; no test asks ESPN. The game is the real
 * Knicks @ Cavaliers of 21 Dec 2026, in the local calendarkit's own schedule.
 */
test.describe.configure({ mode: "parallel" });
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const saved = readFileSync("src/plays/fixtures/espn-401910160.json", "utf8");
/** In the 4th quarter, and an hour before the start. */
const DURING = new Date("2026-12-22T02:00:00Z");
const EARLY = new Date("2026-12-21T23:00:00Z");
const FIRST = "40191016011"; // Harden's first assist

interface Feed {
  asked: string[];
  state: "pre" | "in" | "post";
  down: boolean;
  /** ESPN's plays that are left out. */
  without: string[];
}
async function feed(page: Page): Promise<Feed> {
  const f: Feed = { asked: [], state: "in", down: false, without: [] };
  let read = 0;
  await page.context().route(/\/api\/plays\?/, (r) => {
    f.asked.push(new URL(r.request().url()).search);
    if (f.down) return r.fulfill({ status: 502, json: { error: "ESPN did not answer" } });
    const j = JSON.parse(saved);
    j.header.competitions[0].status.type = { state: f.state, completed: f.state === "post" };
    j.plays = j.plays.filter((p: { id: string }) => !f.without.includes(p.id));
    if (f.state === "pre") {
      delete j.plays;
      delete j.boxscore.players;
    }
    return r.fulfill({ json: { ...shortenPlays(j), read: ++read } });
  });
  return f;
}
const w = (page: Page) => page.getByTestId("plays-widget");
const lines = (page: Page) => w(page).getByTestId("plays-line");
const count = (page: Page) => w(page).getByTestId("plays-count");
const shape = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().find((s: any) => s.type === "play-check"));
async function pick(page: Page, name: string, stat?: string) {
  await w(page).getByTestId("plays-player").click();
  await page.getByTestId("plays-menu-player").and(page.locator(`[title="${name}"]`)).click();
  if (stat) await w(page).getByTestId(`plays-stat-${stat}`).click();
}
/** The game's board with the widget on Harden's assists. */
async function harden(page: Page, at = DURING) {
  await openGameBoard(page, at);
  await page.getByTestId("tools.plays").click();
  await expect(w(page).getByTestId("plays-message")).toHaveText("Pick a player to see his plays.", { timeout: 20_000 });
  await pick(page, "James Harden", "ast");
  await expect(lines(page)).toHaveCount(7);
}

test("on a game board one click adds it; pick a player and a stat; mark Good and Shaky, see the count; a reload keeps the marks", async ({ page }) => {
  const f = await feed(page);
  await openGameBoard(page, DURING);
  await expect(page.getByTestId("tools.plays")).toHaveAttribute("title", "Play check — F");
  await page.keyboard.press("f");
  await expect(w(page).getByTestId("plays-title")).toHaveText("Play check · Knicks @ Cavaliers", { timeout: 20_000 });
  await expect(w(page).getByTestId("plays-message")).toHaveText("Pick a player to see his plays.", { timeout: 20_000 });
  await w(page).getByTestId("plays-player").click();
  await expect(page.getByTestId("plays-menu").locator("p")).toHaveText(["Knicks", "Cavaliers"]);
  await expect(page.getByTestId("plays-menu-player")).toHaveCount(19);
  await page.getByTestId("plays-menu-player").filter({ hasText: "Harden" }).click();
  await expect(w(page).getByTestId("plays-message")).toHaveText("Now pick what to check.");
  await w(page).getByTestId("plays-stat-ast").click();

  await expect(lines(page)).toHaveCount(7);
  await expect(lines(page).first().locator("> span").nth(0)).toHaveText("Q1 11:26");
  await expect(lines(page).first().locator("> span").nth(1)).toHaveText("Mobley 3-pointer, 24 ft");
  await expect(lines(page).first().locator("> span").nth(2)).toHaveText("21:11");
  await expect(w(page).locator('[data-do="good"][aria-pressed="true"], [data-do="shaky"][aria-pressed="true"]')).toHaveCount(0);
  await expect(count(page)).toHaveText("7 on the sheet · 7 you trust");

  await lines(page).nth(0).getByTestId("plays-good").click();
  await lines(page).nth(1).getByTestId("plays-shaky").click();
  await lines(page).nth(2).getByTestId("plays-shaky").click();
  await expect(count(page)).toHaveText("7 on the sheet · 5 you trust");
  // again takes the mark off
  await lines(page).nth(2).getByTestId("plays-shaky").click();
  await expect(count(page)).toHaveText("7 on the sheet · 6 you trust");
  // one Ctrl+Z gives it back
  await page.keyboard.press("Control+z");
  await expect(count(page)).toHaveText("7 on the sheet · 5 you trust");

  // every line as tall as the others, nothing scrolls, the box is as tall as what is drawn
  expect(new Set(await lines(page).evaluateAll((els) => els.map((e) => (e as HTMLElement).offsetHeight))).size).toBe(1);
  expect(await w(page).evaluate((el) => [el, ...el.querySelectorAll("*")].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY)).length)).toBe(0);
  const drawn = await box(w(page));
  await expect.poll(async () => Math.abs((await box(page.locator(`[id="${(await shape(page)).id}"]`))).height - drawn.height)).toBeLessThan(2);

  // another stat, and back: the marks are still there; none of it asked ESPN again
  await w(page).getByTestId("plays-stat-blk").click();
  await expect(lines(page).first()).toContainText("Knecht's layup, 2 ft");
  await w(page).getByTestId("plays-stat-ast").click();
  await expect(count(page)).toHaveText("7 on the sheet · 5 you trust");
  expect(f.asked).toEqual([`?day=${DAY}&away=NY&home=CLE`]);

  await whiteboardSaved(page, GAME_DB);
  await page.reload();
  await expect(count(page)).toHaveText("7 on the sheet · 5 you trust", { timeout: 20_000 });
  await expect(lines(page).nth(0)).toHaveAttribute("data-mark", "good");
  await expect(lines(page).nth(1)).toHaveAttribute("data-mark", "shaky");
});

test("live: asked again once a minute, never while the tab is hidden; a play that is gone stays, struck through; ESPN down says so and keeps the list", async ({ page }) => {
  const f = await feed(page);
  await harden(page);
  await lines(page).nth(0).getByTestId("plays-good").click();
  await expect(w(page).getByTestId("plays-foot")).toHaveText("Looks for new plays every minute.");
  expect(f.asked).toHaveLength(1);
  await page.clock.fastForward(50_000);
  expect(f.asked).toHaveLength(1);
  f.without = [FIRST];
  await page.clock.fastForward(15_000);
  await expect.poll(() => f.asked.length).toBe(2);
  // its id is known by now: the site need not look the game up
  expect(f.asked[1]).toBe(`?day=${DAY}&away=NY&home=CLE&event=401910160`);
  await expect(lines(page).nth(0)).toHaveAttribute("data-gone", "true");
  await expect(lines(page).nth(0)).toContainText("Taken away");
  await expect(lines(page).nth(0).locator("> span").nth(1)).toHaveCSS("text-decoration-line", "line-through");
  await expect(lines(page)).toHaveCount(7);
  await expect(count(page)).toHaveText("6 on the sheet · 6 you trust");
  await expect(w(page).getByTestId("plays-foot")).toHaveText("The box score says 7, this list has 6. Looks for new plays every minute.");

  // hidden for five minutes: nothing; back: at once
  const hide = (hidden: boolean) =>
    page.evaluate((h) => {
      Object.defineProperty(document, "visibilityState", { value: h ? "hidden" : "visible", configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await hide(true);
  await page.clock.fastForward(300_000);
  expect(f.asked).toHaveLength(2);
  f.down = true;
  await hide(false);
  await expect.poll(() => f.asked.length).toBe(3);
  await expect(w(page).getByTestId("plays-foot")).toContainText("ESPN did not answer. These are the last plays it gave.");
  await expect(lines(page)).toHaveCount(7);

  // the refresh mark; the play is back, with its mark
  f.down = false;
  f.without = [];
  await page.clock.fastForward(31_000);
  await w(page).getByTestId("plays-refresh").click();
  await expect(lines(page).nth(0)).toHaveAttribute("data-mark", "good");
  await expect(lines(page).nth(0)).not.toHaveAttribute("data-gone", "true");
  await expect(w(page).getByTestId("plays-foot")).toHaveText("Looks for new plays every minute.");
  expect(f.asked).toHaveLength(4);
});

test("once the game is over it keeps its lines and marks and asks no more, also after a reload; another player is asked for once", async ({ page }) => {
  const f = await feed(page);
  await harden(page);
  await lines(page).nth(3).getByTestId("plays-shaky").click();
  f.state = "post";
  await page.clock.fastForward(61_000);
  await expect(w(page)).toHaveAttribute("data-state", "final");
  await expect(w(page).getByTestId("plays-foot")).toHaveText("The game is over. This list stays as it is.");
  await expect(w(page).getByTestId("plays-refresh")).toHaveCount(0);
  const asked = f.asked.length;
  expect(asked).toBe(2);
  await page.clock.fastForward(300_000);
  expect(f.asked).toHaveLength(asked);
  // marks can still be changed
  await lines(page).nth(4).getByTestId("plays-shaky").click();
  await expect(count(page)).toHaveText("7 on the sheet · 5 you trust");

  await whiteboardSaved(page, GAME_DB);
  await page.reload();
  await expect(count(page)).toHaveText("7 on the sheet · 5 you trust", { timeout: 20_000 });
  await page.clock.fastForward(120_000);
  expect(f.asked).toHaveLength(asked);
  await pick(page, "Sam Merrill", "stl");
  await expect(lines(page).first()).toContainText("Bad pass by Kolek", { timeout: 20_000 });
  await page.clock.fastForward(120_000);
  expect(f.asked).toHaveLength(asked + 1);
});

test("before the game: it says so, asks nothing until the start; ESPN down from the first says so", async ({ page }) => {
  const f = await feed(page);
  f.state = "pre";
  await openGameBoard(page, EARLY);
  await page.getByTestId("tools.plays").click();
  await expect(w(page).getByTestId("plays-message")).toHaveText("The game has not started. You can pick a player once it does.", { timeout: 20_000 });
  await page.clock.fastForward(30 * 60_000);
  expect(f.asked).toHaveLength(1);
  f.state = "in";
  await page.clock.fastForward(31 * 60_000);
  await expect(w(page).getByTestId("plays-message")).toHaveText("Pick a player to see his plays.");
  await w(page).getByTestId("plays-player").click();
  await expect(page.getByTestId("plays-menu-player")).toHaveCount(19);

  f.down = true;
  await page.reload();
  await expect(w(page).getByTestId("plays-message")).toHaveText("ESPN did not answer, so there are no plays yet.", { timeout: 20_000 });
});

test("on the whiteboard it asks which game of the day; a drag that starts on a button moves the widget", async ({ page }) => {
  await feed(page);
  await page.clock.install({ time: DURING });
  await openBoard(page);
  await page.getByTestId("tools.plays").click();
  await page.locator(`[data-testid="plays-pick"][data-game="${GAME}"]`).click({ timeout: 20_000 });
  await expect(page.getByTestId("plays-picker")).toHaveCount(0);
  await expect(w(page).getByTestId("plays-title")).toHaveText("Play check · Knicks @ Cavaliers");
  await pick(page, "James Harden", "ast");
  await expect(lines(page)).toHaveCount(7);
  const before = await shape(page);
  const from = await box(lines(page).nth(2).getByTestId("plays-good"));
  await page.mouse.move(from.x + 5, from.y + 5);
  await page.mouse.down();
  await page.mouse.move(from.x + 65, from.y + 45, { steps: 6 });
  await page.mouse.up();
  expect(Math.abs((await shape(page)).x - before.x)).toBeGreaterThan(20);
  await expect(lines(page).nth(2)).not.toHaveAttribute("data-mark", "good");
});
