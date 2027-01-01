import { readFileSync } from "node:fs";

import { answer, BET, openBoard, place, standIn } from "./betsStandIn";
import { box } from "./helpers";
import { boardMenu, menu, rightClick, rules } from "./rightClick";
import { addOnGameBoard, DAY, feed, GAME, line, openGameBoard, shapes, w } from "./rostersStandIn";
import { expect, test, type Page } from "./test";

/** GT-84, GT-85: right-click menus inside live widgets (src/widgets/rightClick.tsx). */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const items = (page: Page) => menu(page).locator("a, button");
const boardItem = (page: Page, id: string) => boardMenu(page).getByTestId(`context-menu.widget-${id}`);

test("Rosters: the rules of a right-click", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  await rules(page, { thing: line(page, "Hart"), title: "Josh Hart", other: line(page, "Mobley"), head: w(page).locator(".gro-team > b").first(), first: "Full", empty: { x: 60, y: 900 } });
});

test("Rosters: a player's menu: his links, Playing / Questionable / Out, back to the list's, Hide; the left click as before", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  await page.keyboard.press("Escape");
  const hart = line(page, "Hart");
  await rightClick(page, hart);
  await expect(items(page)).toHaveText(["StatMuse builder ↗", "Hoop Rotations ↗", "Hart without Brunson ↗", "Playing", "Questionable", "Out", "Hide"]);
  await expect(menu(page).locator("[aria-checked=true]")).toHaveText("Playing");
  await page.getByTestId("thing-out").click();
  await expect(menu(page)).toHaveCount(0);
  await expect(hart).toHaveAttribute("data-status", "out");
  await expect(hart).toHaveAttribute("data-mine", "true");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("gauntlet:player-marks")!))).toEqual({ [DAY]: { "josh hart": { status: "out", full: "Josh Hart", team: "NYK" } } });

  // the gap between his name and his minutes is his too
  const b = await box(hart);
  await page.mouse.click(b.x + b.width * 0.6, b.y + b.height / 2, { button: "right" });
  await expect(menu(page).locator("[aria-checked=true]")).toHaveText("Out");
  await page.getByTestId("thing-unmark").click();
  await expect(hart).toHaveAttribute("data-status", "playing");
  await rightClick(page, hart);
  await expect(page.getByTestId("thing-unmark")).toHaveCount(0);
  await page.getByTestId("thing-hide").click();
  await expect(hart).toHaveCount(0);

  // a link opens in a new tab and closes the menu
  await page.context().route(/^https:\/\/rotationkit\.vercel\.app\//, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }));
  await rightClick(page, line(page, "Towns"));
  const [tab] = await Promise.all([page.context().waitForEvent("page"), page.getByTestId("thing-rotations").click()]);
  await tab.waitForLoadState("commit");
  expect(tab.url()).toBe("https://rotationkit.vercel.app/player?name=Karl-Anthony%20Towns");
  await tab.close();
  await expect(menu(page)).toHaveCount(0);

  // never the left click's menu and this one together
  const name = line(page, "Towns").getByTestId("rosters-name");
  await name.click();
  await expect(page.getByTestId("rosters-menu-player")).toBeVisible();
  await name.click({ button: "right" });
  await expect(menu(page)).toBeVisible();
  await expect(page.getByTestId("rosters-menu-player")).toHaveCount(0);
  await name.click();
  await expect(menu(page)).toHaveCount(0);
  await expect(page.getByTestId("rosters-menu-player")).toBeVisible();
});

test("Rosters: the widget's menu: Small / Full, Hide under 10 min, Show hidden, then copy and paste, which work", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  const head = w(page).locator(".gro-team > b").last(); // the style panel comes over the first
  await rightClick(page, head);
  await expect(boardItem(page, "show-hidden")).toHaveCount(0);
  await boardItem(page, "size").click();
  await expect(w(page)).toHaveAttribute("data-size", "full");
  await rightClick(page, head);
  await expect(boardItem(page, "size")).toHaveText("Small");
  await boardItem(page, "hide-under").click();
  await expect(w(page).getByTestId("rosters-hidden-away")).toHaveText("5 hidden");
  await rightClick(page, head);
  await expect(boardItem(page, "hide-under")).toHaveCount(0); // none left
  await boardItem(page, "show-hidden").click();
  await expect(w(page).getByTestId("rosters-show")).toHaveCount(10);
  // a hidden player's menu brings him back
  await rightClick(page, line(page, "Akins"));
  await page.getByTestId("thing-show").click();
  await expect(w(page).getByTestId("rosters-hidden-away")).toHaveText("4 hidden");
  await rightClick(page, head);
  await boardMenu(page).getByTestId("context-menu.duplicate").click();
  await expect(w(page)).toHaveCount(2);
});

