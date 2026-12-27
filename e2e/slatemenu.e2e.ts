import { expect, test, type BrowserContext, type Locator, type Page } from "./test";

/**
 * GT-24, the game's menu button, a small down arrow (calendarkit CK-47, CK-119): every NBA card on the
 * whiteboard has calendarkit's own game button, on the NBA Slate and on the
 * NBA + Football Slate (notes hidden or on show). Pointing at it opens
 * calendarkit's little window of links to that very game (GT-103, calendarkit
 * CK-165: Hoop Rotations once it is over, and NBA.com) in the page's one popup
 * layer; a link opens in a new tab; a pan closes the window; a drag from the button still moves the
 * Slate. On a very cold game the button is "❄" and the window says how cold.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

type RawGame = { gameId: string; gameDateEst: string; gameDateTimeUTC: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
type Snapshot = { matches: { id: string; t: string; tbd?: boolean }[] };

/** The Slate day of an instant: São Paulo's day (UTC-3), starting at 05:00. */
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);

/** A day with football matches and 4 or more NBA games, all of that same NBA night, after the NBA Cup. */
async function bothDay(page: Page) {
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const foot = new Set(snap.matches.filter((m) => !m.tbd).map((m) => slateDay(m.t)));
  const nights: Record<string, RawGame[]> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002") && g.gameDateTimeUTC) (nights[g.gameDateEst.slice(0, 10)] ??= []).push(g);
  const dates = Object.keys(nights).sort();
  const date = dates.find((d) => d >= "2027-01-05" && foot.has(d) && nights[d]!.length >= 4 && nights[d]!.every((g) => slateDay(g.gameDateTimeUTC) === d))!;
  expect(date, "a day with both sports").toBeTruthy();
  return { date, ids: nights[date]!.map((g) => g.gameId) };
}

const mix = (page: Page) => page.locator('[id="shape:mix"] [data-testid="sport-slate-widget"]');
const single = (page: Page) => page.locator('[id="shape:nba"] [data-testid="slate-widget"]');
const settled = (page: Page) => expect.poll(() => page.evaluate(() => (window as any).editor.getCurrentPageShapes().every((s: any) => s.props.scale > 0))).toBe(true);
const POPUP = '[data-testid="slate-popups"] [data-testid="game-links-popup"]';
const EMPTY = { x: 1700, y: 950 };

/** The pages the window's links lead to: none is really opened. */
const noOutside = (context: BrowserContext) =>
  Promise.all(["https://www.nba.com/**", "https://rotationkit.vercel.app/**"].map((u) => context.route(u, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }))));

