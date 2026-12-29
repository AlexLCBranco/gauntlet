import { openBoard } from "./betsStandIn";
import { box, whiteboardSaved } from "./helpers";
import { boardMenu, rightClick } from "./rightClick";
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
  // 448 x about 510 at 100%, every line the same height
  const size = await w(page).evaluate((el) => [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight]);
  expect(size[0]).toBe(448);
  expect(size[1]).toBeGreaterThan(470);
  expect(size[1]).toBeLessThan(540);
  expect(new Set(await w(page).locator(".gro-row").evaluateAll((els) => els.map((e) => (e as HTMLElement).offsetHeight))).size).toBe(1);
  await noScroll(page);

  await w(page).getByTestId("rosters-size").click();
  await expect(line(page, "Jalen Brunson").locator("> *")).toHaveText(["Jalen Brunson", "Out · wrist soreness", "28 games", "35.3 min"]);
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

test("GT-86: a mark on the Rosters is on the Injuries and back; cleared in one is cleared in both; a reload keeps it; a started roster stays", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  await page.evaluate((date) => {
    const e = (window as any).editor;
    const r = e.getCurrentPageShapes().find((s: any) => s.type === "rosters");
    e.createShape({ id: "shape:inj", type: "injuries", x: r.x + r.props.w + 60, y: r.y, props: { date, scale: 1 } });
    e.selectNone();
    e.zoomToFit();
  }, DAY);
  const inj = page.getByTestId("injuries-widget");
  const hurt = (name: string) => inj.getByTestId("injuries-line").filter({ hasText: name });
  await expect(inj).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
  await expect(hurt("J. Brunson")).toHaveAttribute("data-status", "out");
  await expect(hurt("J. Hart")).toHaveCount(0);

  // on the roster: Hart, on no list of ESPN's, comes on the Injuries with the dot
  await line(page, "Hart").getByTestId("rosters-status").click();
  await expect(hurt("J. Hart")).toHaveAttribute("data-status", "questionable");
  await expect(hurt("J. Hart").getByTestId("injuries-dot")).toBeVisible();
  await expect(hurt("J. Hart").locator(".gin-team")).toHaveText("NY");

  // on the Injuries: the same three, and the roster follows
  await hurt("J. Hart").getByTestId("injuries-status").click();
  await expect(line(page, "Hart")).toHaveAttribute("data-status", "out");
  await hurt("E. Mobley").getByTestId("injuries-status").click();
  await hurt("E. Mobley").getByTestId("injuries-status").click();
  await expect(hurt("E. Mobley")).toHaveAttribute("data-status", "playing");
  await expect(line(page, "Mobley")).toHaveAttribute("data-status", "playing");
  await expect(line(page, "Mobley")).toHaveAttribute("data-mine", "true");
  expect(await marks(page)).toEqual({ [DAY]: { "josh hart": { status: "out", full: "Josh Hart", team: "NYK" }, "evan mobley": { status: "playing", full: "Evan Mobley", team: "CLE" } } });
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds().length)).toBe(0);

  await whiteboardSaved(page, GAME_DB);
  await page.reload();
  await expect(hurt("J. Hart")).toHaveAttribute("data-status", "out", { timeout: 20_000 });
  await expect(line(page, "Hart")).toHaveAttribute("data-status", "out", { timeout: 20_000 });

  // cleared in one, cleared in the other
  await hurt("E. Mobley").getByTestId("injuries-dot").click();
  await expect(line(page, "Mobley")).toHaveAttribute("data-status", "questionable");
  await expect(line(page, "Mobley").getByTestId("rosters-dot")).toHaveCount(0);
  await line(page, "Hart").getByTestId("rosters-dot").click();
  await expect(hurt("J. Hart")).toHaveCount(0);

  // the game has started: the roster stays as it was, the day's Injuries can still change
  const tip = (await shapes(page))[0].props.tip as number;
  await page.clock.fastForward(tip - BEFORE.getTime() + 60_000);
  await expect(w(page)).toHaveAttribute("data-state", "kept");
  await hurt("J. Brunson").getByTestId("injuries-status").click();
  await expect(hurt("J. Brunson")).toHaveAttribute("data-status", "playing");
  await expect(line(page, "Brunson")).toHaveAttribute("data-status", "out");
});