test("a right-drag from a player moves the page and opens no menu; a text over a roster keeps the whiteboard's menu; the menu goes with its widget", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  await page.keyboard.press("Escape");
  const zoomed = await page.evaluate(() => {
    const e = (window as any).editor;
    // clear of the page's edge (GT-143), so it is still in sight when zoomed in
    const r = e.getCurrentPageShapes().find((x: any) => x.type === "rosters");
    e.updateShape({ id: r.id, type: r.type, x: 600, y: 120 });
    e.zoomIn(undefined, { immediate: true });
    return e.getZoomLevel();
  });
  expect(zoomed).toBeGreaterThan(1);
  await page.waitForTimeout(300);
  const cam = () => page.evaluate(() => (window as any).editor.getCamera().y as number);
  const y = await cam();
  const b = await box(line(page, "Hart"));
  await page.mouse.move(b.x + 10, b.y + 8);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(b.x + 10, b.y - 60, { steps: 6 });
  await page.mouse.up({ button: "right" });
  await page.waitForTimeout(300);
  expect(await cam()).toBeLessThan(y - 20);
  await expect(menu(page)).toHaveCount(0);
  await expect(boardMenu(page)).toHaveCount(0);

  // a box drawn over the line: the click is the box's
  const [s] = await shapes(page);
  await page.evaluate((s) => void (window as any).editor.createShape({ id: "shape:over", type: "geo", x: s.x + 10, y: s.y + 60, props: { w: 200, h: 60, fill: "solid" } }), s);
  await rightClick(page, page.locator('[data-shape-id="shape:over"]'));
  await expect(boardMenu(page)).toBeVisible();
  await expect(menu(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.evaluate(() => void (window as any).editor.deleteShape("shape:over"));

  await rightClick(page, line(page, "Hart"));
  await expect(menu(page)).toBeVisible();
  await page.evaluate((id) => void (window as any).editor.deleteShape(id), s.id);
  await expect(menu(page)).toHaveCount(0);
});

const SLATE_DAY = "2026-12-21"; // Knicks @ Cavaliers and more
const NBA = '[data-testid="slate-widget"]';
const MIX = '[data-testid="sport-slate-widget"]';
async function slate(page: Page, sports?: string) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${SLATE_DAY}T15:00:00Z`) });
  await openBoard(page);
  await page.evaluate(
    ({ date, sports }) => {
      const e = (window as any).editor;
      e.createShape({ id: "shape:s", type: sports ? "sport-slate" : "calendarkit-slate", x: 260, y: 110, props: { date, scale: 0.7, ...(sports ? { sports } : {}) }, meta: { corner: true } });
      e.selectNone();
    },
    { date: SLATE_DAY, sports },
  );
  const w = page.locator(sports ? MIX : NBA);
  await expect(w).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await page.waitForTimeout(500);
  return w;
}
const HEAD = { nba: '[data-testid="slate-header-label"]', "nba+football": '[data-testid="sport-slate-header-label"]' };

for (const kind of ["nba", "nba+football"] as const)
  test(`${kind} Slate: the rules of a right-click; the hover pop-ups and the "@" work after it`, async ({ page }) => {
    const s = await standIn(page, { [SLATE_DAY]: answer(SLATE_DAY, 2) });
    s.days[SLATE_DAY] = { ...answer(SLATE_DAY, 2), cards: answer(SLATE_DAY, 2).cards.map((c, i) => ({ ...c, title: i ? "Celtics ML" : "Hart over 7.5 rebounds", game: i ? "" : "Knicks @ Cavaliers" })) };
    const w = await slate(page, kind === "nba" ? undefined : kind);
    const card = w.locator('.ck-slate-card[data-game-id="0022600411"]');
    const other = w.locator('.ck-slate-card[data-game-id]:not([data-game-id="0022600411"])').first();
    await expect(card.locator("[data-gs-bets='1']")).toBeVisible({ timeout: 15_000 });
    await rules(page, { thing: card, title: "Knicks @ Cavaliers", other, head: w.locator(HEAD[kind]).first(), first: "Hide scores", empty: { x: 60, y: 900 } });

    // what the card already opens: the "@", the game's links, its board, the bets on it
    await rightClick(page, card.locator("[data-game-links]"));
    await expect(menu(page)).toBeVisible();
    await expect(menu(page).locator("p")).toHaveText(["Knicks @ Cavaliers", "Your bets"]);
    const labels = await items(page).allTextContents();
    expect(labels[0]).toBe("Both schedules ↗");
    expect(labels.slice(-2)).toEqual(["Board", "Hart over 7.5 rebounds · 1.50 · R$ 10,00 ↗"]);
    expect(labels.slice(1, -2).filter((l) => !l.includes("last 10"))).toEqual(["NBA.com ↗"]); // GT-103; the game is not over (each team's "last 10": CK-190)
    // no pop-up of a chip under or beside the open menu
    const chip = await box(card.locator("[data-game-links]"));
    await page.mouse.move(chip.x - 30, chip.y);
    await page.mouse.move(chip.x + 3, chip.y + 3, { steps: 6 });
    await page.waitForTimeout(400);
    await expect(page.locator(".ck-series-pop, .ck-tooltip")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(menu(page)).toHaveCount(0);

    // the same links as the button's own pop-up, which opens as before
    await page.mouse.move(60, 900);
    await page.mouse.move(chip.x + chip.width / 2 - 3, chip.y + chip.height / 2, { steps: 3 });
    await page.mouse.move(chip.x + chip.width / 2, chip.y + chip.height / 2, { steps: 2 });
    const pop = page.getByTestId("game-links-popup");
    await expect(pop).toBeVisible();
    expect(await pop.locator("a.ck-game-link").allInnerTexts()).toEqual(labels.slice(1, -2));
    await page.mouse.move(60, 900, { steps: 3 });
    await expect(pop).toHaveCount(0);
    const at = card.locator(".ck-slate-at", { hasText: /^\s*[@N]\s*$/ });
    const b = await box(at);
    const [tab] = await Promise.all([page.context().waitForEvent("page"), page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)]);
    expect(tab.url()).toContain("view=matchup&game=0022600411");
    await tab.close();

    // the Slate's own items
    await rightClick(page, w.locator(HEAD[kind]).first());
    await boardItem(page, "scores").click();
    await expect(w).toHaveAttribute("data-scores", "hidden");
    // GT-145: a football card has a menu of its own: the match on other sites, its board and (GT-165) its note
    if (kind !== "nba" && (await w.locator(".fk-card").count())) {
      await rightClick(page, w.locator(".fk-card").first());
      await expect(menu(page).locator("p")).toHaveText([/ x /]);
      expect(await items(page).allTextContents()).toEqual(["Sofascore ↗", "FotMob ↗", "FootyKit ↗", "Board", "Write a note"]);
      await page.keyboard.press("Escape");
      await expect(menu(page)).toHaveCount(0);
    }
    // Board makes the game's board and opens it
    await rightClick(page, card);
    await page.getByTestId("thing-board").click();
    await page.waitForURL(/\?game=0022600411/);
  });

test("a Slate on the game's own board: no Board item for that game", async ({ page }) => {
  await feed(page);
  await openGameBoard(page);
  await page.evaluate((date) => {
    const e = (window as any).editor;
    e.createShape({ id: "shape:s", type: "calendarkit-slate", x: 260, y: 110, props: { date, scale: 0.7 }, meta: { corner: true } });
    e.selectNone();
  }, DAY);
  const slateWidget = page.locator(NBA);
  await expect(slateWidget).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await rightClick(page, slateWidget.locator(`.ck-slate-card[data-game-id="${GAME}"]`));
  await expect(page.getByTestId("thing-matchup")).toBeVisible();
  await expect(page.getByTestId("thing-board")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await rightClick(page, slateWidget.locator(`.ck-slate-card[data-game-id]:not([data-game-id="${GAME}"])`).first());
  await expect(page.getByTestId("thing-board")).toBeVisible();
});

test("Injuries: the rules of a right-click; Watch and Stop watching; the widget's items", async ({ page }) => {
  await feed(page);
  await page.clock.install({ time: new Date(`${DAY}T18:00:00Z`) });
  await openBoard(page);
  await page.getByTestId("tools.injuries").click();
  const inj = page.getByTestId("injuries-widget");
  await expect(inj).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
  const of = (name: string) => inj.getByTestId("injuries-line").filter({ hasText: name });
  await rules(page, { thing: of("J. Brunson"), title: "Jalen Brunson", other: of("E. Mobley"), head: inj.locator(".gin-head b"), first: "Watched only", empty: { x: 60, y: 900 } });
  await rightClick(page, of("E. Mobley"));
  await expect(items(page)).toHaveText(["Watch", "Playing", "Questionable", "Out"]);
  await items(page).first().click();
  await expect(of("E. Mobley")).toHaveAttribute("data-watched", "true");
  await rightClick(page, inj.locator(".gin-head b"));
  await boardItem(page, "watched-only").click();
  await expect(inj.getByTestId("injuries-line")).toHaveCount(1);
  await rightClick(page, of("E. Mobley"));
  // GT-86: his status, and back to the list's
  await items(page).filter({ hasText: "Out" }).click();
  await expect(of("E. Mobley")).toHaveAttribute("data-status", "out");
  await rightClick(page, of("E. Mobley"));
  await expect(items(page)).toHaveText(["Stop watching", "Playing", "Questionable", "Out", "Why…", "Back to the list's"]);
  await items(page).last().click();
  await expect(of("E. Mobley")).toHaveAttribute("data-status", "questionable");
  await rightClick(page, of("E. Mobley"));
  await items(page).first().click();
  await expect(inj.getByTestId("injuries-line")).toHaveCount(0);
});

test("the stat card: the rules of a right-click; Refresh asks ESPN again, Open on StatMuse opens it", async ({ page }) => {
  let asked = 0;
  await page.route(/^https:\/\/site\.web\.api\.espn\.com\/.*\/athletes\/5104157\/gamelog/, (r) => {
    asked++;
    const season = new URL(r.request().url()).searchParams.get("season") === "2026" ? "2026" : "2027";
    return r.fulfill({ json: JSON.parse(readFileSync(`src/stats/fixtures/gamelog-${season}.json`, "utf8")), headers: { "Access-Control-Allow-Origin": "*" } });
  });
  await page.context().route(/^https:\/\/www\.statmuse\.com\//, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }));
  await openBoard(page);
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.createShape({ id: "shape:stats", type: "player-stats", x: 300, y: 200, props: { player: "Victor Wembanyama", espn: "5104157", last: 5, stats: ["PTS", "REB"] } });
    e.selectNone();
  });
  const card = page.getByTestId("stats-widget");
  await expect(card).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
  await rules(page, { thing: card.getByTestId("stats-game").first(), title: "Victor Wembanyama", head: card.getByTestId("stats-chip"), first: "Refresh", empty: { x: 60, y: 900 } });
  const before = asked;
  await rightClick(page, card.getByTestId("stats-average"));
  await expect(items(page)).toHaveText(["Refresh", "Change", "Open on StatMuse ↗"]);
  await page.getByTestId("thing-refresh").click();
  await expect.poll(() => asked).toBeGreaterThan(before);
  await expect(card).not.toHaveAttribute("data-asking", "true");
  await rightClick(page, card.getByTestId("stats-game").first());
  const [tab] = await Promise.all([page.context().waitForEvent("page"), page.getByTestId("thing-statmuse").click()]);
  await tab.waitForLoadState("commit");
  expect(tab.url()).toContain("https://www.statmuse.com/");
  await tab.close();
});

test("Bets: a bet has no menu of its own; the widget's items stand over copy and paste, and work; a wheel turn closes them", async ({ page }) => {
  await standIn(page, { "2026-12-07": answer("2026-12-07", 3) });
  await openBoard(page);
  await place(page, "2026-12-07", "shape:bets", { x: 700, y: 250 });
  const bets = page.getByTestId("bets-widget");
  await expect(bets).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
  // (the ⟳ keeps its presses to itself, but not a right-click)
  for (const l of [bets.locator(BET).first(), bets.getByTestId("bets-refresh"), bets.getByTestId("bets-title")]) {
    await rightClick(page, l);
    await expect(menu(page)).toHaveCount(0);
    await expect(boardMenu(page).getByRole("menuitem").first()).toHaveText("Show as cards");
    await expect(boardMenu(page).getByTestId("context-menu.copy")).toBeVisible();
    await page.mouse.move(60, 900);
    await page.mouse.wheel(0, 60);
    await expect(boardMenu(page)).toHaveCount(0);
  }
  await page.mouse.wheel(0, -200);
  await page.waitForTimeout(300);
  await rightClick(page, bets.getByTestId("bets-title"));
  await boardItem(page, "layout").click();
  await expect(bets).toHaveAttribute("data-layout", "cards");
  await rightClick(page, bets.getByTestId("bets-title"));
  const [tab] = await Promise.all([page.context().waitForEvent("page"), boardItem(page, "open").click()]);
  await tab.waitForLoadState("commit");
  expect(new URL(tab.url()).pathname).toBe("/bets");
  await tab.close();
});
