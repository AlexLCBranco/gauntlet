import { readFile } from "node:fs/promises";
import path from "node:path";

import { openBoard } from "./betsStandIn";
import { pickIn } from "./statsPick";
import { expect, test, type Page } from "./test";

/**
 * GT-125: "Change" on a stats card opens the Stats window with that card's answers. ESPN is a stand-in answering with
 * saved answers (src/stats/fixtures/: the Wizards on 2026-12-22, Wembanyama on 2026-12-10).
 */

test.use({ viewport: { width: 1600, height: 1000 } });

async function espn(page: Page) {
  const read = async (name: string) => JSON.parse(await readFile(path.resolve(`src/stats/fixtures/${name}.json`), "utf8"));
  const saved = await read("wizards");
  const asked: string[] = [];
  await page.route(/^https:\/\/site\.(web\.)?api\.espn\.com\//, async (route) => {
    const url = route.request().url();
    asked.push(url);
    const wemby = /\/5104157\/gamelog(?:\?season=(\d+))?$/.exec(url);
    const json = wemby ? await read(`gamelog-${wemby[1] ?? "2027"}`) : (saved[url] ?? saved[url.split("?")[0]!]);
    const headers = { "Access-Control-Allow-Origin": "*" };
    return json ? route.fulfill({ json, headers }) : route.fulfill({ status: 404, body: "", headers });
  });
  return asked;
}

const cards = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "player-stats"));
const card = (page: Page, id: string) => page.locator(`[id="${id}"] [data-testid="stats-widget"]`);
const heads = (page: Page, id: string) => card(page, id).locator(".gst-labels .gst-num").allTextContents();

async function place(page: Page, props: Record<string, unknown>, at = { x: 200, y: 150 }) {
  await page.evaluate(({ props, at }) => void (window as any).editor.createShape({ id: "shape:stats", type: "player-stats", ...at, props }), { props, at });
  await expect(card(page, "shape:stats")).toHaveAttribute("data-state", "ready");
  await expect.poll(async () => (await cards(page))[0].props.scale).toBeGreaterThan(0);
  return "shape:stats";
}
const WEMBY = { espn: "5104157", player: "Victor Wembanyama", opp: "BOS", last: 2, stats: ["PTS", "REB", "AST"] };
const WIZARDS = { kind: "players", team: "WSH", out: [{ espn: "6583", name: "Anthony Davis" }], last: 0, stats: ["MIN", "PTS"] };

test("Change, add steals, Change this card: STL in place, the same spot and size, ESPN not asked again; one undo step", async ({ page }, info) => {
  const asked = await espn(page);
  await openBoard(page);
  const id = await place(page, WEMBY);
  const before = (await cards(page))[0];
  const gamelogs = () => asked.filter((a) => a.includes("/gamelog")).length;
  const had = gamelogs();

  await card(page, id).getByTestId("stats-change").click();
  await expect(page.getByTestId("stats-player")).toHaveValue("Victor Wembanyama");
  await expect(page.getByTestId("stats-opp")).toHaveValue("Boston Celtics");
  await expect(page.getByTestId("stats-last")).toHaveValue("2");
  await expect(page.getByTestId("stats-all")).not.toBeChecked();
  await expect(page.locator('[data-testid^="stats-pick-"][aria-pressed="true"]')).toHaveCount(3);
  await page.screenshot({ path: info.outputPath("window.png") });
  await page.getByTestId("stats-pick-STL").click();
  await page.getByTestId("stats-change-card").click();

  await expect.poll(() => heads(page, id)).toEqual(["PTS", "REB", "AST", "STL"]);
  await expect(page.getByTestId("stats-picker")).toHaveCount(0);
  const after = await cards(page);
  expect(after).toHaveLength(1);
  expect([after[0].x, after[0].y, after[0].props.scale]).toEqual([before.x, before.y, before.props.scale]);
  expect(gamelogs()).toBe(had);
  await page.screenshot({ path: info.outputPath("changed.png") });

  await page.keyboard.press("Control+z");
  await expect.poll(() => heads(page, id)).toEqual(["PTS", "REB", "AST"]);
  expect(await cards(page)).toHaveLength(1);
});