test("GT-119: Why…: a reason typed after a mark, kept by a click away; in Full, over the mark in Small, on the Injuries; gone with the mark", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  await page.evaluate((date) => {
    const e = (window as any).editor;
    const r = e.getCurrentPageShapes().find((s: any) => s.type === "rosters");
    e.createShape({ id: "shape:inj", type: "injuries", x: r.x + r.props.w + 60, y: r.y, props: { date, scale: 1 } });
    e.selectNone();
    e.zoomToFit();
  }, DAY);
  const inj = page.getByTestId("injuries-widget");
  const hurt = (name: string) => inj.getByTestId("injuries-line").filter({ hasText: name });
  await expect(inj).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
  const hart = line(page, "Hart");
  const pop = page.getByTestId("rosters-menu-why");
  const text = page.getByTestId("why-text");

  // nothing to say why about before he is marked by hand
  await hart.getByTestId("rosters-name").click();
  await expect(page.getByTestId("rosters-hide")).toBeVisible();
  await expect(page.getByTestId("rosters-why")).toHaveCount(0);
  await page.keyboard.press("Escape");

  await hart.getByTestId("rosters-status").click();
  await hart.getByTestId("rosters-name").click();
  await page.getByTestId("rosters-why").click();
  await expect(text).toBeFocused();
  // letters are the field's, not the whiteboard's keys
  await page.keyboard.type("spare spot");
  await page.mouse.click(60, 900);
  await expect(pop).toHaveCount(0);
  expect(await marks(page)).toEqual({ [DAY]: { "josh hart": { status: "questionable", full: "Josh Hart", team: "NYK", note: "spare spot" } } });
  expect((await shapes(page)).length).toBe(1);

  // Small: only over the mark; the Injuries: on his line
  await expect(hart.getByTestId("rosters-note")).toHaveCount(0);
  await expect(hart.getByTestId("rosters-status")).toHaveAttribute("title", /^Why: spare spot\n/);
  await expect(hurt("J. Hart").getByTestId("injuries-note")).toHaveText("spare spot");

  // Full: after the mark; a long one takes more lines and is never cut
  await w(page).getByTestId("rosters-size").click();
  await expect(hart.getByTestId("rosters-note")).toHaveText("spare spot");
  const [pill, note] = [await box(hart.locator(".gro-pill")), await box(hart.getByTestId("rosters-note"))];
  expect(note.x).toBeGreaterThanOrEqual(pill.x + pill.width);
  const long = "a 3in4 where the 1st and 3rd game are tv games and the 2nd one is a forgettable one";
  await page.keyboard.press("Escape"); // the style panel away
  await hart.getByTestId("rosters-name").click({ button: "right" });
  await page.getByTestId("thing-why").click();
  await expect(text).toHaveValue("spare spot");
  await text.fill(long);
  await page.getByTestId("why-rest").click();
  await expect(text).toHaveValue(`${long}, Rest spot`);
  await page.keyboard.press("Enter");
  await expect(pop).toHaveCount(0);
  for (const l of [hart.getByTestId("rosters-note"), hurt("J. Hart").getByTestId("injuries-note")]) {
    await expect(l).toHaveText(`${long}, Rest spot`);
    const fit = await l.evaluate((e) => ({ lines: (e as HTMLElement).offsetHeight / 16, cut: e.scrollWidth > (e as HTMLElement).offsetWidth, row: e.closest<HTMLElement>("[data-player]")!.offsetHeight - (e as HTMLElement).offsetHeight }));
    expect(fit.lines).toBeGreaterThan(1.5);
    expect(fit.cut).toBe(false);
    expect(fit.row).toBeGreaterThanOrEqual(0);
  }
  await noScroll(page);

  // from the Injuries, with a quick pick; another status keeps it
  await hurt("J. Hart").locator(".gin-name").click({ button: "right" });
  await page.getByTestId("thing-why").click();
  await expect(page.getByTestId("injuries-menu-why")).toBeVisible();
  await text.fill("");
  await page.getByTestId("why-twitter").click();
  await page.keyboard.press("Escape");
  await expect(hart.getByTestId("rosters-note")).toHaveText("Twitter");
  await hurt("J. Hart").getByTestId("injuries-status").click();
  await expect(hart).toHaveAttribute("data-status", "out");
  await expect(hart.getByTestId("rosters-note")).toHaveText("Twitter");

  await whiteboardSaved(page, GAME_DB);
  await page.reload();
  await expect(hart.getByTestId("rosters-note")).toHaveText("Twitter", { timeout: 20_000 });
  await expect(hurt("J. Hart").getByTestId("injuries-note")).toHaveText("Twitter", { timeout: 20_000 });

  // the mark goes, and the reason with it: marked again, it has none
  await hart.getByTestId("rosters-dot").click();
  await expect(hart.getByTestId("rosters-note")).toHaveCount(0);
  await expect(hurt("J. Hart")).toHaveCount(0);
  await hart.getByTestId("rosters-status").click();
  await expect(hart.getByTestId("rosters-dot")).toBeVisible();
  await expect(hart.getByTestId("rosters-note")).toHaveCount(0);

  // a started roster keeps the reason it had, and can't be changed
  await hart.getByTestId("rosters-name").click();
  await page.getByTestId("rosters-why").click();
  await page.getByTestId("why-twitter").click();
  await page.keyboard.press("Enter");
  const tip = (await shapes(page))[0].props.tip as number;
  await page.clock.fastForward(tip - BEFORE.getTime() + 60_000);
  await expect(w(page)).toHaveAttribute("data-state", "kept");
  await expect(hart.getByTestId("rosters-note")).toHaveText("Twitter");
  await hart.getByTestId("rosters-name").click();
  await expect(page.getByTestId("rosters-menu-player")).toBeVisible();
  await expect(page.getByTestId("rosters-why")).toHaveCount(0);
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
  await expect(w(page).getByTestId("rosters-foot")).toHaveText("Hoop Rotations did not answer. This is its last roster.", { timeout: 20_000 });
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

/** What is under the pointer when a link is clicked: caught, not followed. */
async function opened(page: Page, testid: string) {
  await page.context().route(/^https:\/\/(statmuse-builder|rotationkit)\.vercel\.app\//, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }));
  const [tab] = await Promise.all([page.context().waitForEvent("page"), page.getByTestId(testid).click()]);
  await tab.waitForLoadState("commit");
  const url = tab.url();
  await tab.close();
  return url;
}
const SM = "https://statmuse-builder.vercel.app/";
const menu = (page: Page) => page.getByTestId("rosters-menu-player");

test("GT-82: a click on a name opens his links, without picking the widget; Escape, a press elsewhere and a second click close it", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  await page.keyboard.press("Escape");
  await line(page, "Towns").getByTestId("rosters-name").click();
  await expect(menu(page).locator("a")).toHaveText(["StatMuse builder ↗", "Hoop Rotations ↗", "Towns without Brunson ↗"]);
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds().length)).toBe(0);
  expect(await opened(page, "rosters-link-without")).toBe(SM + "?player=Karl-Anthony%20Towns&without=Jalen%20Brunson");
  await expect(menu(page)).toHaveCount(0);

  await line(page, "Dadiet").getByTestId("rosters-name").click();
  expect(await opened(page, "rosters-link-rotations")).toBe("https://rotationkit.vercel.app/player?name=Pac%C3%B4me%20Dadiet");
  await line(page, "Brunson").getByTestId("rosters-name").click();
  await expect(menu(page).locator("a").last()).toHaveText("Knicks without Brunson ↗");
  expect(await opened(page, "rosters-link-without")).toBe(SM + "?player=Knicks&without=Jalen%20Brunson");

  const name = line(page, "Hart").getByTestId("rosters-name");
  await name.click();
  await page.keyboard.press("Escape");
  await expect(menu(page)).toHaveCount(0);
  await name.click();
  await expect(menu(page)).toBeVisible();
  await name.click();
  await expect(menu(page)).toHaveCount(0);
  await name.click();
  await page.mouse.click(60, 900);
  await expect(menu(page)).toHaveCount(0);
});

