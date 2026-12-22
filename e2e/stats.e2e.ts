import { readFile } from "node:fs/promises";
import path from "node:path";

import { openBoard } from "./betsStandIn";
import { whiteboardSaved } from "./helpers";
import { expect, test, type Page } from "./test";

/**
 * GT-35: the Stats widget (src/stats/): a player's last games from ESPN's game log as a small table. ESPN is a
 * stand-in here, answering with saved answers (src/stats/fixtures/: Victor Wembanyama, asked 2026-12-10); a real
 * ESPN is never asked in tests (e2e/test.ts turns it away). StatMuse's and ESPN's own pages are stand-ins too.
 */

test.use({ viewport: { width: 1600, height: 1000 } });

const FIXTURES = path.resolve("src/stats/fixtures");
const GAMELOG = /^https:\/\/site\.web\.api\.espn\.com\/apis\/common\/v3\/sports\/basketball\/nba\/athletes\/(\d+)\/gamelog/;

interface Espn {
  /** Every ESPN request, in order (path and query). */
  asked: string[];
  /** ESPN is down: every request fails. */
  down: boolean;
  /** Changes made to the saved answers before they are sent (a later answer with other numbers). */
  edit: ((season: string, json: any) => void) | null;
}

async function espn(page: Page): Promise<Espn> {
  const e: Espn = { asked: [], down: false, edit: null };
  const read = async (name: string) => JSON.parse(await readFile(path.join(FIXTURES, `${name}.json`), "utf8"));
  await page.route("https://site.web.api.espn.com/**", async (route) => {
    const url = new URL(route.request().url());
    e.asked.push(url.pathname + url.search);
    if (e.down) return route.fulfill({ status: 503, body: "" });
    const headers = { "Access-Control-Allow-Origin": "*" };
    if (url.pathname.endsWith("/search")) return route.fulfill({ json: await read("search-wemb"), headers });
    const m = GAMELOG.exec(url.href);
    if (!m || m[1] !== "5104157") return route.fulfill({ status: 404, body: "", headers });
    const season = url.searchParams.get("season") ?? "2027";
    if (season !== "2027" && season !== "2026") return route.fulfill({ json: { ...(await read("gamelog-2026")), events: {}, seasonTypes: [] }, headers });
    const json = await read(`gamelog-${season}`);
    e.edit?.(season, json);
    return route.fulfill({ json, headers });
  });
  // StatMuse's and ESPN's own pages (the title's and a row's new tabs)
  await page.context().route(/^https:\/\/www\.(statmuse|espn)\.com\//, (r) => r.fulfill({ contentType: "text/html", body: "<html><body>stand-in</body></html>" }));
  return e;
}

const statsShapes = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "player-stats"));
const shapeOf = (page: Page, id: string) => page.evaluate((id) => (window as any).editor.getShape(id), id);
const widget = (page: Page, id: string) => page.locator(`[id="${id}"] [data-testid="stats-widget"]`);
const rows = (page: Page, id: string) =>
  widget(page, id)
    .getByTestId("stats-game")
    .evaluateAll((as) => as.map((a) => [...a.children].map((c) => c.textContent)));

/** A Stats widget for Wembanyama, his last 2 games against the Celtics, placed with the API and drawn. */
async function place(page: Page, props: Record<string, unknown> = {}) {
  const id = "shape:stats";
  await page.evaluate(
    ({ id, props }) =>
      void (window as any).editor.createShape({ id, type: "player-stats", x: 200, y: 150, props: { espn: "5104157", player: "Victor Wembanyama", opp: "BOS", last: 2, ...props } }),
    { id, props },
  );
  await expect(widget(page, id)).not.toHaveAttribute("data-state", "loading");
  return id;
}

