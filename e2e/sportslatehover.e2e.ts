import { expect, test, type Locator, type Page } from "./test";

import { box } from "./helpers";

/**
 * GT-24: on a Combined Slate (NBA + Football) the NBA cards hover and click
 * exactly as on the NBA Slate: the same popups, word for word (both Slates
 * are put on one page and compared), the same closing rules (GT-9), the same
 * links. The football cards are footykit's, as on the Football Slate.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

type RawGame = { gameId: string; gameDateEst: string; gameDateTimeUTC: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
type Snapshot = { matches: { id: string; t: string; tbd?: boolean }[] };

/** The Slate day of an instant: São Paulo's day (UTC-3), starting at 05:00. */
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);

/** A day with football matches and 4 or more NBA games, all of that same NBA night, two weeks or more into the
    season (teams have records, streaks and earlier meetings). */
async function bothDay(page: Page) {
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const foot = new Set(snap.matches.filter((m) => !m.tbd).map((m) => slateDay(m.t)));
  const nights: Record<string, RawGame[]> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002") && g.gameDateTimeUTC) (nights[g.gameDateEst.slice(0, 10)] ??= []).push(g);
  const dates = Object.keys(nights).sort();
  const date = dates.find((d, i) => i >= 14 && foot.has(d) && nights[d]!.length >= 4 && nights[d]!.every((g) => slateDay(g.gameDateTimeUTC) === d))!;
  expect(date, "a day with both sports").toBeTruthy();
  return { date, games: nights[date]! };
}

const mix = (page: Page) => page.locator('[id="shape:mix"] [data-testid="sport-slate-widget"]');
const single = (page: Page) => page.locator('[id="shape:nba"] [data-testid="slate-widget"]');