test("GT-82: Stats without…: Out ticked, Questionable not, at most three, this or last season; no button when nobody is out", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  await line(page, "Hart").getByTestId("rosters-status").click();
  await w(page).getByTestId("rosters-without-away").click();
  const box = page.getByTestId("rosters-menu-without");
  const ticks = () => box.locator("input").evaluateAll((els) => els.map((e) => (e as HTMLInputElement).checked));
  await expect(box.getByTestId("rosters-without-player")).toHaveText(["BrunsonOut", "HartQuestionable"]);
  expect(await ticks()).toEqual([true, false]);
  await box.locator("label").nth(1).click();
  await box.getByTestId("rosters-without-last").click();
  expect(await opened(page, "rosters-without-go")).toBe(SM + "?player=Knicks&without=Jalen%20Brunson&without=Josh%20Hart&period=last%20season");
  await expect(box).toHaveCount(0);

  // a fourth name is refused
  for (const n of ["Towns", "Bridges"]) await line(page, n).getByTestId("rosters-status").click();
  await w(page).getByTestId("rosters-without-away").click();
  for (const i of [1, 2]) await box.locator("label").nth(i).click();
  await expect(box.getByTestId("rosters-without-full")).toHaveCount(0);
  await box.locator("label").nth(3).click();
  await expect(box.getByTestId("rosters-without-full")).toHaveText("StatMuse builder takes 3 names.");
  expect(await ticks()).toEqual([true, true, true, false]);
  await page.keyboard.press("Escape");

  // Mobley, the Cavaliers' only one, plays after all
  await expect(w(page).getByTestId("rosters-without-home")).toBeVisible();
  for (const _ of [1, 2]) await line(page, "Mobley").getByTestId("rosters-status").click();
  await expect(line(page, "Mobley")).toHaveAttribute("data-status", "playing");
  await expect(w(page).getByTestId("rosters-without-home")).toHaveCount(0);
});