test("changed to other games: ESPN is asked for them; undo brings the old numbers back, redo the new", async ({ page }) => {
  await espn(page);
  await openBoard(page);
  const id = await place(page, WEMBY);
  const games = card(page, id).getByTestId("stats-game");
  await expect(games).toHaveCount(2);
  await card(page, id).getByTestId("stats-change").click();
  await pickIn(page, "opp", "Any team", "");
  await page.getByTestId("stats-last").fill("4");
  await page.getByTestId("stats-change-card").click();
  await expect(games).toHaveCount(4);
  await expect(card(page, id).getByTestId("stats-title")).toHaveText("Victor Wembanyama");
  await page.keyboard.press("Control+z");
  await expect(games).toHaveCount(2);
  await expect(card(page, id)).toHaveAttribute("data-state", "ready");
  await page.keyboard.press("Control+Shift+z");
  await expect(games).toHaveCount(4);
});

test("Add as a new card: this one stays, the new one is beside it, as large; one undo step takes it away", async ({ page }, info) => {
  await espn(page);
  await openBoard(page);
  const id = await place(page, WEMBY);
  const before = (await cards(page))[0];
  await card(page, id).getByTestId("stats-change").click();
  await page.getByTestId("stats-pick-STL").click();
  await pickIn(page, "opp", "Any team", "");
  await page.getByTestId("stats-add").click();
  await expect.poll(async () => (await cards(page)).length).toBe(2);
  const made = (await cards(page)).find((s: any) => s.id !== id).id as string;
  await expect(card(page, made)).toHaveAttribute("data-state", "ready");
  await expect.poll(() => heads(page, made)).toEqual(["PTS", "REB", "AST", "STL"]);
  await expect.poll(async () => (await cards(page)).find((s: any) => s.id === made).props.scale).toBe(before.props.scale);
  expect(await heads(page, id)).toEqual(["PTS", "REB", "AST"]);
  expect((await cards(page)).find((s: any) => s.id === id)).toMatchObject({ x: before.x, y: before.y });
  const a = (await card(page, id).boundingBox())!;
  const b = (await card(page, made).boundingBox())!;
  expect(b.x).toBeGreaterThan(a.x + a.width);
  expect(Math.abs(b.y - a.y)).toBeLessThan(1);
  expect(b.x + b.width).toBeLessThanOrEqual(1600);
  await page.screenshot({ path: info.outputPath("two.png") });
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await cards(page)).map((s: any) => s.id)).toEqual([id]);
});

test("a team's card, from its right-click menu: every answer is filled in; Cancel changes nothing", async ({ page }) => {
  await espn(page);
  await openBoard(page);
  const id = await place(page, WIZARDS);
  const before = (await cards(page))[0];
  await card(page, id).getByTestId("stats-line").first().click({ button: "right" });
  await page.getByRole("menuitem", { name: "Change" }).or(page.locator(".gw-pop").getByText("Change", { exact: true })).first().click();
  await expect(page.getByTestId("stats-kind-players")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("stats-team")).toHaveValue("Washington Wizards");
  await expect(page.getByTestId("stats-out")).toHaveValue("Anthony Davis");
  await expect(page.getByTestId("stats-out")).toHaveAttribute("data-value", "6583");
  // still him once ESPN has given the team's players
  await page.getByTestId("stats-out").click();
  await expect.poll(() => page.getByTestId("stats-out-option").count()).toBeGreaterThan(5);
  await expect(page.locator('[data-testid="stats-out-option"][aria-selected="true"]')).toHaveText("Anthony Davis");
  await expect(page.getByTestId("stats-out")).toHaveAttribute("data-value", "6583");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("stats-all")).toBeChecked();
  await page.getByTestId("stats-pick-STL").click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByTestId("stats-picker")).toHaveCount(0);
  expect(await cards(page)).toEqual([before]);
});