test("the Stats button asks for a player, a team and how many games; the widget shows one row per game and an Average row, reaching back a season; one undo step", async ({ page }) => {
  const e = await espn(page);
  await openBoard(page);
  const order = await page.locator('[data-testid^="tools."]').evaluateAll((els) => els.map((x) => x.getAttribute("data-testid")));
  expect(order.indexOf("tools.stats")).toBe(order.indexOf("tools.injuries") + 1);
  await expect(page.getByTestId("tools.stats")).toHaveAttribute("title", "Stats — N");

  await page.getByTestId("tools.stats").click();
  await expect(page.getByTestId("stats-picker")).toBeVisible();
  await expect(page.getByTestId("stats-add")).toBeDisabled();
  await page.getByTestId("stats-player").fill("wemb");
  await page.getByTestId("stats-found").filter({ hasText: "Victor Wembanyama" }).click();
  await expect(page.getByTestId("stats-picked")).toHaveText("Picked: Victor Wembanyama");
  await page.getByTestId("stats-opp").selectOption({ label: "Boston Celtics" });
  await page.getByTestId("stats-last").fill("2");
  await page.getByTestId("stats-pick-BLK").click();
  await page.getByTestId("stats-add").click();

  await expect.poll(async () => (await statsShapes(page)).length).toBe(1);
  const id = (await statsShapes(page))[0].id as string;
  const w = widget(page, id);
  await expect(w).toHaveAttribute("data-state", "ready");
  await expect(w.getByTestId("stats-title")).toHaveText("Victor Wembanyama vs Celtics");
  await expect(w.getByTestId("stats-chip")).toHaveText("Last 2 games");
  // this season has one game against Boston: the season before is asked for the second
  expect(e.asked.filter((a) => a.includes("/gamelog"))).toEqual([
    "/apis/common/v3/sports/basketball/nba/athletes/5104157/gamelog",
    "/apis/common/v3/sports/basketball/nba/athletes/5104157/gamelog?season=2026",
  ]);
  // day (as the NBA dates it), home or away, the other team, the result, then the numbers asked for
  expect(await rows(page, id)).toEqual([
    ["Nov 29, 2026", "Home", "BOS", "Won 126-105", "31", "40", "10", "3", "7"],
    ["Mar 10, 2026", "Home", "BOS", "Won 125-116", "37", "39", "11", "3", "2"],
  ]);
  const avg = await w.getByTestId("stats-average").evaluate((a) => [...a.children].map((c) => c.textContent));
  expect(avg).toEqual(["Average of 2 games", "34.0", "39.5", "10.5", "3.0", "4.5"]);
  // GT-58: no line explaining the short names; each column head says its full word on hover
  await expect(w.getByTestId("stats-legend")).toHaveCount(0);
  await expect(w).not.toContainText("= minutes");
  await expect(w.locator(".gst-labels .gst-num", { hasText: /^REB$/ })).toHaveAttribute("title", "rebounds");
  await expect(w).toContainText("Click a game to see its full box score on ESPN.");
  await expect(w.getByTestId("stats-asof")).toHaveText(/^Numbers from ESPN on [A-Z][a-z]{2} \d{1,2}, \d{4}\.$/);

  // the numbers are kept with the widget, with the day they are from
  const shape = await shapeOf(page, id);
  expect(shape.props).toMatchObject({ espn: "5104157", player: "Victor Wembanyama", opp: "BOS", last: 2, stats: ["MIN", "PTS", "REB", "AST", "BLK"] });
  expect(shape.props.games.map((g: any) => g.id)).toEqual(["401910052", "401810797"]);
  expect(Date.now() - Date.parse(shape.props.asOf)).toBeLessThan(60_000);
  // inside the window, its box the size of what is drawn, selected
  const box = (await w.boundingBox())!;
  const shapeBox = (await page.locator(`[id="${id}"]`).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(1600);
  expect(box.y + box.height).toBeLessThanOrEqual(1000);
  expect(Math.abs(box.width - shapeBox.width)).toBeLessThan(2);
  expect(Math.abs(box.height - shapeBox.height)).toBeLessThan(2);
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds())).toEqual([id]);

  // one undo step takes it away
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await statsShapes(page)).length).toBe(0);
});

test("it scales by its corner like a Slate: the table grows with the box", async ({ page }) => {
  await espn(page);
  await openBoard(page);
  const id = await place(page);
  const w = widget(page, id);
  await expect(w).toHaveAttribute("data-state", "ready");
  const before = await shapeOf(page, id);
  const cellBefore = (await w.getByTestId("stats-game").first().boundingBox())!;
  await page.evaluate((id) => void (window as any).editor.select(id), id);
  // drag the bottom-right corner handle out
  const sel = (await page.locator(`[id="${id}"]`).boundingBox())!;
  await page.mouse.move(sel.x + sel.width, sel.y + sel.height);
  await page.mouse.down();
  await page.mouse.move(sel.x + sel.width * 1.5, sel.y + sel.height * 1.5, { steps: 8 });
  await page.mouse.up();
  const after = await shapeOf(page, id);
  expect(after.props.scale / before.props.scale).toBeGreaterThan(1.3);
  expect(after.props.w / before.props.w).toBeCloseTo(after.props.scale / before.props.scale, 2);
  const cellAfter = (await w.getByTestId("stats-game").first().boundingBox())!;
  expect(cellAfter.width / cellBefore.width).toBeCloseTo(after.props.scale / before.props.scale, 1);
  const box = (await w.boundingBox())!;
  const shapeBox = (await page.locator(`[id="${id}"]`).boundingBox())!;
  expect(Math.abs(box.width - shapeBox.width)).toBeLessThan(2);
  expect(Math.abs(box.height - shapeBox.height)).toBeLessThan(2);
});