const hide = async (page: Page, name: string) => {
  await line(page, name).getByTestId("rosters-name").click();
  await page.getByTestId("rosters-hide").click();
};

test("GT-83: hide one, hide under 10 minutes, look at them, bring one back; the main whiteboard's roster of the team starts with the same ones hidden", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  await hide(page, "Hart");
  await expect(line(page, "Hart")).toHaveCount(0);
  await expect(w(page).getByTestId("rosters-hidden-away")).toHaveText("1 hidden");
  await expect(w(page).getByTestId("rosters-hidden-home")).toHaveCount(0);

  await w(page).getByTestId("rosters-more").click();
  await expect(page.getByTestId("rosters-hide-under")).toHaveText("Hide under 10 min10 players");
  await page.getByTestId("rosters-hide-under").click();
  // Clarkson, Knecht, Dadiet, Nickel, Akins and Hart; Enaruna, Austin, Diop, Udeh Jr. and Tomlin
  await expect(w(page).getByTestId("rosters-hidden-away")).toHaveText("6 hidden");
  await expect(w(page).getByTestId("rosters-hidden-home")).toHaveText("5 hidden");
  await expect(w(page).getByTestId("rosters-line")).toHaveCount(25);
  await noScroll(page);
  await w(page).getByTestId("rosters-more").click();
  await expect(page.getByTestId("rosters-hide-none")).toBeVisible();
  await page.keyboard.press("Escape");

  // seen again, greyed; Hart is brought back for good; a second click folds the others away
  await w(page).getByTestId("rosters-hidden-away").click();
  await expect(w(page).getByTestId("rosters-show")).toHaveCount(6);
  await line(page, "Hart").getByTestId("rosters-show").click();
  await expect(w(page).getByTestId("rosters-hidden-away")).toHaveText("5 hidden");
  expect((await names(page, "away")).slice(0, 3)).toEqual(["Anunoby", "Towns", "Hart"]);
  await w(page).getByTestId("rosters-hidden-away").click();
  await expect(w(page).getByTestId("rosters-show")).toHaveCount(0);
  await expect(line(page, "Akins")).toHaveCount(0);

  // another page, another document: the same players hidden from the start
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await page.getByTestId("tools.rosters").click();
  await page.getByTestId("rosters-picker").locator(`[data-game="${GAME}"]`).click();
  await expect(w(page).getByTestId("rosters-hidden-away")).toHaveText("5 hidden", { timeout: 20_000 });
  await expect(w(page).getByTestId("rosters-line")).toHaveCount(26);
});

test("GT-83: a hidden player who is out stays hidden; a roster that has stopped keeps who was hidden on its day", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  await hide(page, "Brunson");
  await expect(line(page, "Brunson")).toHaveCount(0);
  await expect(w(page).getByTestId("rosters-cut")).toHaveCount(0);
  await expect.poll(async () => (await shapes(page))[0].props.kept.hidden).toEqual([1628973]);
  await whiteboardSaved(page, GAME_DB);
  // the team's hidden list changes after the game: Towns too, Brunson no more
  const tip = (await shapes(page))[0].props.tip as number;
  await page.evaluate(() => localStorage.setItem("gauntlet:rosters:hidden", JSON.stringify({ NYK: [1626157] })));
  await page.clock.setSystemTime(new Date(tip + 20 * 3_600_000));
  await page.reload();
  await expect(w(page).getByTestId("rosters-hidden-away")).toHaveText("1 hidden", { timeout: 20_000 });
  await expect(line(page, "Towns")).toHaveCount(1);
  await w(page).getByTestId("rosters-hidden-away").click();
  await expect(line(page, "Brunson")).toHaveCount(1);
  await expect(w(page).getByTestId("rosters-show")).toHaveCount(0);
  await expect(w(page).getByTestId("rosters-more")).toHaveCount(0);
  await line(page, "Towns").getByTestId("rosters-name").click();
  await expect(page.getByTestId("rosters-hide")).toHaveCount(0);
});

