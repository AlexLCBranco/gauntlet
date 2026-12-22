import { openBoard } from "./betsStandIn";
import { box, whiteboardSaved } from "./helpers";
import { addOnGameBoard, BEFORE, DAY, feed, GAME, GAME_DB, line, names, openGameBoard, shapes, w } from "./rostersStandIn";
import { expect, test, type Page } from "./test";

/** GT-81: the Rosters widget (src/rosters/): both teams of a game, most minutes first, with who is out. */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

/** Nothing in the widget scrolls, and its box is as tall as its lines. */
async function noScroll(page: Page) {
  const bad = await w(page).evaluate((el) => [el, ...el.querySelectorAll("*")].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY)).length);
  expect(bad).toBe(0);
  const a = await box(w(page));
  await expect.poll(async () => Math.abs((await box(page.locator(`[id="${(await shapes(page))[0].id}"]`))).height - a.height)).toBeLessThan(2);
}
const marks = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("gauntlet:player-marks") ?? "{}"));

test("one click on a game board adds it: both teams in minutes order, Out at the end; Small and Full; asked once per team", async ({ page }) => {
  const f = await feed(page);
  await addOnGameBoard(page);
  const [away, home] = [await names(page, "away"), await names(page, "home")];
  expect([away.length, home.length]).toEqual([17, 19]);
  expect([away[0], away.at(-1), home[0], home[2]]).toEqual(["Anunoby", "Brunson", "Mitchell", "Mobley"]);
  await expect(w(page).locator(".gro-team > b")).toHaveText(["Knicks", "Cavaliers"]);
  await expect(line(page, "Brunson")).toHaveAttribute("data-status", "out");
  await expect(line(page, "Brunson").locator(".gro-pill")).toHaveText("Out");
  await expect(line(page, "Mobley").locator(".gro-pill")).toHaveText("Questionable");
  await expect(w(page).getByTestId("rosters-cut")).toHaveCount(1);
  await expect(line(page, "Mitchell").locator(".gro-num")).toHaveText("34");
  // about 340 x 450 at 100%, every line the same height
  const size = await w(page).evaluate((el) => [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight]);
  expect(size[0]).toBeGreaterThanOrEqual(340);
  expect(size[0]).toBeLessThan(375);
  expect(size[1]).toBeGreaterThan(400);
  expect(size[1]).toBeLessThan(475);
  expect(new Set(await w(page).locator(".gro-row").evaluateAll((els) => els.map((e) => (e as HTMLElement).offsetHeight))).size).toBe(1);
  await noScroll(page);

  await w(page).getByTestId("rosters-size").click();
  await expect(line(page, "Jalen Brunson").locator("> span")).toHaveText(["Jalen Brunson", "Out · wrist soreness", "28 games", "35.3 min"]);
  await noScroll(page);
  await w(page).getByTestId("rosters-size").click();
  await expect(line(page, "Brunson").locator(".gro-name")).toHaveText("Brunson");

  // a second one asks nothing more
  await page.keyboard.press("Escape");
  await page.getByTestId("tools.rosters").click();
  await expect(w(page)).toHaveCount(2);
  await expect(w(page).nth(1).getByTestId("rosters-line")).toHaveCount(36);
  expect([...f.asked].sort()).toEqual(["CLE", "NYK"]);
  expect(f.injuriesAsked).toBe(1);
});

test("a click on a status goes round the three, the dot gives the list's back, a reload keeps the marks; a drag from a line moves the widget", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  const hart = line(page, "Hart");
  await hart.getByTestId("rosters-status").click();
  await expect(hart).toHaveAttribute("data-status", "questionable");
  await expect(hart.getByTestId("rosters-dot")).toBeVisible();
  await hart.getByTestId("rosters-status").click();
  await expect(hart).toHaveAttribute("data-status", "out");
  expect((await names(page, "away")).slice(-2)).toEqual(["Brunson", "Hart"]);
  await hart.getByTestId("rosters-status").click();
  await expect(hart).toHaveAttribute("data-status", "playing");
  // his mark wins over the list: Brunson plays, whatever ESPN says
  await line(page, "Brunson").getByTestId("rosters-status").click();
  await expect(line(page, "Brunson")).toHaveAttribute("data-status", "playing");
  expect((await names(page, "away"))[0]).toBe("Brunson");
  await line(page, "Mitchell").getByTestId("rosters-status").click();
  expect(await marks(page)).toEqual({
    [DAY]: {
      "josh hart": { status: "playing", full: "Josh Hart", team: "NYK" },
      "jalen brunson": { status: "playing", full: "Jalen Brunson", team: "NYK" },
      "donovan mitchell": { status: "questionable", full: "Donovan Mitchell", team: "CLE" },
    },
  });

  await whiteboardSaved(page, GAME_DB);
  await page.reload();
  await expect(line(page, "Mitchell")).toHaveAttribute("data-status", "questionable", { timeout: 20_000 });
  await expect(line(page, "Mitchell")).toHaveAttribute("data-mine", "true");
  await line(page, "Brunson").getByTestId("rosters-dot").click();
  await expect(line(page, "Brunson")).toHaveAttribute("data-status", "out");
  await expect(line(page, "Brunson").getByTestId("rosters-dot")).toHaveCount(0);

  const [before] = await shapes(page);
  const from = await box(line(page, "Towns").getByTestId("rosters-status"));
  await page.mouse.move(from.x + 5, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(from.x + 65, from.y + 48, { steps: 6 });
  await page.mouse.up();
  const [after] = await shapes(page);
  expect(Math.abs(after.x - before.x)).toBeGreaterThan(20);
  await expect(line(page, "Towns")).toHaveAttribute("data-status", "playing");
});

