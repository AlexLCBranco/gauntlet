import { openBoard } from "./betsStandIn";
import { whiteboardSaved } from "./helpers";
import { openGameBoard } from "./rostersStandIn";
import { addPlayer, BRUNSON, GAME, openPicker, rotations, shapes, w } from "./rotationsStandIn";
import { expect, test, type Page } from "./test";

/**
 * GT-124: the Rotations widget (src/rotations/): a player's rotation bars, one game's chart, first changes, drawn by
 * Hoop Rotations' own kit from a saved copy of it and its data (rotationsStandIn.ts). Fresh browser profile.
 */
test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1600, height: 1000 } });

const rows = (page: Page) => w(page).locator('[data-testid="game-row"], [data-testid="out-row"]');
const reload = async (page: Page) => {
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
};
/** The pictures kept in this browser, by what they show. */
const pictures = (page: Page) =>
  page.evaluate(async () => {
    const done = <T>(r: IDBRequest<T>) => new Promise<T>((ok) => (r.onsuccess = () => ok(r.result)));
    // not made here: the app makes its own
    if (!(await indexedDB.databases()).some((d) => d.name === "gauntlet-rotations")) return {};
    const db = await done(indexedDB.open("gauntlet-rotations", 1));
    const store = db.transaction("pictures").objectStore("pictures");
    const [keys, all] = await Promise.all([done(store.getAllKeys()), done(store.getAll())]);
    db.close();
    return Object.fromEntries(keys.map((k, i) => [String(k), all[i].html as string]));
  });
/** The last picture of every widget is kept (it is, a moment after it was drawn, with the mouse away). */
const picturesKept = (page: Page, n: number) => expect.poll(async () => Object.keys(await pictures(page)).length).toBe(n);
const changeFromMenu = async (page: Page, label: string | RegExp) => {
  const b = (await w(page).getByTestId("rotations-title").boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { button: "right" });
  await page.getByRole("menuitem", { name: label }).click();
};
const sized = async (page: Page) => {
  await expect.poll(async () => (await shapes(page))[0]!.props.scale).toBeGreaterThan(0);
  return (await shapes(page))[0]!;
};
/** The widget's bottom right corner dragged until it is `to` as large. */
async function resize(page: Page, to: number) {
  await page.waitForTimeout(300);
  const b = (await w(page).boundingBox())!;
  await page.mouse.move(b.x + b.width, b.y + b.height);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * to, b.y + b.height * to, { steps: 8 });
  await page.mouse.up();
}

test("a player's bars in three clicks; the range and the player change from its menu; at 60% a stint still says what it is; a game opens in a new tab, and a drag from it moves the widget", async ({ page, context }) => {
  const s = await rotations(page);
  await openBoard(page);
  await page.waitForTimeout(500);
  expect(s.asked, "a page without the widget asks nothing").toEqual([]);

  await addPlayer(page);
  await expect(w(page).getByTestId("player-title")).toContainText(BRUNSON);
  await expect(w(page).getByTestId("rotations-title")).toHaveText("Rotation bars · last 10 games");
  await expect(rows(page)).toHaveCount(10);
  const shape = await sized(page);
  const box = (await w(page).boundingBox())!;
  expect(Math.abs(box.width - shape.props.w)).toBeLessThan(1);
  expect(Math.abs(box.height - shape.props.h)).toBeLessThan(1);
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds())).toEqual([shape.id]);

  await changeFromMenu(page, "Last 5 games");
  await expect(rows(page)).toHaveCount(5);
  await changeFromMenu(page, "Show something else…");
  await page.getByTestId("rotations-search").fill("hart");
  await page.getByTestId("rotations-player").first().click();
  await expect(w(page).getByTestId("player-title")).toContainText("Josh Hart");
  await expect(rows(page), "the range stays").toHaveCount(5);
  await page.keyboard.press("Control+z");
  await expect(w(page).getByTestId("player-title")).toContainText(BRUNSON);
  expect(await shapes(page)).toHaveLength(1);

  const before = (await sized(page)).props;
  await resize(page, 0.6);
  const after = (await shapes(page))[0]!.props;
  expect(after.scale / before.scale).toBeGreaterThan(0.5);
  expect(after.scale / before.scale).toBeLessThan(0.7);
  await w(page).locator('[data-testid="game-row"] [data-testid="pl-stint"]').first().hover();
  await expect(w(page).getByTestId("readout")).toContainText("→");

  await page.evaluate(() => (window as any).editor.selectNone());
  const popup = context.waitForEvent("page");
  const row = (await w(page).getByTestId("game-row").first().locator(".num").first().boundingBox())!;
  await page.mouse.click(row.x + row.width / 2, row.y + row.height / 2);
  const tab = await popup;
  expect(tab.url()).toMatch(/^https:\/\/rotationkit\.vercel\.app\/.*00226/);
  await tab.close();
  const from = (await shapes(page))[0]!;
  await page.mouse.move(row.x + 5, row.y + 5);
  await page.mouse.down();
  await page.mouse.move(row.x + 65, row.y + 45, { steps: 6 });
  await page.mouse.up();
  const to = (await shapes(page))[0]!;
  expect(to.x - from.x).toBeGreaterThan(40);
  expect(to.y - from.y).toBeGreaterThan(20);
  await page.waitForTimeout(300);
  expect(context.pages()).toHaveLength(1);
});

