import { box, whiteboardSaved } from "./helpers";
import { BEFORE, DAY, feed, GAME, GAME_DB, line, shapes, w, type Feed } from "./rostersStandIn";
import { expect, test, type Page } from "./test";

/**
 * GT-132: a game board has its rosters on page 1 by itself, once, and they stop at the game's start (GT-81). The game is
 * the real Knicks @ Cavaliers of 21 December 2026, made one still to come; Hoop Rotations and ESPN are stand-ins.
 */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const AFTER = new Date("2026-12-22T01:30:00Z");

async function start(page: Page, at = BEFORE): Promise<Feed> {
  const raw = await (await page.request.get("/calendar/data/schedule.json")).json();
  const g = raw.leagueSchedule.gameDates.flatMap((d: any) => d.games).find((x: any) => x.gameId === GAME);
  Object.assign(g, { gameStatus: 1, gameStatusText: "7:00 pm ET" });
  g.awayTeam.score = g.homeTeam.score = 0;
  await page.context().route("**/calendar/data/schedule.json**", (r) => r.fulfill({ json: raw }));
  await page.context().route("**/calendar/api/odds**", (r) => r.fulfill({ json: { date: DAY, games: {}, finals: {}, live: false } }));
  const f = await feed(page);
  await page.clock.install({ time: at });
  return f;
}
const drawn = async (page: Page) => {
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
};
/** A board made by a click, as from a link to a game with none. */
async function make(page: Page) {
  await page.goto(`/?game=${GAME}`);
  await page.getByTestId("new-game-board-make").click();
  await drawn(page);
}
/** A board from before this: its line in the list says nothing of rosters. */
async function old(page: Page) {
  await page.goto("/library/");
  await page.evaluate(([id, day]) => localStorage.setItem("gauntlet:game-boards", JSON.stringify({ [id!]: { away: "Knicks", home: "Cavaliers", day, made: 1 } })), [GAME, DAY]);
}
const ready = (page: Page) => expect(page.getByTestId("game-bar-card")).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
const status = async (page: Page, name: string) => (await shapes(page))[0].props.kept?.away.find((l: any) => l.name === name)?.status;
async function reload(page: Page) {
  await whiteboardSaved(page, GAME_DB);
  await page.reload();
  await drawn(page);
  await ready(page);
}
async function gone(page: Page) {
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.deleteShapes(e.getCurrentPageShapes().filter((s: any) => s.type === "rosters").map((s: any) => s.id));
  });
  for (let i = 0; i < 2; i++) {
    await reload(page);
    await page.waitForTimeout(1000);
    expect(await shapes(page)).toHaveLength(0);
  }
}

test("GT-132: a new game board has both rosters at the top left of page 1; no undo takes them off; once deleted they stay away", async ({ page }, info) => {
  await start(page);
  await make(page);
  await expect(line(page, "Brunson")).toBeVisible({ timeout: 20_000 });
  const [s] = await shapes(page);
  expect([s.x, s.props.game, s.props.full, Math.round(s.props.w)]).toEqual([8, GAME, false, 555]); // GT-143
  const menuButton = await box(page.locator(".tlui-menu-zone"));
  const at = await box(w(page));
  expect(at.y - menuButton.y - menuButton.height).toBeGreaterThanOrEqual(0);
  expect(at.y - menuButton.y - menuButton.height).toBeLessThan(12);
  expect(at.y + at.height).toBeLessThan(1000);
  await page.screenshot({ path: info.outputPath("new.png") });
  await page.evaluate(() => void (window as any).editor.undo());
  expect(await shapes(page)).toHaveLength(1);
  // a second page has none, and opening the board again adds no other
  await page.getByRole("button", { name: "Next page" }).click();
  expect(await shapes(page)).toHaveLength(0);
  await page.getByRole("button", { name: "Previous page" }).click();
  await reload(page);
  await expect(line(page, "Brunson")).toBeVisible({ timeout: 20_000 });
  expect(await shapes(page)).toHaveLength(1);
  await gone(page);
});

test("GT-132: a board from before gets them in a free place before the game starts, on page 1 also from page 2; deleted, they stay away", async ({ page }, info) => {
  await start(page, AFTER);
  await old(page);
  // seen first after the start: nothing is put there
  await page.goto(`/?game=${GAME}`);
  await drawn(page);
  await ready(page);
  await page.waitForTimeout(1000);
  expect(await shapes(page)).toHaveLength(0);
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.createShape({ type: "geo", x: 240, y: 70, props: { w: 300, h: 200 } });
  });
  await page.getByRole("button", { name: "Next page" }).click();
  await whiteboardSaved(page, GAME_DB);

  await page.clock.setSystemTime(BEFORE);
  await page.reload();
  await drawn(page);
  await expect(page.getByTestId("page-position")).toContainText("2 / 2");
  await ready(page);
  await page.waitForTimeout(500);
  expect(await shapes(page)).toHaveLength(0);
  await page.getByRole("button", { name: "Previous page" }).click();
  await expect(line(page, "Brunson")).toBeVisible({ timeout: 20_000 });
  await page.screenshot({ path: info.outputPath("old.png") });
  const [mine, put] = await page.evaluate(() => {
    const e = (window as any).editor;
    const at = (type: string) => e.getShapePageBounds(e.getCurrentPageShapes().find((s: any) => s.type === type).id);
    return [at("geo"), at("rosters")].map((b: any) => [b.x, b.y, b.maxX, b.maxY]);
  });
  expect([mine![0], mine![1]]).toEqual([240, 70]);
  expect([put![0]! >= mine![2]! || put![1]! >= mine![3]!, put![2]! <= 1600]).toEqual([true, true]);
  await gone(page);
});

for (const kind of ["new", "old"] as const)
  test(`GT-132: the rosters put there by themselves stop at the game's start (${kind} board)`, async ({ page }) => {
    const f = await start(page);
    if (kind === "new") await make(page);
    else {
      await old(page);
      await page.goto(`/?game=${GAME}`);
      await drawn(page);
    }
    await expect(line(page, "Brunson")).toBeVisible({ timeout: 20_000 });
    await expect.poll(() => status(page, "Brunson")).toBe("out");
    await whiteboardSaved(page, GAME_DB);
    // the game has started, and ESPN's list has nobody any more
    f.hurt = [];
    f.stamp = "two";
    await page.clock.setSystemTime(AFTER);
    const asked = f.injuriesAsked;
    await reload(page);
    await expect(line(page, "Brunson")).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(1000);
    expect(await status(page, "Brunson")).toBe("out");
    await expect(line(page, "Brunson")).toContainText("Out");
    expect(f.injuriesAsked).toBe(asked);
  });
