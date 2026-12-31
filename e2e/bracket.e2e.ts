import { whiteboardSaved } from "./helpers";
import { expect, test, type Page } from "./test";

/**
 * GT-154, GT-155: a bracket filled in with the NBA playoffs, the NBA Cup or a football cup (src/brackets/), LinkKit's own, played on the page. The
 * clock stands on 22 December 2026; the teams come from the local calendarkit's schedule and are read off the bracket.
 */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const DAY = "2026-12-22";
const w = (page: Page, n = 0) => page.getByTestId("bracket-widget").nth(n);
/** The rows of a round, top to bottom. */
const round = (page: Page, r: number, n = 0) => w(page, n).locator(`.gbr-row[data-round="${r}"]`);
const names = (page: Page, r: number, n = 0) => round(page, r, n).evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")!));
const NOBODY = "Not known yet";
const shapes = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.meta.bracket));
const stored = (page: Page, mapId: string) => page.evaluate((id) => localStorage.getItem(`linkkit:map:${id}`), mapId);
const picked = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).editor.getSelectedShapeIds());
const press = async (page: Page, r: number, i: number, n = 0) => {
  const b = (await round(page, r, n).nth(i).boundingBox())!;
  await page.mouse.move(b.x + b.width / 3, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.up();
};

async function open(page: Page) {
  await page.clock.install({ time: new Date(`${DAY}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}
/** `kind`: one of the NBA's, or a football cup by FootyKit's name for it. */
async function add(page: Page, kind: string) {
  const before = (await shapes(page)).length;
  await page.getByTestId("tools.widgets").click();
  await page.getByTestId("widget-bracket").click();
  await (kind.startsWith("nba-") ? page.getByTestId(`bracket-${kind}`) : page.locator(`[data-testid="bracket-football-cup"][data-id="${kind}"]`)).click({ timeout: 20_000 });
  await expect(page.getByTestId("bracket-picker")).toHaveCount(0, { timeout: 20_000 });
  await expect.poll(async () => (await shapes(page)).filter((s) => s.props.scale > 0).length).toBe(before + 1);
  await expect(round(page, 1).first()).toBeVisible();
}
const pageDay = (page: Page, day: string) =>
  page.evaluate((day) => {
    const e = (window as any).editor;
    e.updatePage({ id: e.getCurrentPageId(), meta: { ...e.getCurrentPage().meta, day } });
  }, day);

test("GT-154: the NBA playoffs: play to the Finals, take back, undo, reset, reload; the size never changes", async ({ page }) => {
  await open(page);
  await pageDay(page, "2026-12-15");
  await add(page, "nba-playoffs");
  // it arrives inside the window
  const at = (await w(page).boundingBox())!;
  expect(at.x).toBeGreaterThanOrEqual(0);
  expect(at.x + at.width).toBeLessThanOrEqual(1600);
  expect(at.y + at.height).toBeLessThanOrEqual(1000);
  // top to bottom: 9 v 10 and 7 v 8 of the West, then of the East
  const start = await names(page, 1);
  expect(new Set(start).size).toBe(8);
  expect(start).not.toContain(NOBODY);
  expect(await names(page, 2)).toEqual([NOBODY, NOBODY, NOBODY, NOBODY]);
  expect((await names(page, 3)).filter((n) => n === NOBODY)).toHaveLength(4);
  // our rows lie on LinkKit's
  const off = await w(page).evaluate((el) => {
    const mid = (e: Element) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    const theirs = [...el.querySelectorAll("[data-box-id] [data-player-row]")].map((e) => ({ at: mid(e), text: e.textContent!.trim() }));
    return [...el.querySelectorAll(".gbr-row")].map((e) => {
      const [x, y] = mid(e);
      const near = theirs.reduce((a, b) => (Math.hypot(a.at[0]! - x!, a.at[1]! - y!) < Math.hypot(b.at[0]! - x!, b.at[1]! - y!) ? a : b));
      return { dy: Math.abs(near.at[1]! - y!), same: near.text === e.getAttribute("aria-label") || e.getAttribute("aria-label") === "Not known yet" };
    });
  });
  expect(off).toHaveLength(42);
  expect(off.every((o) => o.same && o.dy < 3)).toBe(true);

  const [shape] = await shapes(page);
  const size = { w: shape.props.w, h: shape.props.h };
  const seeds = await stored(page, shape.props.mapId);

  // playable at once: no style panel over the first game
  expect(await picked(page)).toEqual([]);
  await press(page, 1, 0);
  await expect.poll(async () => (await names(page, 2))[1]).toBe(start[0]);

  // 7 v 8 in the West: the winner goes to the first round, the loser gets one more game
  await press(page, 1, 2);
  await expect.poll(async () => (await names(page, 3))[7]).toBe(start[2]);
  await expect.poll(async () => (await names(page, 2))[0]).toBe(start[3]);
  // a click plays, it does not pick up the widget
  expect(await picked(page)).toEqual([]);
  await press(page, 1, 1);
  await expect.poll(() => names(page, 2)).toEqual([start[3], start[1], NOBODY, NOBODY]);
  // hovering lights the way
  await expect(w(page).locator("[data-box-id][data-highlight]").first()).toBeVisible();
  await press(page, 1, 4);
  await press(page, 1, 6);
  await press(page, 2, 0);
  await press(page, 2, 2);
  await expect.poll(async () => (await names(page, 3)).filter((n) => n === NOBODY).length).toBe(0);
  expect((await names(page, 3))[1]).toBe(start[3]);
  // the top row everywhere, up to the champion
  for (const [r, games] of [[3, 8], [4, 4], [5, 2], [6, 1]] as const) for (let i = 0; i < games; i++) await press(page, r, i * 2);
  const champion = (await names(page, 3))[0]!;
  await expect(round(page, 6).first()).toHaveAttribute("data-winner", "");
  expect((await names(page, 6))[0]).toBe(champion);
  await expect(round(page, 5).filter({ hasText: "HOME" })).toHaveCount(2);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/bracket.png` });

  // the first pick taken back: what hung on it goes, the rest stays
  await press(page, 1, 2);
  await expect.poll(() => names(page, 2)).toEqual([NOBODY, start[1], start[7], start[4]]);
  expect((await names(page, 6))[0]).toBe(NOBODY);
  expect((await names(page, 6))[1]).not.toBe(NOBODY);
  // one undo brings all of it back
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await names(page, 6))[0]).toBe(champion);
  await expect(round(page, 6).first()).toHaveAttribute("data-winner", "");
  const played = await names(page, 6);

  // a drag that starts on a team moves the widget and picks nothing
  const b = (await round(page, 1).nth(1).boundingBox())!;
  await page.mouse.move(b.x + 20, b.y + 5);
  await page.mouse.down();
  await page.mouse.move(b.x + 40, b.y + 15, { steps: 4 });
  await page.mouse.move(b.x + 60, b.y + 25, { steps: 4 });
  await page.mouse.up();
  const moved = (await shapes(page))[0];
  expect(moved.x).toBeGreaterThan(shape.x);
  expect(await names(page, 6)).toEqual(played);

  // it stays after a reload, and when the page's day changes
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await pageDay(page, "2026-11-10");
  await expect.poll(() => names(page, 6)).toEqual(played);

  // reset asks first
  await page.evaluate((id) => void (window as any).editor.select(id), shape.id);
  await expect(page.getByTestId("bracket-seeded")).toHaveText("Standings before the games of Tue 15 Dec");
  await page.getByTestId("bracket-reset").click();
  await page.getByTestId("bracket-reset-no").click();
  expect(await names(page, 6)).toEqual(played);
  await page.getByTestId("bracket-reset").click();
  await page.getByTestId("bracket-reset-yes").click();
  await expect.poll(() => names(page, 6)).toEqual([NOBODY, NOBODY]);
  expect(await names(page, 1)).toEqual(start);
  const winners = (s: string | null) => Object.values((JSON.parse(s!) as any).map.nodes).filter((n: any) => n.match.winner).length;
  expect(winners(await stored(page, shape.props.mapId))).toBe(winners(seeds));
  await page.keyboard.press("Control+z");
  await expect.poll(() => names(page, 6)).toEqual(played);
  const last = (await shapes(page))[0];
  expect(last.props.w).toBeCloseTo(size.w, 0);
  expect(last.props.h).toBeCloseTo(size.h, 0);
});