test("one game in three clicks (pointing at the team is enough); the chart's readout is as large as the widget, down to half", async ({ page }) => {
  // the saved games end on 23 December: a later game that has been played by now would be in the list too
  await page.clock.setFixedTime(new Date("2026-12-25T15:00:00Z"));
  await rotations(page);
  await openBoard(page);
  await openPicker(page, "game");
  await page.locator('[data-testid="rotations-team"][data-key="NYK"]').hover();
  await expect(page.getByTestId("rotations-games")).toHaveAttribute("data-team", "NYK");
  const games = page.getByTestId("rotations-game");
  await expect(games).toHaveCount(12);
  // newest first
  await expect(games.first()).toContainText("Jazz @ Knicks");
  await expect(games.first()).toContainText("Dec 23");
  await page.locator(`[data-testid="rotations-game"][data-key="${GAME}"]`).click();
  await expect(w(page)).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
  await expect(w(page).getByTestId("game-chart")).toBeVisible();
  // the team it was found by has its rows first
  await expect(w(page).getByTestId("gc-player-row").first()).toContainText(/Brunson|Towns|Bridges|Hart|Anunoby/);
  await sized(page);

  const tipHeight = async () => {
    await page.mouse.move(5, 500);
    const track = (await w(page).locator('[data-testid="gc-player-row"] .gc-track').first().boundingBox())!;
    await page.mouse.move(track.x + track.width * 0.1, track.y + track.height / 2, { steps: 3 });
    const tip = page.getByTestId("chart-tip");
    await expect(tip).toBeVisible();
    return (await tip.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)) as number;
  };
  // a click pins the line there, a second one lets it go
  await tipHeight();
  const track = (await w(page).locator('[data-testid="gc-player-row"] .gc-track').first().boundingBox())!;
  await page.mouse.click(track.x + track.width * 0.1, track.y + track.height / 2);
  await page.mouse.move(5, 500);
  await expect(w(page).getByTestId("cursor-line")).toBeVisible();
  await page.mouse.click(track.x + track.width * 0.1, track.y + track.height / 2);
  await page.mouse.move(5, 500);
  await expect(w(page).getByTestId("cursor-line")).toHaveCount(0);
  const scale = async () => (await shapes(page))[0]!.props.scale as number;
  expect(Math.abs((await tipHeight()) - (await scale()))).toBeLessThan(0.05);
  await page.mouse.move(5, 500);
  await resize(page, 0.6);
  expect(Math.abs((await tipHeight()) - Math.max(0.5, await scale()))).toBeLessThan(0.05);
});

test("the keys alone: a team's games by typing its name; a team's and a player's first changes", async ({ page }) => {
  // the saved games end on 23 December: a later game that has been played by now would be in the list too
  await page.clock.setFixedTime(new Date("2026-12-25T15:00:00Z"));
  await rotations(page);
  await openBoard(page);
  await page.keyboard.press("q");
  await expect(page.getByTestId("rotations-picker")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("rotations-search")).toBeFocused();
  await page.keyboard.type("knick");
  await expect(page.getByTestId("rotations-game")).toHaveCount(12);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(w(page)).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
  expect((await shapes(page))[0]!.props).toMatchObject({ view: "game", team: "NYK", game: GAME, name: "Knicks @ Cavaliers" });
  await picturesKept(page, 1);
  await page.keyboard.press("Delete");
  await expect(w(page)).toHaveCount(0);

  await openPicker(page, "first");
  await page.locator('[data-testid="rotations-team"][data-key="NYK"]').click();
  await expect(w(page).getByTestId("first-change-title")).toContainText("Knicks", { timeout: 20_000 });
  await page.mouse.move(5, 500);
  await picturesKept(page, 2);
  await w(page).getByTestId("rotations-change").click();
  await page.getByTestId("rotations-search").fill("bruns");
  await page.getByTestId("rotations-player").first().click();
  await expect(w(page).getByTestId("player-title")).toContainText(BRUNSON);
  await page.mouse.move(5, 500);
  await picturesKept(page, 3);
  // each under its own name
  const kept = await pictures(page);
  const of = (start: string) => Object.entries(kept).find(([k]) => k.startsWith(start))![1];
  expect(of(`game ${GAME}`)).toContain("game-chart");
  expect(of("first NYK")).toContain("first-change-title");
  expect(of("first NYK")).not.toContain("game-chart");
  expect(Object.entries(kept).filter(([, html]) => html.includes("player-title"))).toHaveLength(1);
});