test("GT-141: Ctrl+Z puts a wrong status back, in order with the drawing; Ctrl+Y does it again; the note's Undo; a reason is one step; the Injuries too", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  await page.evaluate((date) => {
    const e = (window as any).editor;
    const r = e.getCurrentPageShapes().find((s: any) => s.type === "rosters");
    e.createShape({ id: "shape:inj", type: "injuries", x: r.x + r.props.w + 60, y: r.y, props: { date, scale: 1 } });
    e.selectNone();
    e.zoomToFit();
  }, DAY);
  const hurt = (name: string) => page.getByTestId("injuries-widget").getByTestId("injuries-line").filter({ hasText: name });
  await expect(hurt("E. Mobley")).toBeVisible({ timeout: 20_000 });
  const note = page.getByTestId("day-link-note");
  const [hart, brunson] = [line(page, "Hart"), line(page, "Brunson")];

  // Brunson is Out on the list: a wrong click says he plays
  await brunson.getByTestId("rosters-status").click();
  await expect(brunson).toHaveAttribute("data-status", "playing");
  await expect(note).toContainText("Marked Brunson Playing");
  await page.keyboard.press("Control+z");
  await expect(brunson).toHaveAttribute("data-status", "out");
  await expect(brunson.getByTestId("rosters-dot")).toHaveCount(0);
  await expect(note).toHaveCount(0);
  await page.keyboard.press("Control+y");
  await expect(brunson).toHaveAttribute("data-status", "playing");
  await page.keyboard.press("Control+z");

  // a mark, a drawing, a mark: undone last to first, and done again first to last
  const drawn = () => page.evaluate(() => !!(window as any).editor.getShape("shape:drawn"));
  await hart.getByTestId("rosters-status").click();
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.markHistoryStoppingPoint("drawn");
    e.createShape({ id: "shape:drawn", type: "geo", x: -400, y: 0 });
  });
  await hart.getByTestId("rosters-status").click();
  await expect(hart).toHaveAttribute("data-status", "out");
  await page.keyboard.press("Control+z");
  await expect(hart).toHaveAttribute("data-status", "questionable");
  expect(await drawn()).toBe(true);
  await page.keyboard.press("Control+z");
  expect(await drawn()).toBe(false);
  await expect(hart).toHaveAttribute("data-status", "questionable");
  await page.keyboard.press("Control+z");
  await expect(hart).toHaveAttribute("data-status", "playing");
  for (let i = 0; i < 3; i++) await page.keyboard.press("Control+y");
  await expect(hart).toHaveAttribute("data-status", "out");
  expect(await drawn()).toBe(true);

  // the reason, typed letter by letter, is one step
  await hart.getByTestId("rosters-name").click();
  await page.getByTestId("rosters-why").click();
  await page.keyboard.type("knee");
  await page.keyboard.press("Enter");
  await expect(note).toContainText("Wrote why you marked Josh Hart");
  await expect(hurt("J. Hart").getByTestId("injuries-note")).toHaveText("knee");
  await page.keyboard.press("Control+z");
  await expect(hurt("J. Hart").getByTestId("injuries-note")).toHaveCount(0);
  await expect(hart).toHaveAttribute("data-status", "out");
  await page.keyboard.press("Control+y");
  await expect(hurt("J. Hart").getByTestId("injuries-note")).toHaveText("knee");

  // the dot takes the reason with it; the note's Undo gives both back
  await hart.getByTestId("rosters-dot").click();
  await expect(note).toContainText("Hart is back to what ESPN says");
  await page.getByTestId("day-link-note-action").click();
  await expect(note).toHaveCount(0);
  await expect(hart).toHaveAttribute("data-status", "out");
  await expect(hurt("J. Hart").getByTestId("injuries-note")).toHaveText("knee");

  // on the Injuries
  await hurt("E. Mobley").getByTestId("injuries-status").click();
  await expect(note).toContainText("Marked E. Mobley Out");
  await page.keyboard.press("Control+z");
  await expect(hurt("E. Mobley")).toHaveAttribute("data-status", "questionable");
  expect(Object.keys((await marks(page))[DAY])).toEqual(["josh hart"]);
});