/** A Combined Slate of `date` on the left; with `withNba`, the NBA Slate of the same night on the right. */
async function open(page: Page, date: string, withNba = false) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate(
    ({ date, withNba }) => {
      const e = (window as any).editor;
      e.createShape({ id: "shape:mix", type: "sport-slate", x: 240, y: 120, props: { date, sports: "nba+football" }, meta: { corner: true } });
      if (withNba) e.createShape({ id: "shape:nba", type: "calendarkit-slate", x: 900, y: 120, props: { date, hideNotes: true }, meta: { corner: true } });
    },
    { date, withNba },
  );
  await expect(mix(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  if (withNba) await expect(single(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => (window as any).editor.getCurrentPageShapes().every((s: any) => s.props.scale > 0))).toBe(true);
  await page.evaluate(() => void (window as any).editor.selectNone());
}

const TARGETS = [
  { name: "record tooltip", sel: '[data-side="away"] .ck-slate-rec[data-tip]', popup: "tooltip" },
  { name: "streak popup", sel: '[data-side="away"] [data-testid="slate-streak"][data-streak]', popup: "streak-popup" },
  { name: "season-series popup", sel: '[data-testid="series-chip"]', popup: "series-popup" },
] as const;
const POPUPS = '[data-testid="tooltip"], [data-testid="streak-popup"], [data-testid="series-popup"]';
const fullCard = (w: Locator) => w.locator(`.ck-slate-card:has(${TARGETS[0].sel}):has(${TARGETS[1].sel}):has(${TARGETS[2].sel})`).first();
const selected = (page: Page) => page.evaluate(() => (window as any).editor.getSelectedShapeIds() as string[]);

/** An empty spot of the window: under both Slates. */
const EMPTY = { x: 1700, y: 1000 };
async function hover(page: Page, target: Locator) {
  const b = await box(target);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
}
async function away(page: Page) {
  await page.mouse.move(EMPTY.x, EMPTY.y, { steps: 2 });
  await expect(page.locator(POPUPS)).toHaveCount(0);
}

test("GT-24: on a Combined Slate an NBA card's record, streak and season-series popups open on hover, nothing selected, and say word for word what the NBA Slate's say; the football cards are as on the Football Slate", async ({ page }) => {
  const { date } = await bothDay(page);
  await open(page, date, true);
  const id = (await fullCard(mix(page)).getAttribute("data-game-id"))!;
  const onMix = mix(page).locator(`.ck-slate-card[data-game-id="${id}"]`);
  const onNba = single(page).locator(`.ck-slate-card[data-game-id="${id}"]`);
  await expect(onNba).toHaveCount(1);
  for (const t of TARGETS) {
    await away(page);
    await hover(page, onNba.locator(t.sel).first());
    await expect(page.getByTestId(t.popup), `NBA Slate: ${t.name}`).toBeVisible();
    const want = await page.getByTestId(t.popup).innerText();
    expect(want.trim().length, t.name).toBeGreaterThan(0);
    await away(page);
    await hover(page, onMix.locator(t.sel).first());
    await expect(page.getByTestId(t.popup), `Combined Slate: ${t.name}`).toBeVisible();
    expect(await page.getByTestId(t.popup).innerText(), t.name).toBe(want);
    // inside the window, in the page's one popup layer
    const r = await page.getByTestId(t.popup).evaluate((el) => {
      const b = el.getBoundingClientRect();
      return { in: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight, layer: !!el.closest('[data-testid="slate-popups"]') };
    });
    expect(r, t.name).toEqual({ in: true, layer: true });
  }
  // the season series' ◀ (an earlier season) answers on the Combined Slate too
  const back = page.getByTestId("series-popup").getByRole("button").first();
  if (await back.count()) {
    await back.click();
    await expect(page.getByTestId("series-popup")).toBeVisible();
  }
  expect(await selected(page)).toEqual([]);

  // the NBA card shows what the NBA Slate's card shows (the same text), still 509 × 78
  expect(await onMix.innerText()).toBe(await onNba.innerText());
  expect(await onMix.evaluate((el) => [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight])).toEqual([509, 78]);

  // the football lines say what the cards of that day's Football Slate say (the squares, tags and stadium are in the
  // line's hover window, GT-151: footylines.e2e.ts; their own hover and clicks: footyhover.e2e.ts)
  await page.evaluate((date) => void (window as any).editor.createShape({ id: "shape:foot", type: "sport-slate", x: 60, y: 700, props: { date, sports: "football" }, meta: { corner: true } }), date);
  const foot = page.locator('[id="shape:foot"] [data-testid="sport-slate-widget"]');
  await expect(foot).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  const facts = (w: Locator) => w.locator('[data-testid="slate-card"]').evaluateAll((els) => els.map((el) => `${el.getAttribute("data-match-id")} ${getComputedStyle(el).pointerEvents} ${[".fk-card-time", ".fk-card-chips", ".fk-card-teamcell", ".fk-card-streak", ".fk-card-odds"].map((s) => [...el.querySelectorAll(s)].map((x) => x.textContent).join(" v ")).join(" · ")}`));
  // once both have settled: a badge with no picture anywhere turns into its short name ("NAV") only after its image
  // tries fail (footykit FK-109), later on the Slate made last
  await expect
    .poll(async () => {
      const [a, b] = [(await facts(mix(page))).join("\n"), (await facts(foot)).join("\n")];
      return a === b ? "same" : `${a}\n≠\n${b}`;
    }, { timeout: 15_000 })
    .toBe("same");
});

test("GT-24: a Combined Slate's popups close as the NBA Slate's (GT-9): within 100 ms of leaving, one at a time, at once on a pan or a zoom", async ({ page }) => {
  const { date } = await bothDay(page);
  await open(page, date);
  const card = fullCard(mix(page));
  for (const t of TARGETS) {
    const el = card.locator(t.sel).first();
    await hover(page, el);
    await expect(page.getByTestId(t.popup), t.name).toBeVisible();
    await page.evaluate((sel) => {
      const w = ((window as any).__pop = { left: 0, gone: 0 });
      const tick = () => (document.querySelector(sel) ? requestAnimationFrame(tick) : (w.gone = performance.now()));
      requestAnimationFrame(tick);
    }, `[data-testid="${t.popup}"]`);
    await el.evaluate((e) => e.addEventListener("mouseleave", () => ((window as any).__pop.left = performance.now()), { once: true }));
    await page.mouse.move(EMPTY.x, EMPTY.y);
    await expect.poll(() => page.evaluate(() => (window as any).__pop.gone as number), { timeout: 2000 }).toBeGreaterThan(0);
    const w = await page.evaluate(() => (window as any).__pop as { left: number; gone: number });
    expect(w.left, `${t.name}: left seen`).toBeGreaterThan(0);
    expect(w.gone - w.left, `${t.name}: ms from leaving to gone`).toBeLessThanOrEqual(100);
    await expect(page.locator(POPUPS)).toHaveCount(0);
  }
  // one at a time: streak, then the series chip of another card
  await hover(page, card.locator(TARGETS[1].sel).first());
  await expect(page.getByTestId("streak-popup")).toBeVisible();
  await hover(page, mix(page).locator(TARGETS[2].sel).last());
  await expect(page.getByTestId("series-popup")).toBeVisible();
  await expect(page.locator(POPUPS)).toHaveCount(1);
  await away(page);

  // a zoom and a pan, the pointer kept still on the streak: closed at once
  await page.evaluate(() => void (window as any).editor.setCamera({ x: 0, y: 0, z: 1.2 }));
  for (const to of ["{ x: c.x, y: c.y, z: c.z * 1.05 }", "{ x: c.x - 3, y: c.y - 3, z: c.z }"]) {
    await away(page);
    await hover(page, card.locator(TARGETS[1].sel).first());
    await expect(page.getByTestId("streak-popup")).toBeVisible();
    const ms = await page.evaluate(
      (to) =>
        new Promise<number>((resolve, reject) => {
          const e = (window as any).editor;
          const c = e.getCamera();
          const was = JSON.stringify(c);
          const t0 = performance.now();
          e.setCamera(new Function("c", `return ${to}`)(c));
          if (JSON.stringify(e.getCamera()) === was) return reject(new Error("the camera did not move"));
          // seen at the DOM change itself (a frame can be late while other tests run)
          const gone = () => !document.querySelector('[data-testid="streak-popup"]');
          if (gone()) return resolve(performance.now() - t0);
          const mo = new MutationObserver(() => gone() && (mo.disconnect(), resolve(performance.now() - t0)));
          mo.observe(document.body, { childList: true, subtree: true });
          setTimeout(() => (mo.disconnect(), resolve(1000)), 1000);
        }),
      to,
    );
    expect(ms, `closed ${ms} ms after ${to}`).toBeLessThan(50);
  }
  expect(await selected(page)).toEqual([]);
});

test("GT-24: a Combined Slate's NBA links work as the NBA Slate's: ↗ opens the game's hoopsjunkie page, a team name its Team Calendar, a game of the streak popup its page, each in a new tab; a drag from a team name moves the widget", async ({ page, context }) => {
  await context.route("https://hoopsjunkie.io/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>hj</title>" }));
  const { date } = await bothDay(page);
  await open(page, date);
  const card = fullCard(mix(page));

  const [hj] = await Promise.all([context.waitForEvent("page"), card.getByTestId("game-link").click()]);
  await hj.waitForLoadState();
  expect(hj.url()).toMatch(new RegExp(`^https://hoopsjunkie\\.io/games/${date}/[a-z]{3}-vs-[a-z]{3}$`));
  await hj.close();

  const name = card.locator('[data-side="home"] .ck-slate-name');
  const tri = (await name.getAttribute("data-tricode"))!;
  const [team] = await Promise.all([context.waitForEvent("page"), name.click()]);
  await team.waitForLoadState();
  const u = new URL(team.url());
  expect(u.pathname).toBe("/calendar/");
  expect(Object.fromEntries(u.searchParams)).toMatchObject({ view: "team", layout: "calendar", team: tri, on: date });
  await team.close();

  // pointer → streak → into its popup → a game there: it opens (the grace for the trip)
  await away(page);
  await hover(page, card.locator(TARGETS[1].sel).first());
  const row = page.getByTestId("streak-popup").locator('a[href*="hoopsjunkie.io/games/"]').first();
  await expect(row).toBeVisible();
  const [game] = await Promise.all([context.waitForEvent("page"), (async () => { await hover(page, row); await page.mouse.down(); await page.mouse.up(); })()]);
  await game.waitForLoadState();
  expect(game.url()).toContain("hoopsjunkie.io/games/");
  await game.close();
  await away(page);

  // a drag from a team name moves the widget and opens nothing
  const at = () => page.evaluate(() => { const s = (window as any).editor.getShape("shape:mix"); return { x: s.x as number, y: s.y as number }; });
  const before = await at();
  const pages = context.pages().length;
  const b = await box(name);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 60, b.y + b.height / 2 + 40, { steps: 8 });
  await page.mouse.up();
  const zoom = await page.evaluate(() => (window as any).editor.getZoomLevel() as number);
  const after = await at();
  expect(after.x - before.x).toBeCloseTo(60 / zoom, 0);
  expect(after.y - before.y).toBeCloseTo(40 / zoom, 0);
  await page.waitForTimeout(500);
  expect(context.pages().length).toBe(pages);

});