test("GT-154: the NBA Cup on a free board, with the games played; a copy keeps its own picks; one undo takes a new one away", async ({ page }) => {
  await open(page);
  // (LinkKit never gives up its last map: with another one there, an undone bracket leaves nothing)
  await page.getByTestId("tools.map").click();
  await expect(page.getByTestId("map-name-field")).toBeFocused();
  await page.keyboard.type("Other");
  await page.keyboard.press("Escape");
  await add(page, "nba-cup");
  await expect(round(page, 1)).toHaveCount(8);
  await expect(round(page, 3)).toHaveCount(2);
  expect(await names(page, 1)).not.toContain(NOBODY);
  // by 22 December this season's Cup is over: its games are filled in
  await expect(w(page).locator(".gbr-row[data-winner]")).toHaveCount(7);
  await page.evaluate((id) => void (window as any).editor.select(id), (await shapes(page))[0].id);
  await expect(page.getByTestId("bracket-seeded")).toHaveText("The Cup as it was on Tue 22 Dec");
  const [one] = await shapes(page);
  const real = await names(page, 3);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/cup.png` });

  // a copy: its own map
  await page.keyboard.press("Control+d");
  await expect.poll(async () => (await shapes(page)).length).toBe(2);
  const two = (await shapes(page)).find((s) => s.id !== one.id);
  expect(two.props.mapId).not.toBe(one.props.mapId);
  await page.evaluate((id) => {
    const e = (window as any).editor;
    const s = e.getShape(id);
    e.updateShape({ id, type: s.type, y: s.y + s.props.h + 40 });
    e.selectNone();
  }, two.id);
  // the first game goes the other way, in the copy only
  const copy = page.locator(`[id="${two.id}"]`);
  const rows = copy.locator('.gbr-row[data-round="1"]');
  await expect(rows).toHaveCount(8);
  const lost = (await rows.nth(0).getAttribute("data-winner")) === null ? 0 : 1;
  const b = (await rows.nth(lost).boundingBox())!;
  await page.mouse.click(b.x + 30, b.y + b.height / 2);
  await expect(rows.nth(lost)).toHaveAttribute("data-winner", "");
  await expect(rows.nth(1 - lost)).not.toHaveAttribute("data-winner", "");
  const first = page.locator(`[id="${one.id}"]`);
  await expect(first.locator(".gbr-row[data-winner]")).toHaveCount(7);
  expect(await first.locator('.gbr-row[data-round="3"]').evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")))).toEqual(real);

  // the right-click menu has the reset too
  await page.mouse.click(b.x + 30, b.y + b.height / 2, { button: "right" });
  await page.getByRole("menuitem", { name: "Reset to the seeds…" }).click();
  await expect(page.getByTestId("bracket-ask")).toBeVisible();
  await page.getByTestId("bracket-reset-yes").click();
  await expect(copy.locator(".gbr-row[data-winner]")).toHaveCount(7);

  // a third, undone at once: gone from LinkKit too, back with a redo
  await add(page, "nba-cup");
  const three = (await shapes(page)).find((s) => s.id !== one.id && s.id !== two.id);
  expect(await stored(page, three.props.mapId)).not.toBeNull();
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await shapes(page)).length).toBe(2);
  await expect.poll(() => stored(page, three.props.mapId)).toBeNull();
  await page.keyboard.press("Control+y");
  await expect.poll(() => stored(page, three.props.mapId)).not.toBeNull();
});

test("GT-154: the teams can't be read: it says so, and nothing is placed", async ({ page }) => {
  await page.route("**/data/schedule.json*", (r) => r.abort());
  await open(page);
  await page.getByTestId("tools.widgets").click();
  await page.getByTestId("widget-search").fill("playoffs");
  await page.keyboard.press("Enter");
  await page.getByTestId("bracket-nba-playoffs").click();
  await expect(page.getByTestId("bracket-picker").getByRole("alert")).toHaveText("The teams did not load. Try again.", { timeout: 20_000 });
  expect(await shapes(page)).toEqual([]);
});

test("GT-155: a football cup from FootyKit: the games played are filled in; pick on, take back, reset", async ({ page }) => {
  await open(page);
  // the EFL Cup of FootyKit's recorded file: two rounds played, the quarter-finals drawn, the rest open
  await add(page, "eng.league_cup");
  expect([await round(page, 1).count(), await round(page, 2).count(), await round(page, 5).count()]).toEqual([32, 16, 2]);
  await expect(w(page).locator(".gbr-row[data-winner]")).toHaveCount(24);
  const quarter = await names(page, 3);
  expect(quarter).not.toContain(NOBODY);
  expect(await names(page, 4)).toEqual([NOBODY, NOBODY, NOBODY, NOBODY]);
  expect(await round(page, 1).first().getAttribute("title")).toMatch(/ beat .+ \d+-\d+/);
  expect(await round(page, 4).first().getAttribute("title")).toContain("Who plays whom here is not known yet");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/efl.png` });
  const [shape] = await shapes(page);
  const at = await stored(page, shape.props.mapId);

  for (let i = 0; i < 4; i++) await press(page, 3, i * 2);
  await expect.poll(() => names(page, 4)).toEqual([quarter[0], quarter[2], quarter[4], quarter[6]]);
  await press(page, 4, 1);
  await press(page, 4, 2);
  await expect.poll(() => names(page, 5)).toEqual([quarter[2], quarter[4]]);
  await press(page, 5, 0);
  await expect(round(page, 5).first()).toHaveAttribute("data-winner", "");
  // a winner taken back: what hung on it goes too
  await press(page, 3, 2);
  await expect.poll(() => names(page, 5)).toEqual([NOBODY, quarter[4]]);

  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect.poll(() => names(page, 5)).toEqual([NOBODY, quarter[4]]);
  await page.evaluate((id) => void (window as any).editor.select(id), shape.id);
  await expect(page.getByTestId("bracket-seeded")).toHaveText("EFL Cup 2026-27 as it was on Tue 22 Dec");
  await page.getByTestId("bracket-reset").click();
  await page.getByTestId("bracket-reset-yes").click();
  await expect.poll(() => names(page, 4)).toEqual([NOBODY, NOBODY, NOBODY, NOBODY]);
  await expect(w(page).locator(".gbr-row[data-winner]")).toHaveCount(24);
  const winners = (s: string | null) => Object.values((JSON.parse(s!) as any).map.nodes).filter((n: any) => n.match.winner).length;
  expect(winners(await stored(page, shape.props.mapId))).toBe(winners(at));
});