test("GT-141: Undo my changes (5): three marks and two hidden players go in one step; Ctrl+Z brings all five back", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  const mine = page.getByTestId("rosters-undo-mine");
  const menuOpen = () => w(page).getByTestId("rosters-more").click();
  await menuOpen();
  await expect(page.getByTestId("rosters-hide-under")).toBeVisible();
  await expect(mine).toHaveCount(0);
  await page.keyboard.press("Escape");

  // another day's mark and another team's hidden player are not this widget's
  await page.evaluate(() => {
    localStorage.setItem("gauntlet:player-marks", JSON.stringify({ "2026-12-20": { "josh hart": { status: "out", full: "Josh Hart", team: "NYK" } } }));
    localStorage.setItem("gauntlet:rosters:hidden", JSON.stringify({ BOS: [1] }));
    for (const key of ["gauntlet:player-marks", "gauntlet:rosters:hidden"]) window.dispatchEvent(new StorageEvent("storage", { key }));
  });
  for (const name of ["Hart", "Brunson", "Mitchell"]) await line(page, name).getByTestId("rosters-status").click();
  await hide(page, "Towns");
  await hide(page, "Mobley");
  await expect(w(page).getByTestId("rosters-dot")).toHaveCount(3);
  const saved = () => page.evaluate(() => [localStorage.getItem("gauntlet:player-marks"), localStorage.getItem("gauntlet:rosters:hidden")].map((v) => JSON.parse(v!)));
  const set = await saved();
  const [before] = await shapes(page);

  await menuOpen();
  await expect(mine).toHaveText("Undo my changes (5)");
  await expect(mine).toHaveAttribute("title", "3 statuses · 2 hidden players (they come back on every board of these teams)");
  await mine.click();
  await expect(w(page).getByTestId("rosters-dot")).toHaveCount(0);
  await expect(line(page, "Towns")).toHaveCount(1);
  await expect(line(page, "Mobley")).toHaveCount(1);
  await expect(line(page, "Brunson")).toHaveAttribute("data-status", "out");
  await expect(page.getByTestId("day-link-note")).toHaveCount(0);
  expect(await saved()).toEqual([{ ...set[0], [DAY]: {} }, { BOS: [1], NYK: [], CLE: [] }]);
  const [after] = await shapes(page);
  expect([after.x, after.y, Math.round(after.props.w)]).toEqual([before.x, before.y, Math.round(before.props.w)]);
  await menuOpen();
  await expect(mine).toHaveCount(0);
  await page.keyboard.press("Escape");

  await page.keyboard.press("Control+z");
  await expect(w(page).getByTestId("rosters-dot")).toHaveCount(3);
  await expect(line(page, "Towns")).toHaveCount(0);
  await expect(line(page, "Mobley")).toHaveCount(0);
  expect(await saved()).toEqual(set);
  await page.keyboard.press("Control+y");
  await expect(w(page).getByTestId("rosters-dot")).toHaveCount(0);
  await expect(line(page, "Towns")).toHaveCount(1);
});

/** Where the widget stands and how big it is, on the page (100% zoom), and the bottom edge of what is drawn in it. */
const placeOf = (page: Page, nth = 0) =>
  page.evaluate((n) => {
    const e = (window as any).editor;
    const b = e.getShapePageBounds(e.getCurrentPageShapes().filter((s: any) => s.type === "rosters")[n].id);
    return { x: b.x, y: b.y, w: b.w, h: b.h };
  }, nth);
/** Its last line ("⋯", "Full") is right at its bottom, and the longer list right over it: no empty band, nothing cut off. */
async function snug(page: Page) {
  await expect
    .poll(async () => {
      const [all, foot, teams] = [await box(w(page)), await box(w(page).locator(".gro-foot")), await box(w(page).locator(".gro-teams"))];
      const { h } = await placeOf(page);
      return Math.abs(all.height - h) < 2 && all.y + all.height - foot.y - foot.height < 14 && foot.y - teams.y - teams.height < 6;
    })
    .toBe(true);
}
const hideByName = async (page: Page, name: string) => {
  await line(page, name).getByTestId("rosters-name").click();
  await page.getByTestId("rosters-hide").click();
  await expect(line(page, name)).toHaveCount(0);
};