test("⟳ gets the numbers again; when ESPN does not answer, the last numbers stay and it says so; a reload keeps them", async ({ page }) => {
  const e = await espn(page);
  await openBoard(page);
  const id = await place(page);
  const w = widget(page, id);
  await expect(w).toHaveAttribute("data-state", "ready");
  const firstAsOf = (await shapeOf(page, id)).props.asOf;

  // ESPN has a new number for the last game
  e.edit = (season, json) => {
    if (season !== "2027") return;
    for (const t of json.seasonTypes) for (const c of t.categories) for (const ev of c.events) if (ev.eventId === "401910052") ev.stats[13] = "41";
  };
  const asked = e.asked.length;
  await w.getByTestId("stats-refresh").click();
  await expect.poll(async () => (await rows(page, id))[0]?.[5]).toBe("41");
  expect(e.asked.length).toBeGreaterThan(asked);
  expect((await shapeOf(page, id)).props.asOf >= firstAsOf).toBe(true);
  await expect(w).toHaveAttribute("data-state", "ready");

  // ESPN down: the numbers stay, and the widget says so
  e.down = true;
  await w.getByTestId("stats-refresh").click();
  await expect(w).toHaveAttribute("data-state", "old");
  await expect(w.getByTestId("stats-asof")).toHaveText(/^ESPN did not answer\. These are the numbers from [A-Z][a-z]{2} \d{1,2}, \d{4}\.$/);
  expect((await rows(page, id))[0]?.[5]).toBe("41");
  expect(await rows(page, id)).toHaveLength(2);

  // a reload draws the kept numbers without asking ESPN
  await whiteboardSaved(page);
  const askedBefore = e.asked.length;
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(widget(page, id)).toHaveAttribute("data-state", "ready");
  expect((await rows(page, id))[0]?.[5]).toBe("41");
  expect(e.asked.length).toBe(askedBefore);
});

test("made while ESPN does not answer: it says so with Try again, and fills in once ESPN answers", async ({ page }) => {
  const e = await espn(page);
  e.down = true;
  await openBoard(page);
  const id = await place(page);
  const w = widget(page, id);
  await expect(w).toHaveAttribute("data-state", "failed");
  await expect(w.getByTestId("stats-message")).toContainText("ESPN did not answer, so there are no numbers yet.");
  e.down = false;
  await w.getByTestId("stats-retry").click();
  await expect(w).toHaveAttribute("data-state", "ready");
  expect(await rows(page, id)).toHaveLength(2);
});

test("no games against that team: it says so in plain words", async ({ page }) => {
  const e = await espn(page);
  // ESPN's answers with no games in them
  e.edit = (_, json) => void (json.seasonTypes = []);
  await openBoard(page);
  const id = await place(page, { opp: "TOR", last: 3 });
  const w = widget(page, id);
  await expect(w).toHaveAttribute("data-state", "empty");
  await expect(w.getByTestId("stats-message")).toHaveText("Victor Wembanyama has no games against the Raptors in the last 5 seasons.");
  // every season ESPN lists was looked at
  expect(e.asked.filter((a) => a.includes("/gamelog")).map((a) => new URL(a, "https://x").searchParams.get("season"))).toEqual([null, "2026", "2025", "2024"]);
});

test("the title and StatMuse ↗ open the question on StatMuse; a game's row opens its box score on ESPN; the widget stays put", async ({ page, context }) => {
  await espn(page);
  await openBoard(page);
  const id = await place(page);
  const w = widget(page, id);
  await expect(w).toHaveAttribute("data-state", "ready");
  await page.evaluate(() => void (window as any).editor.selectNone());
  const before = await shapeOf(page, id);
  for (const [target, url] of [
    [w.getByTestId("stats-title"), "https://www.statmuse.com/nba/ask/victor-wembanyama-stats-last-2-games-vs-celtics"],
    [w.getByTestId("stats-statmuse"), "https://www.statmuse.com/nba/ask/victor-wembanyama-stats-last-2-games-vs-celtics"],
    [w.getByTestId("stats-game").nth(1), "https://www.espn.com/nba/boxscore/_/gameId/401810797"],
  ] as const) {
    const popup = context.waitForEvent("page");
    await target.click();
    const tab = await popup;
    expect(tab.url()).toBe(url);
    await tab.close();
  }
  const after = await shapeOf(page, id);
  expect([after.x, after.y]).toEqual([before.x, before.y]);
});

test("statmuse-builder's 'Put on whiteboard' text pastes as a Stats widget, with the numbers it asked for", async ({ page }) => {
  await espn(page);
  await openBoard(page);
  const text = JSON.stringify({ gauntlet: "stats", v: 1, espn: "5104157", player: "Victor Wembanyama", opp: "Celtics", last: 1, stats: ["PTS", "REB"], statmuse: "https://www.statmuse.com/nba/ask/wemby-vs-celtics" });
  await page.evaluate((text) => {
    const dt = new DataTransfer();
    dt.setData("text/plain", text);
    document.body.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  }, text);
  await expect.poll(async () => (await statsShapes(page)).length).toBe(1);
  const id = (await statsShapes(page))[0].id as string;
  await expect(widget(page, id)).toHaveAttribute("data-state", "ready");
  expect(await rows(page, id)).toEqual([["Nov 29, 2026", "Home", "BOS", "Won 126-105", "40", "10"]]);
  await expect(widget(page, id).getByTestId("stats-chip")).toHaveText("Last 1 game");
  await expect(widget(page, id).getByTestId("stats-title")).toHaveAttribute("href", "https://www.statmuse.com/nba/ask/wemby-vs-celtics");
  // any other text is not a Stats widget
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.setData("text/plain", '{"gauntlet":"stats","v":1}');
    document.body.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await page.waitForTimeout(300);
  expect((await statsShapes(page)).length).toBe(1);
});