test("a reload keeps it; out of reach the last picture shows, marked old, and it comes back by itself; with no picture it says so", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-25T15:00:00Z") });
  const s = await rotations(page);
  await openBoard(page);
  await addPlayer(page);
  await sized(page);
  await page.mouse.move(5, 500);
  await picturesKept(page, 1);
  const was = (await shapes(page))[0]!;

  s.down = true;
  await reload(page);
  await expect(w(page)).toHaveAttribute("data-state", "old", { timeout: 20_000 });
  await expect(w(page).getByTestId("rotations-old")).toHaveText("Old: Hoop Rotations did not answer");
  await expect(w(page).getByTestId("rotations-picture")).toContainText(BRUNSON);
  const now = (await w(page).boundingBox())!;
  expect(Math.abs(now.width - was.props.w), "as large as it was").toBeLessThan(2);
  expect(Math.abs(now.height - was.props.h)).toBeLessThan(2);

  // another range was never drawn
  await changeFromMenu(page, "Whole season");
  await expect(w(page)).toHaveAttribute("data-state", "failed");
  await expect(w(page).getByTestId("rotations-message")).toContainText("Hoop Rotations did not answer.");
  await expect(w(page).getByTestId("rotations-message")).toContainText(BRUNSON);

  // it answers again: the tab comes back
  s.down = false;
  await page.clock.fastForward(31_000);
  await page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));
  await expect(w(page)).toHaveAttribute("data-state", "ready");
  await expect(rows(page)).toHaveCount(12);
});

test("a new game comes in by itself when the tab comes back, at most every 10 minutes; ⟳ asks sooner, at most every 30 seconds", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-25T15:00:00Z") });
  const s = await rotations(page);
  const team = "2026-27/teams/NYK.json";
  const all = s.data[team];
  const index = s.data["2026-27/index.json"];
  s.data[team] = all.slice(0, 11);
  s.data["2026-27/index.json"] = index.slice(0, 11);
  await openBoard(page);
  await openPicker(page, "player");
  await page.getByTestId("rotations-range-season").click();
  await page.keyboard.type("bruns");
  await page.getByTestId("rotations-player").first().click();
  await expect(w(page)).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
  await expect(rows(page).first()).toContainText("CLE");

  s.data[team] = all;
  s.data["2026-27/index.json"] = index;
  const tabBack = () => page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));
  const reads = () => s.asked.filter((p) => p.endsWith("/teams/NYK.json")).length;
  const n = reads();
  await tabBack();
  await page.waitForTimeout(400);
  expect(reads()).toBe(n);
  await page.clock.fastForward(10 * 60_000);
  await tabBack();
  await expect(rows(page).first()).toContainText("UTA");
  expect(reads()).toBe(n + 1);

  // ⟳ right after waits its turn
  await w(page).getByTestId("rotations-refresh").click();
  await expect(w(page).getByTestId("rotations-refresh")).toHaveAttribute("data-waiting", "true");
  expect(reads()).toBe(n + 1);
  await page.clock.fastForward(31_000);
  await expect.poll(reads).toBe(n + 2);
  await expect(w(page).getByTestId("rotations-refresh")).not.toHaveAttribute("data-waiting", "true");
});

test("on a game board its own game stands first", async ({ page }) => {
  await rotations(page);
  await openGameBoard(page, new Date("2026-12-22T15:00:00Z"));
  await openPicker(page, "game");
  const first = page.getByTestId("rotations-teams").getByRole("menuitem").first();
  await expect(first).toContainText("Knicks @ Cavaliers");
  await expect(first).toContainText("This board's game");
  await first.click();
  await expect(w(page).getByTestId("game-chart")).toBeVisible({ timeout: 20_000 });
  expect((await shapes(page))[0]!.props.game).toBe(GAME);
});

test("a picture (PNG) of the page has what the widget shows", async ({ page }) => {
  await rotations(page);
  await openBoard(page);
  await addPlayer(page);
  await sized(page);
  await page.mouse.move(5, 500);
  await picturesKept(page, 1);
  const svg = await page.evaluate(async () => {
    const e = (window as any).editor;
    return (await e.getSvgString(e.getCurrentPageShapes(), { background: true })).svg as string;
  });
  expect(svg).toContain(BRUNSON);
  expect(svg).not.toContain("not drawn yet");
});