/** An NBA + Football Slate of `date` on the left and the NBA Slate of the same night on the right. */
async function open(page: Page, date: string, now = `${date}T15:00:00Z`) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(now) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate(
    ({ date }) => {
      const e = (window as any).editor;
      e.createShape({ id: "shape:mix", type: "sport-slate", x: 40, y: 110, props: { date, sports: "nba+football", scale: 0.4 }, meta: { corner: true } });
      e.createShape({ id: "shape:nba", type: "calendarkit-slate", x: 1000, y: 110, props: { date, scale: 0.4 }, meta: { corner: true } });
    },
    { date },
  );
  await expect(mix(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect(single(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await settled(page);
  await page.evaluate(() => void (window as any).editor.selectNone());
}

const centerOf = async (l: Locator) => {
  const b = (await l.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
async function hover(page: Page, l: Locator) {
  await page.mouse.move(EMPTY.x, EMPTY.y);
  const to = await centerOf(l);
  await page.mouse.move(to.x - 3, to.y, { steps: 3 });
  await page.mouse.move(to.x, to.y, { steps: 2 });
}
const selected = (page: Page) => page.evaluate(() => (window as any).editor.getSelectedShapeIds() as string[]);
const shapeAt = (page: Page, id: string) => page.evaluate((id) => { const s = (window as any).editor.getShape(id); return { x: s.x as number, y: s.y as number }; }, id);

const NBA_COM = /^https:\/\/www\.nba\.com\/game\/[a-z]{3}-vs-[a-z]{3}-(\d{10})$/;

/** The menu's links to the game itself. The live calendarkit also has each team's "last 10" (CK-190, v1.227.0; not in the pinned copy). */
const GAME_LINKS = 'a.ck-game-link:not(:has-text("last 10"))';

/** The button on a card opens the window with the links to that game (`over`: Hoop Rotations too); the last one, NBA.com, opens in a new tab. */
async function buttonWorks(page: Page, context: BrowserContext, card: Locator, id: string, over = false) {
  const button = card.getByTestId("game-menu");
  await expect(button).toHaveCount(1);
  await expect(button.getByTestId("game-menu-chevron")).toBeVisible();
  await hover(page, button);
  const pop = page.locator(POPUP);
  await expect(pop).toBeVisible();
  const links = pop.locator(GAME_LINKS);
  await expect(links).toHaveText(over ? ["Hoop Rotations ↗", "NBA.com ↗"] : ["NBA.com ↗"]);
  if (over) await expect(links.first()).toHaveAttribute("href", `https://rotationkit.vercel.app/?game=${id}`);
  // the window is whole inside the browser window; the Slate is drawn at 0.4, so the window at half size, the
  // smallest it goes (GT-39)
  const box = (await pop.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(1920);
  expect(box.y + box.height).toBeLessThanOrEqual(1080);
  expect(await pop.evaluate((el) => el.getBoundingClientRect().width / (el as HTMLElement).offsetWidth)).toBeCloseTo(0.5, 2);
  const to = await centerOf(links.last());
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.waitForTimeout(300);
  await expect(pop).toBeVisible();
  const [tab] = await Promise.all([context.waitForEvent("page"), page.mouse.click(to.x, to.y)]);
  await tab.waitForLoadState();
  expect(NBA_COM.exec(tab.url())?.[1], tab.url()).toBe(id);
  await tab.close();
  expect(page.url()).not.toContain("nba.com");
  await page.mouse.move(EMPTY.x, EMPTY.y, { steps: 2 });
  await expect(page.locator(POPUP)).toHaveCount(0);
  expect(await selected(page)).toEqual([]);
}

test('GT-24 "⋯": every NBA card of the NBA Slate has calendarkit\'s game button; pointing at it opens its window of links, a link opens in a new tab, a pan closes the window, and a drag from the button moves the Slate', async ({ page, context }) => {
  const { date, ids } = await bothDay(page);
  await noOutside(context);
  await open(page, date);
  const w = single(page);
  await expect(w.getByTestId("game-menu")).toHaveCount(ids.length);
  for (const id of ids) await expect(w.locator(`.ck-slate-card[data-game-id="${id}"]`).getByTestId("game-menu")).toHaveCount(1);
  await buttonWorks(page, context, w.locator(`.ck-slate-card[data-game-id="${ids[0]}"]`), ids[0]!);

  const button = w.locator(`.ck-slate-card[data-game-id="${ids[1]}"]`).getByTestId("game-menu");

  // a press on the button that moves is a drag of the Slate
  const before = await shapeAt(page, "shape:nba");
  const from = await centerOf(button);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 60, from.y + 40, { steps: 8 });
  await page.mouse.up();
  const after = await shapeAt(page, "shape:nba");
  expect(Math.round(after.x - before.x)).toBe(60);
  expect(Math.round(after.y - before.y)).toBe(40);

  // a pan closes the open window at once (at 120%, so the view can pan: at 100% the page fills the window)
  await page.evaluate(() => void (window as any).editor.setCamera({ x: 0, y: 0, z: 1.2 }));
  await hover(page, button);
  await expect(page.locator(POPUP)).toBeVisible();
  await page.evaluate(() => {
    const e = (window as any).editor;
    const c = e.getCamera();
    const was = JSON.stringify(c);
    e.setCamera({ x: c.x - 150, y: c.y - 150, z: c.z });
    if (JSON.stringify(e.getCamera()) === was) throw new Error("the camera did not move");
  });
  await expect(page.locator(POPUP)).toHaveCount(0);
  expect(context.pages()).toHaveLength(1);
});

test('GT-24 "⋯": on the NBA + Football Slate every NBA card has the same button and window, notes hidden or on show; a football card keeps footykit\'s own', async ({ page, context }) => {
  const { date, ids } = await bothDay(page);
  await noOutside(context);
  await open(page, date);
  const w = mix(page);
  const nbaCell = (id: string) => w.locator(`[data-testid="sport-slate-cell"][data-sport="nba"][data-id="${id}"]`);
  for (const notes of ["hidden", "shown"] as const) {
    if (notes === "shown") {
      await page.evaluate(() => void (window as any).editor.updateShape({ id: "shape:mix", type: "sport-slate", props: { hideNotes: false } }));
      await expect(w).toHaveAttribute("data-notes", "shown");
      await expect(w.locator(".ck-gnote").first()).toBeVisible();
    }
    await expect(w.locator('[data-testid="sport-slate-cell"][data-sport="nba"]').getByTestId("game-menu"), `notes ${notes}`).toHaveCount(ids.length);
    await expect(w.locator('[data-testid="sport-slate-cell"][data-sport="football"] [data-game-links]')).toHaveCount(0);
    for (const id of ids) await expect(nbaCell(id).getByTestId("game-menu")).toHaveCount(1);
    await buttonWorks(page, context, nbaCell(ids[0]!), ids[0]!);
    // the button is inside its card: nothing is pushed out of the cell
    const cell = (await nbaCell(ids[0]!).boundingBox())!;
    const b = (await nbaCell(ids[0]!).getByTestId("game-menu").boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(cell.x);
    expect(b.x + b.width).toBeLessThanOrEqual(cell.x + cell.width);
    expect(b.y).toBeGreaterThanOrEqual(cell.y);
    expect(b.y + b.height).toBeLessThanOrEqual(cell.y + cell.height);
  }
});

for (const kit of ["live", "pinned"] as const)
  test(`GT-103: once a game is over its window has Hoop Rotations and NBA.com, and a right-click on the card the same two (${kit} kit)`, async ({ page, context }) => {
    const { date, ids } = await bothDay(page);
    await noOutside(context);
    if (kit === "pinned") await page.route("**/calendar/slatekit/manifest.json", (r) => r.fulfill({ status: 404, body: "" }));
    await open(page, date, new Date(Date.parse(`${date}T15:00:00Z`) + 2 * 86_400_000).toISOString());
    const id = ids[0]!;
    for (const card of [single(page).locator(`.ck-slate-card[data-game-id="${id}"]`), mix(page).locator(`[data-testid="sport-slate-cell"][data-sport="nba"][data-id="${id}"]`)]) {
      await buttonWorks(page, context, card, id, true);
      await card.getByTestId("game-menu").click({ button: "right" });
      const items = page.getByTestId("thing-menu").getByRole("menuitem");
      await expect(items.filter({ hasText: "Hoop Rotations" })).toHaveAttribute("href", `https://rotationkit.vercel.app/?game=${id}`);
      await expect(items.filter({ hasText: "NBA.com" })).toHaveAttribute("href", NBA_COM);
      await expect(items.filter({ hasText: /injur|props/i })).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(items).toHaveCount(0);
      await page.mouse.move(EMPTY.x, EMPTY.y);
      await expect(page.locator(POPUP)).toHaveCount(0);
    }
  });

test('GT-24 "⋯": a very cold game\'s button is "❄" on both Slates, and its window says how cold it feels', async ({ page, context }) => {
  const { date, ids } = await bothDay(page);
  await noOutside(context);
  // the weather service's answer: −20 °C at every arena, every hour of the three days asked for
  let asked = 0;
  await page.route("https://api.open-meteo.com/**", (r) => {
    asked++;
    const u = new URL(r.request().url());
    const places = u.searchParams.get("latitude")!.split(",").length;
    const start = Date.parse(`${u.searchParams.get("start_date")}T00:00:00Z`);
    const time = Array.from({ length: 72 }, (_, i) => new Date(start + i * 3_600_000).toISOString().slice(0, 16));
    const one = { hourly: { time, apparent_temperature: time.map(() => -20) } };
    return r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(places === 1 ? one : Array.from({ length: places }, () => one)) });
  });
  await open(page, date);
  for (const [name, w] of [["NBA Slate", single(page)], ["NBA + Football Slate", mix(page)]] as const) {
    const cold = w.locator('[data-testid="game-menu"][data-cold="-20"]');
    await expect(cold, name).toHaveCount(ids.length);
    await expect(cold.first()).toHaveText("❄");
    await hover(page, cold.first());
    const line = page.locator(POPUP).getByTestId("cold-line");
    await expect(line).toBeVisible();
    await expect(line).toContainText("Feels like −20 °C at tip-off in");
    await expect(page.locator(`${POPUP} ${GAME_LINKS}`)).toHaveText(["NBA.com ↗"]);
    await page.mouse.move(EMPTY.x, EMPTY.y, { steps: 2 });
    await expect(page.locator(POPUP)).toHaveCount(0);
  }
  // with notes on show the NBA + Football Slate's cards keep the mark
  await page.evaluate(() => void (window as any).editor.updateShape({ id: "shape:mix", type: "sport-slate", props: { hideNotes: false } }));
  await expect(mix(page).locator(".ck-gnote").first()).toBeVisible();
  await expect(mix(page).locator('[data-testid="game-menu"][data-cold="-20"]')).toHaveCount(ids.length);
  // one request for the night, however many cards and Slates show it
  expect(asked).toBe(1);
});