test("from the start on it stays as it was and asks nothing", async ({ page }) => {
  const f = await feed(page);
  await addOnGameBoard(page);
  await line(page, "Hart").getByTestId("rosters-status").click();
  await expect.poll(async () => (await shapes(page))[0].props.kept?.away.find((l: any) => l.name === "Hart").status).toBe("questionable");
  const tip = (await shapes(page))[0].props.tip as number;
  expect(tip).toBeGreaterThan(BEFORE.getTime());
  await whiteboardSaved(page, GAME_DB);

  // the start passes while the board is open
  f.hurt = [];
  f.stamp = "two";
  const asked = [f.asked.length, f.injuriesAsked];
  await page.clock.fastForward(tip - BEFORE.getTime() + 60_000);
  await expect(w(page).getByTestId("rosters-foot")).toHaveText("As of 21 Dec, tip-off");
  await expect(w(page)).toHaveAttribute("data-state", "kept");
  await expect(w(page).locator("button[data-do=mark], button[data-do=unmark]")).toHaveCount(0);

  // the day after, opened again
  await page.clock.setSystemTime(new Date(tip + 20 * 3_600_000));
  await page.reload();
  await expect(w(page).getByTestId("rosters-foot")).toHaveText("As of 21 Dec, tip-off", { timeout: 20_000 });
  await expect(line(page, "Brunson")).toHaveAttribute("data-status", "out");
  await expect(line(page, "Hart")).toHaveAttribute("data-status", "questionable");
  await w(page).getByTestId("rosters-size").click();
  await expect(line(page, "Josh Hart")).toBeVisible();
  expect([f.asked.length, f.injuriesAsked]).toEqual(asked);
});

test("first opened after the game: it keeps what it gets, and says when", async ({ page }) => {
  const f = await feed(page);
  await addOnGameBoard(page, new Date("2026-12-22T18:00:00Z"));
  await expect(w(page).getByTestId("rosters-foot")).toHaveText("Saved after the game, 22 Dec");
  await whiteboardSaved(page, GAME_DB);
  const asked = [f.asked.length, f.injuriesAsked];
  await page.clock.setSystemTime(new Date("2026-12-24T18:00:00Z"));
  await page.reload();
  await expect(w(page).getByTestId("rosters-foot")).toHaveText("Saved after the game, 22 Dec", { timeout: 20_000 });
  await expect(w(page).getByTestId("rosters-line")).toHaveCount(36);
  expect([f.asked.length, f.injuriesAsked]).toEqual(asked);
});

test("Hoop Rotations or ESPN down: plain words, Try again, and the last roster stays", async ({ page }) => {
  const f = await feed(page);
  f.down = true;
  await openGameBoard(page);
  await page.getByTestId("tools.rosters").click();
  await expect(w(page).getByTestId("rosters-message")).toHaveText("Hoop Rotations did not answer, so there is no roster yet.", { timeout: 20_000 });
  f.down = false;
  await page.clock.fastForward(31_000);
  await w(page).getByTestId("rosters-retry").click();
  await expect(w(page).getByTestId("rosters-line")).toHaveCount(36);
  await expect(w(page).getByTestId("rosters-foot")).toHaveText("");
  await whiteboardSaved(page, GAME_DB);

  f.down = true;
  await page.reload();
  await expect(w(page).getByTestId("rosters-foot")).toHaveText("Hoop Rotations did not answer. This is the last roster it gave.", { timeout: 20_000 });
  await expect(w(page).getByTestId("rosters-line")).toHaveCount(36);
  f.down = false;
  f.espnDown = true;
  await page.reload();
  await expect(w(page).getByTestId("rosters-foot")).toHaveText("ESPN did not answer. Who is out is from its last list.", { timeout: 20_000 });
  await expect(line(page, "Brunson")).toHaveAttribute("data-status", "out");
});

test("on the main whiteboard it asks which game of the page's day", async ({ page }) => {
  await feed(page);
  await page.clock.install({ time: BEFORE });
  await openBoard(page);
  await page.getByTestId("tools.rosters").click();
  const pick = page.getByTestId("rosters-picker").locator(`[data-game="${GAME}"]`);
  await expect(pick).toContainText("Knicks @ Cavaliers", { timeout: 20_000 });
  await pick.click();
  await expect(page.getByTestId("rosters-picker")).toHaveCount(0);
  await expect(w(page).getByTestId("rosters-line")).toHaveCount(36);
  await expect(w(page)).toHaveAttribute("data-game", GAME);
  await page.keyboard.press("Control+z");
  await expect(w(page)).toHaveCount(0);
});
