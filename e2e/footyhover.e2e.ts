import { expect, test, type Locator, type Page } from "./test";

import { box } from "./helpers";

/**
 * GT-24: the football cards of a Football Slate and of a Combined Slate (NBA + Football) hover and click as on
 * footykit's own Slate: the streak, the season series and the competition's hover windows open without selecting the
 * widget, at the Slate's size (GT-39), inside the window, on top of the whiteboard; a team name and ↗ open their page
 * in a new tab; a press that moves still moves the widget; the windows close on leaving, on a pan and on a zoom.
 * Before GT-24 the cards took nothing from the pointer.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

type Snapshot = { matches: { id: string; t: string; tbd?: boolean }[] };
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);

const KINDS = ["football", "nba+football"] as const;
const widget = (page: Page) => page.locator('[id="shape:s"] [data-testid="sport-slate-widget"]');
const POPUPS = '[data-testid="streak-popup"], [data-testid="series-popup"], [data-testid="comp-popup"]';
const TARGETS = [
  { name: "streak window", sel: '[data-testid="streak"][data-streak]', popup: "streak-popup" },
  { name: "season-series window", sel: '[data-testid="series-chip"]', popup: "series-popup" },
  { name: "competition window", sel: '[data-testid="comp-mark"]', popup: "comp-popup" },
] as const;
const selected = (page: Page) => page.evaluate(() => (window as any).editor.getSelectedShapeIds() as string[]);

/** The busiest football day of the served snapshot. */
async function busiest(page: Page) {
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const by: Record<string, number> = {};
  for (const m of snap.matches) if (!m.tbd) by[slateDay(m.t)] = (by[slateDay(m.t)] ?? 0) + 1;
  return Object.keys(by).sort((a, b) => by[b]! - by[a]! || a.localeCompare(b))[0]!;
}

/** A Slate of `sports` on `date` (right of where the style panel opens once a click has selected it), drawn at `scale` times its cards' own size, nothing selected. */
async function open(page: Page, date: string, sports: string, scale = 0.6) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate(({ date, sports }) => void (window as any).editor.createShape({ id: "shape:s", type: "sport-slate", x: 300, y: 120, props: { date, sports }, meta: { corner: true } }), { date, sports });
  await expect(widget(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => (window as any).editor.getShape("shape:s").props.scale > 0)).toBe(true);
  // a known size, not the cards' own: a window drawn inside the widget would be scaled with it
  await page.evaluate((scale) => {
    const e = (window as any).editor;
    const s = e.getShape("shape:s");
    e.updateShape({ id: s.id, type: s.type, props: { scale, w: (s.props.w / s.props.scale) * scale, h: (s.props.h / s.props.scale) * scale } });
    e.selectNone();
  }, scale);
  if (sports === "football") await expect.poll(async () => (await box(widget(page).locator(".fk-card").first())).width).toBeCloseTo(561 * scale, 0);
  // GT-165: on a Combined Slate the football cards stand three across its two NBA columns (a Slate with one match or two and no NBA game: wider)
  else await expect.poll(async () => Math.abs((await box(widget(page).locator('.gs-sport-cell[data-sport="football"]').first())).width - (1016 / 3 + 1) * scale)).toBeLessThan(2);
}

const EMPTY = { x: 1800, y: 1040 };
/** A new tab opens at once or not at all. */
const NEW_TAB = { timeout: 15_000 };
async function hover(page: Page, target: Locator) {
  const b = await box(target);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
}
async function away(page: Page) {
  await page.mouse.move(EMPTY.x, EMPTY.y, { steps: 2 });
  await expect(page.locator(POPUPS)).toHaveCount(0);
}
/** The first football card's `sel`, on a card in the upper rows (room for a window under it). */
const target = (page: Page, sel: string) => widget(page).locator(`.fk-card ${sel}`).first();

