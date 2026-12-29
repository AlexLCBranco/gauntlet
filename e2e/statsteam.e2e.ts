import { readFile } from "node:fs/promises";
import path from "node:path";

import { openBoard } from "./betsStandIn";
import { pickIn } from "./statsPick";
import { expect, test, type Page } from "./test";

/**
 * The Stats widget for a team, and "without" a player. ESPN is a stand-in answering with saved answers
 * (src/stats/fixtures/wizards.json: the Wizards on 2026-12-22, Anthony Davis out for 4 games).
 */

test.use({ viewport: { width: 1600, height: 1000 } });

async function espn(page: Page) {
  const saved = JSON.parse(await readFile(path.resolve("src/stats/fixtures/wizards.json"), "utf8"));
  await page.route(/^https:\/\/site\.(web\.)?api\.espn\.com\//, (route) => {
    const url = route.request().url();
    const json = saved[url] ?? saved[url.split("?")[0]!];
    const headers = { "Access-Control-Allow-Origin": "*" };
    return json ? route.fulfill({ json, headers }) : route.fulfill({ status: 404, body: "", headers });
  });
  await page.context().route(/^https:\/\/www\.(statmuse|espn)\.com\//, (r) => r.fulfill({ contentType: "text/html", body: "<html><body>stand-in</body></html>" }));
}

const cells = (page: Page, testid: string) => page.getByTestId(testid).evaluateAll((rows) => rows.map((r) => [...r.children].map((c) => c.textContent)));

async function opens(page: Page, target: ReturnType<Page["locator"]>, url: string) {
  const popup = page.context().waitForEvent("page");
  await target.click();
  const tab = await popup;
  expect(tab.url()).toBe(url);
  await tab.close();
}

test("a team's players without Anthony Davis: averages over the games he missed; a click opens the player on ESPN", async ({ page }, info) => {
  await espn(page);
  await openBoard(page);
  await page.getByTestId("tools.stats").click();
  await page.getByTestId("stats-kind-players").click();
  await expect(page.getByTestId("stats-add")).toBeDisabled();
  await expect(page.getByTestId("stats-out")).toBeDisabled();
  await pickIn(page, "team", "Washington Wizards", "wiz");
  await pickIn(page, "out", "Anthony Davis", "davis");
  await expect(page.getByTestId("stats-all")).toBeChecked();
  await page.screenshot({ path: info.outputPath("picker.png") });
  await page.getByTestId("stats-add").click();

  const w = page.getByTestId("stats-widget");
  await expect(w).toHaveAttribute("data-state", "ready");
  await expect(w.getByTestId("stats-title")).toHaveText("Wizards players without Anthony Davis");
  await expect(w.getByTestId("stats-chip")).toHaveText("2026-27 season");
  await expect(w.getByTestId("stats-count")).toHaveText("Average a game, over 4 games that Anthony Davis did not play.");
  const lines = await cells(page, "stats-line");
  expect(lines[0]).toEqual(["Kyshawn George", "4", "33.3", "19.5", "5.5", "6.0"]);
  expect(lines[1]!.slice(0, 2)).toEqual(["AJ Dybantsa", "4"]);
  expect(lines).toHaveLength(12);
  await page.screenshot({ path: info.outputPath("players.png") });
  await opens(page, w.getByTestId("stats-line").first(), "https://www.espn.com/nba/player/_/id/5174563");
});

test("a team's games without him; a click opens the box score, the title the same question on StatMuse", async ({ page }, info) => {
  await espn(page);
  await openBoard(page);
  await page.getByTestId("tools.stats").click();
  await page.getByTestId("stats-kind-games").click();
  // GT-148: a team's numbers, not a player's; the ticks both have stay
  await expect(page.getByTestId("stats-pick-MIN")).toHaveCount(0);
  await expect(page.getByTestId("stats-pick-Result")).toHaveText("Result won or lost, and the score");
  await expect(page.getByTestId("stats-pick-OPP")).toHaveText("OPP points against");
  await expect(page.locator('[data-testid^="stats-pick-"][aria-pressed="true"]')).toHaveText([/^Result/, /^PTS/, /^REB/, /^AST/]);
  await pickIn(page, "team", "Washington Wizards", "wiz");
  await pickIn(page, "out", "Anthony Davis", "davis");
  await page.getByTestId("stats-add").click();
  const w = page.getByTestId("stats-widget");
  await expect(w).toHaveAttribute("data-state", "ready");
  expect(await cells(page, "stats-game")).toEqual([
    ["Dec 18, 2026", "Home", "NY", "Won 108-105", "108", "40", "26"],
    ["Nov 28, 2026", "Home", "ORL", "Lost 91-116", "91", "37", "22"],
    ["Nov 7, 2026", "Away", "OKC", "Lost 75-114", "75", "47", "20"],
    ["Nov 6, 2026", "Away", "ATL", "Lost 132-139", "132", "41", "28"],
  ]);
  expect((await cells(page, "stats-average"))[0]).toEqual(["Average of 4 games", "101.5", "41.3", "24.0"]);
  await page.screenshot({ path: info.outputPath("games.png") });
  await opens(page, w.getByTestId("stats-game").first(), "https://www.espn.com/nba/boxscore/_/gameId/401910135");
  await opens(page, w.getByTestId("stats-title"), "https://www.statmuse.com/nba/ask/wizards-game-log-without-anthony-davis-this-season");
});