test("GT-155: two games are one match with both results in its hover; the World Cup; a cup with no teams can't be picked", async ({ page }) => {
  await open(page);
  await add(page, "conmebol.libertadores");
  await expect(round(page, 1)).toHaveCount(16);
  await expect(w(page).locator(".gbr-row[data-winner]")).toHaveCount(14);
  expect(await round(page, 1).first().getAttribute("title")).toMatch(/ beat .+ \d+-\d+.* over two games/);
  const [first] = await shapes(page);

  await page.getByTestId("tools.widgets").click();
  // its name fits in the list
  expect(await page.getByTestId("widget-bracket").locator("span").last().evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  await page.getByTestId("widget-bracket").click();
  const none = page.locator('[data-testid="bracket-football-cup"][data-id="uefa.champions"]');
  await expect(none).toHaveText(/Champions League 2026-27 · no teams yet/);
  await expect(none).toBeDisabled();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/choices.png` });
  await page.locator('[data-testid="bracket-football-cup"][data-id="fifa.world"]').click();
  await expect(page.getByTestId("bracket-picker")).toHaveCount(0, { timeout: 20_000 });
  await expect.poll(async () => (await shapes(page)).length).toBe(2);
  const world = page.locator(`[id="${(await shapes(page)).find((s) => s.id !== first.id).id}"]`);
  await expect(world.locator('.gbr-row[data-round="1"]')).toHaveCount(32);
  await expect(world.locator(".gbr-row[data-winner]")).toHaveCount(31);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/world.png` });
});

test("GT-155: FootyKit does not answer: the NBA's two are there, and the cups come with \"Try again\"", async ({ page }) => {
  await page.route("**/football/**", (r) => r.abort());
  await open(page);
  await page.getByTestId("tools.widgets").click();
  await page.getByTestId("widget-bracket").click();
  await expect(page.getByTestId("bracket-nba-cup")).toBeEnabled();
  await expect(page.getByTestId("bracket-picker")).toContainText("The football cups did not load.", { timeout: 20_000 });
  await page.unroute("**/football/**");
  await page.getByTestId("bracket-cups-again").click();
  await expect(page.locator('[data-testid="bracket-football-cup"][data-id="eng.league_cup"]')).toBeEnabled({ timeout: 20_000 });
  expect(await shapes(page)).toEqual([]);
});