for (const sports of KINDS) {
  test(`GT-24 (${sports}): a football card's streak, season-series and competition windows open on hover, at the Slate's size (GT-39), by what they point at, on top, nothing selected`, async ({ page }) => {
    const date = await busiest(page);
    await open(page, date, sports);
    for (const t of TARGETS) {
      const el = target(page, t.sel);
      await expect(el, t.name).toHaveCount(1);
      await away(page);
      await hover(page, el);
      const pop = page.getByTestId(t.popup);
      await expect(pop, t.name).toBeVisible();
      expect((await pop.innerText()).trim().length, t.name).toBeGreaterThan(0);
      const at = await box(el);
      const r = await pop.evaluate((p) => {
        const b = p.getBoundingClientRect();
        const mid = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        return {
          left: b.left, top: b.top, right: b.right, bottom: b.bottom,
          // GT-39: drawn at the widget's scale (0.6 here, the whiteboard at 100 %)
          scale: b.width / (p as HTMLElement).offsetWidth,
          // on top of the whiteboard (the competition window lets the pointer through: it is asked by its styles)
          top0: p.contains(mid) || getComputedStyle(p).pointerEvents === "none",
          in: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight,
        };
      });
      expect(r.scale, `${t.name}: the Slate's size`).toBeCloseTo(0.6, 2);
      expect(r.in, `${t.name}: inside the window`).toBe(true);
      expect(r.top0, `${t.name}: on top`).toBe(true);
      // right under what it points at (there is room under the first rows), and over it sideways
      expect(r.top - (at.y + at.height), `${t.name}: under its chip`).toBeGreaterThanOrEqual(-1);
      expect(r.top - (at.y + at.height), `${t.name}: under its chip`).toBeLessThanOrEqual(8);
      expect(r.left, `${t.name}: by its chip`).toBeLessThanOrEqual(at.x + at.width);
      expect(r.right, `${t.name}: by its chip`).toBeGreaterThanOrEqual(at.x);
    }
    expect(await selected(page)).toEqual([]);

    // the small hints are the browser's own: the card's parts say them
    await expect(target(page, ".fk-ext")).toHaveAttribute("title", "Search the match on Google");
  });

  test(`GT-24 (${sports}): a football card's windows close on leaving, on a pan and on a zoom; the season series' ◀ answers, a press in it starts nothing on the whiteboard, and a click on its chip keeps it open`, async ({ page }) => {
    const date = await busiest(page);
    await open(page, date, sports);
    for (const t of TARGETS) {
      await hover(page, target(page, t.sel));
      await expect(page.getByTestId(t.popup), t.name).toBeVisible();
      const t0 = Date.now();
      await page.mouse.move(EMPTY.x, EMPTY.y);
      await expect(page.getByTestId(t.popup), t.name).toHaveCount(0, { timeout: 1000 });
      expect(Date.now() - t0, `${t.name}: ms to close`).toBeLessThan(1000);
    }
    // a pan and a zoom, the pointer kept still
    for (const to of ["{ x: c.x - 40, y: c.y - 30, z: c.z }", "{ x: c.x, y: c.y, z: c.z * 1.3 }"]) {
      for (const t of TARGETS) {
        await away(page);
        await hover(page, target(page, t.sel));
        await expect(page.getByTestId(t.popup), t.name).toBeVisible();
        const text = await page.getByTestId(t.popup).innerText();
        await page.evaluate((to) => {
          const e = (window as any).editor;
          const c = e.getCamera();
          e.setCamera(new Function("c", `return ${to}`)(c));
        }, to);
        // closed, or open again for what is now under the pointer: never left behind where the chip was
        await expect
          .poll(async () => {
            const pop = page.getByTestId(t.popup);
            if (!(await pop.count())) return "closed";
            return (await pop.innerText()) === text && !(await target(page, t.sel).evaluate((el) => el.matches(":hover"))) ? "left behind" : "follows";
          }, { timeout: 1500 })
          .not.toBe("left behind");
      }
    }
    await page.evaluate(() => void (window as any).editor.setCamera({ x: 0, y: 0, z: 1 }));
    await away(page);

    // into the season-series window: it stays, ◀ shows the season before, and the widget is not selected or moved
    const at = () => page.evaluate(() => { const s = (window as any).editor.getShape("shape:s"); return { x: s.x as number, y: s.y as number }; });
    const before = await at();
    await hover(page, target(page, TARGETS[1].sel));
    const pop = page.getByTestId("series-popup");
    await expect(pop).toBeVisible();
    const season = await pop.getByTestId("series-season").innerText();
    // straight from the chip into the window in one move, then to ◀ (GT-30: a path through the few pixels between
    // chip and window runs on footykit's 100 ms grace, which a slow frame of the test browser could outlast)
    {
      const c = await box(target(page, TARGETS[1].sel));
      const w = await box(pop);
      await page.mouse.move(c.x + c.width / 2, w.y + 6);
      await expect(pop).toBeVisible();
    }
    await hover(page, pop.getByTestId("series-prev-season"));
    await expect(pop).toBeVisible();
    await page.mouse.down();
    await page.mouse.up();
    await expect(pop.getByTestId("series-season")).not.toHaveText(season);
    await expect(pop).toBeVisible();
    expect(await selected(page)).toEqual([]);
    expect(await at()).toEqual(before);

    // a click on the chip keeps the window open after the pointer has left; a press elsewhere closes it
    await away(page);
    await target(page, TARGETS[1].sel).click();
    await expect(pop).toBeVisible();
    await page.mouse.move(EMPTY.x, EMPTY.y, { steps: 3 });
    await page.waitForTimeout(400);
    await expect(pop).toBeVisible();
    await page.mouse.down();
    await page.mouse.up();
    await expect(pop).toHaveCount(0);
  });

  test(`GT-24 (${sports}): a football card's team name opens its Team Calendar, ↗ the match's search, a streak game its search, each in a new tab; a drag from a team name moves the widget`, async ({ page, context }) => {
    await context.route("https://www.google.com/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>g</title>" }));
    const date = await busiest(page);
    await open(page, date, sports);

    const name = target(page, "a.fk-team-link");
    const [team] = await Promise.all([context.waitForEvent("page", NEW_TAB), name.click()]);
    await team.waitForLoadState();
    const u = new URL(team.url());
    expect(u.pathname).toBe("/football/");
    expect(u.searchParams.get("view")).toBe("cal");
    expect(u.searchParams.get("team")).toBeTruthy();
    expect(u.searchParams.get("day")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await team.close();

    const [g] = await Promise.all([context.waitForEvent("page", NEW_TAB), target(page, ".fk-ext").click()]);
    await g.waitForLoadState();
    expect(g.url()).toContain("google.com/search");
    await g.close();
    // one press, one tab
    await page.waitForTimeout(300);
    expect(context.pages().length).toBe(1);

    // pointer → streak → into its window → a game there
    await hover(page, target(page, TARGETS[0].sel));
    // (the row itself has no box of its own: its cells are laid out in the window's grid)
    const row = page.getByTestId("streak-popup").getByTestId("streak-row").first().locator(".fk-streak-opp");
    await expect(row).toBeVisible();
    const [game] = await Promise.all([context.waitForEvent("page", NEW_TAB), (async () => { await hover(page, row); await page.mouse.down(); await page.mouse.up(); })()]);
    await game.waitForLoadState();
    expect(game.url()).toContain("google.com/search");
    await game.close();
    await away(page);

    // a drag from a team name moves the widget and opens nothing
    const at = () => page.evaluate(() => { const s = (window as any).editor.getShape("shape:s"); return { x: s.x as number, y: s.y as number }; });
    const before = await at();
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
    expect(context.pages().length).toBe(1);
  });
}