test("GT-143: a new one stands under the menu button, 555 wide and as tall as its players; it follows them until it is sized by hand", async ({ page }, info) => {
  await feed(page);
  await addOnGameBoard(page);
  const menuButton = await box(page.locator(".tlui-menu-zone"));
  // not picked, so the style panel is not over it
  await expect(page.getByTestId("style-panel")).toHaveCount(0);
  await snug(page);
  const first = await placeOf(page);
  const drawn = await box(w(page));
  expect(Math.abs(drawn.x - menuButton.x)).toBeLessThan(1);
  expect(drawn.y - menuButton.y - menuButton.height).toBeGreaterThanOrEqual(0);
  expect(drawn.y - menuButton.y - menuButton.height).toBeLessThan(10);
  expect(first.w).toBeCloseTo(555, 0);
  expect(first.y + first.h).toBeLessThan(1000);
  await noScroll(page);
  await page.screenshot({ path: info.outputPath("new.png") });

  // two of the longer list hidden: shorter, at the same place and as wide
  for (const name of ["Mitchell", "Mobley"]) await hideByName(page, name);
  await expect.poll(async () => (await placeOf(page)).h).toBeLessThan(first.h - 20);
  await snug(page);
  const shorter = await placeOf(page);
  expect([shorter.x, shorter.y]).toEqual([first.x, first.y]);
  expect(shorter.w).toBeCloseTo(555, 0);
  // Full: as wide, and as tall as its lines are now
  await w(page).getByTestId("rosters-size").click();
  await expect(w(page)).toHaveAttribute("data-size", "full");
  await snug(page);
  expect((await placeOf(page)).w).toBeCloseTo(555, 0);
  await page.screenshot({ path: info.outputPath("full.png") });
  await w(page).getByTestId("rosters-size").click();
  await expect.poll(async () => Math.abs((await placeOf(page)).h - shorter.h)).toBeLessThan(1);

  // sized by its corner: the size stays, whoever is hidden, and also after a reload
  const at = await box(w(page));
  await page.mouse.move(at.x + at.width, at.y + at.height);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width - 100, at.y + at.height - 120, { steps: 5 });
  await page.mouse.up();
  await page.keyboard.press("Escape"); // the style panel away
  const mine = await placeOf(page);
  expect(mine.w).toBeLessThan(500);
  await hideByName(page, "Harden");
  for (const name of ["Hart", "Dadiet"]) await hideByName(page, name);
  await expect.poll(() => placeOf(page)).toEqual(mine);
  await expect.poll(async () => Math.abs((await box(w(page))).height - mine.h)).toBeLessThan(1.5);
  await whiteboardSaved(page, GAME_DB);
  await page.reload();
  await expect(line(page, "Towns")).toBeVisible({ timeout: 20_000 });
  expect(await placeOf(page)).toEqual(mine);

  // "Fit to content": as tall as its lines again, as wide as he made it; Ctrl+Z takes that back
  const head = w(page).locator(".gro-team > b").last(); // the style panel comes over the first
  const fit = boardMenu(page).getByTestId("context-menu.widget-fit");
  await rightClick(page, head);
  await expect(fit).toHaveText("Fit to content");
  await fit.click();
  await expect.poll(async () => (await placeOf(page)).h).toBeLessThan(mine.h - 5);
  await snug(page);
  expect((await placeOf(page)).w).toBeCloseTo(mine.w, 0);
  await rightClick(page, head);
  await expect(boardMenu(page).getByTestId("context-menu.widget-size")).toBeVisible();
  await expect(fit).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await placeOf(page)).h).toBeCloseTo(mine.h, 0);
});

test("GT-143: a second one stands beside the first, a third under a full page in sight; one from before keeps its size and place", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  await snug(page);
  const first = await placeOf(page);
  await page.keyboard.press("Escape");
  await page.getByTestId("tools.rosters").click();
  await expect(w(page).nth(1).getByTestId("rosters-line")).toHaveCount(36);
  const second = await placeOf(page, 1);
  expect(second.x).toBeCloseTo(first.x + first.w + 16, 0);
  expect(second.y).toBe(first.y);

  // the page is full: under all of it, and shown
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.createShape({ type: "geo", x: 1150, y: 60, props: { w: 430, h: 900 } });
    e.selectNone();
  });
  await page.getByTestId("tools.rosters").click();
  await expect(w(page).nth(2).getByTestId("rosters-line")).toHaveCount(36);
  const [b, sees, full] = await page.evaluate(() => {
    const e = (window as any).editor;
    const all = e.getCurrentPageShapes();
    const at = (s: any) => e.getShapePageBounds(s.id);
    return [at(all.filter((s: any) => s.type === "rosters")[2]), e.getViewportPageBounds(), at(all.find((s: any) => s.type === "geo"))].map((x: any) => ({ y: x.y, end: x.maxY }));
  });
  expect(b!.y).toBeGreaterThanOrEqual(full!.end);
  expect(b!.y).toBeGreaterThanOrEqual(sees!.y);
  expect(b!.end).toBeLessThanOrEqual(sees!.end + 1);

  // made before this: no word in it of who sets its size
  await page.evaluate(([game, day]) => {
    const e = (window as any).editor;
    e.deleteShapes(e.getCurrentPageShapes().map((s: any) => s.id));
    e.createShape({ type: "rosters", x: 700, y: 200, props: { game, day, w: 340, h: 440, scale: 1 } });
  }, [GAME, DAY]);
  await expect(w(page).getByTestId("rosters-line")).toHaveCount(36);
  await expect.poll(async () => Math.abs((await placeOf(page)).h - 440)).toBeGreaterThan(5);
  const old = await placeOf(page);
  // GT-149: as wide as it was, its fixed widths scaled into that
  expect([old.x, old.y]).toEqual([700, 200]);
  expect(old.w).toBeCloseTo(340, 0);
});