test("one player's games without a team-mate: the list is his own team, without himself", async ({ page }) => {
  await espn(page);
  await openBoard(page);
  await page.getByTestId("tools.stats").click();
  await expect(page.getByTestId("stats-all")).not.toBeChecked();
  await pickIn(page, "player", "Kyshawn George", "kysh");
  await expect(page.getByTestId("stats-out")).toBeEnabled();
  await page.getByTestId("stats-out").click();
  await expect(page.getByTestId("stats-out-option").filter({ hasText: "Anthony Davis" })).toHaveCount(1);
  await expect(page.getByTestId("stats-out-option").filter({ hasText: "Kyshawn George" })).toHaveCount(0);
  await pickIn(page, "out", "Anthony Davis", "davis");
  await page.getByTestId("stats-add").click();
  await expect(page.getByTestId("stats-widget")).toHaveAttribute("data-state", "ready");
  await expect(page.getByTestId("stats-title")).toHaveText("Kyshawn George without Anthony Davis");
  expect((await cells(page, "stats-game")).map((r) => r[2])).toEqual(["NY", "ORL", "OKC", "ATL"]);
});

test("GT-148: a team's points for, against and margin; the result can be left out; back to a player drops them", async ({ page }, info) => {
  await espn(page);
  await openBoard(page);
  await page.getByTestId("tools.stats").click();
  await page.getByTestId("stats-kind-games").click();
  await pickIn(page, "team", "Washington Wizards", "wiz");
  await pickIn(page, "out", "Anthony Davis", "davis");
  for (const l of ["OPP", "DIFF", "REB", "AST"]) await page.getByTestId(`stats-pick-${l}`).click();
  await page.screenshot({ path: info.outputPath("window.png") });
  await page.getByTestId("stats-add").click();
  const w = page.getByTestId("stats-widget");
  await expect(w).toHaveAttribute("data-state", "ready");
  const rows = await cells(page, "stats-game");
  expect(rows[0]).toEqual(["Dec 18, 2026", "Home", "NY", "Won 108-105", "108", "105", "+3"]);
  expect(rows[1]).toEqual(["Nov 28, 2026", "Home", "ORL", "Lost 91-116", "91", "116", "-25"]);
  expect((await cells(page, "stats-average"))[0]).toEqual(["Average of 4 games", "101.5", "118.5", "-17.0"]);
  await expect(w.locator(".gst-labels .gst-num", { hasText: "OPP" })).toHaveAttribute("title", "points against");
  await page.screenshot({ path: info.outputPath("card.png") });

  // without the result: its column is gone, nothing else moves
  await w.getByTestId("stats-change").click();
  await page.getByTestId("stats-pick-Result").click();
  await page.getByTestId("stats-change-card").click();
  await expect.poll(async () => (await cells(page, "stats-game"))[0]).toEqual(["Dec 18, 2026", "Home", "NY", "108", "105", "+3"]);
  expect((await cells(page, "stats-average"))[0]).toEqual(["Average of 4 games", "101.5", "118.5", "-17.0"]);

  // the other choices have a player's numbers: only PTS is on both sides
  await w.getByTestId("stats-change").click();
  await page.getByTestId("stats-kind-players").click();
  await expect(page.getByTestId("stats-pick-OPP")).toHaveCount(0);
  await expect(page.getByTestId("stats-pick-MIN")).toHaveCount(1);
  await expect(page.locator('[data-testid^="stats-pick-"][aria-pressed="true"]')).toHaveText([/^PTS/]);
});