test("GT-149: Questionable, then Out, then ESPN or Hoop Rotations silent: the four edges stay to the pixel, Small and Full, new, sized by hand and from before", async ({ page }, info) => {
  const f = await feed(page);
  const hurt = f.hurt[0]!;
  const nobody = () => void (f.hurt = []);
  const all = (status: string, why: string) =>
    void (f.hurt = ["Donovan Mitchell", "James Harden", "Craig Porter Jr.", "Karl-Anthony Towns", "Mohamed Diawara"].map((full, i) => ({ ...hurt, id: String(i), team: i < 3 ? "CLE" : "NY", name: full, full, status, why })));
  nobody();
  await addOnGameBoard(page);
  await page.keyboard.press("Escape");
  const edges = async () => {
    const [b, s] = [await box(w(page)), await placeOf(page)];
    return [b.x, b.y, b.x + b.width, b.y + b.height, s.x, s.y, s.x + s.w, s.y + s.h].map((n) => Math.round(n * 10) / 10);
  };
  let n = 0;
  /** Opens the board again with what the two sites say now. */
  const again = async () => {
    f.stamp = `s${++n}`;
    await whiteboardSaved(page, GAME_DB);
    await page.clock.fastForward(60_000);
    await page.reload();
    await expect(w(page).getByTestId("rosters-line")).toHaveCount(36, { timeout: 20_000 });
  };
  const goRound = async (kind: string) => {
    const was = await edges();
    for (const [status, why] of [["questionable", "left hamstring soreness"], ["out", "left hamstring soreness"]] as const) {
      all(status, why);
      await again();
      await expect(w(page).locator(`.gro-row[data-status="${status}"]`)).toHaveCount(5);
      expect(await edges(), `${kind}, ${status}`).toEqual(was);
      await page.screenshot({ path: info.outputPath(`${kind}-${status}.png`) });
    }
    f.espnDown = f.down = true;
    await again();
    await expect(w(page).getByTestId("rosters-foot")).toHaveText("Hoop Rotations did not answer. This is its last roster.");
    // said whole, in one line
    expect(await w(page).getByTestId("rosters-foot").evaluate((e) => e.scrollWidth <= (e as HTMLElement).offsetWidth)).toBe(true);
    expect(await edges(), `${kind}, no answer`).toEqual(was);
    f.espnDown = f.down = false;
    nobody();
    await again();
    await expect(w(page).locator('.gro-row:not([data-status="playing"])')).toHaveCount(0);
    expect(await edges(), `${kind}, all play`).toEqual(was);
    // his own click, with its dot
    for (const status of ["questionable", "out", "playing"]) {
      await line(page, "Porter Jr.").getByTestId("rosters-status").click();
      await expect(line(page, "Porter Jr.")).toHaveAttribute("data-status", status);
      expect(await edges(), `${kind}, clicked ${status}`).toEqual(was);
    }
    await line(page, "Porter Jr.").getByTestId("rosters-dot").click();
    // no mark is cut, no name runs into it
    expect(await w(page).locator(".gro-row").evaluateAll((els) => els.filter((e) => e.scrollWidth > (e as HTMLElement).offsetWidth).length)).toBe(0);
  };
  await goRound("small");
  await w(page).getByTestId("rosters-size").click();
  await expect(w(page)).toHaveAttribute("data-size", "full");
  await goRound("full");
  await w(page).getByTestId("rosters-size").click();
  await expect(w(page)).toHaveAttribute("data-size", "small");

  await page.evaluate(() => {
    const e = (window as any).editor;
    const s = e.getCurrentPageShapes().find((x: any) => x.type === "rosters");
    e.updateShape({ id: s.id, type: "rosters", props: { w: 430, h: 640 }, meta: { auto: false } });
  });
  await expect.poll(async () => (await box(w(page))).height).toBeCloseTo(640, 0);
  await goRound("by hand");

  // one from before GT-143
  await page.evaluate(([game, day]) => {
    const e = (window as any).editor;
    e.deleteShapes(e.getCurrentPageShapes().map((s: any) => s.id));
    e.createShape({ type: "rosters", x: 700, y: 200, props: { game, day, w: 356, h: 440, scale: 1 } });
  }, [GAME, DAY]);
  await expect(w(page).getByTestId("rosters-line")).toHaveCount(36);
  await expect.poll(async () => (await placeOf(page)).w).toBeCloseTo(356, 0);
  await expect.poll(async () => Math.abs((await box(w(page))).height - (await placeOf(page)).h)).toBeLessThan(1);
  await goRound("before");
});
