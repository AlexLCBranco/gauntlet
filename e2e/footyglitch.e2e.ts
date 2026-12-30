import { expect, test, type Page } from "./test";

import { box } from "./helpers";

/**
 * GT-30: the football cards' hover windows on the whiteboard follow the NBA Slate's rules (GT-9): one window at a
 * time, on top of everything, closed at once on a pan, a zoom or leaving, no window left behind; at any zoom and near
 * the window's edges. Each test samples what is open on every frame of the browser.
 */


const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

type Snapshot = { matches: { id: string; t: string; tbd?: boolean }[] };
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);
const KINDS = ["football", "nba+football"] as const;
const widget = (page: Page) => page.locator('[id="shape:s"] [data-testid="sport-slate-widget"]');
/** Every hover window of either kit: football's (footykit) and the NBA's (calendarkit's popup layer). */
const FOOTY = '[data-testid="streak-popup"].fk-pop, .fk-series-pop, [data-testid="comp-popup"]';
const NBA = ".gs-slate-pops .ck-streak-pop, .gs-slate-pops .ck-series-pop, .gs-slate-pops .ck-tooltip, .gs-slate-pops [role=tooltip]";
const EMPTY = { x: 1800, y: 1040 };

async function busiest(page: Page) {
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const by: Record<string, number> = {};
  for (const m of snap.matches) if (!m.tbd) by[slateDay(m.t)] = (by[slateDay(m.t)] ?? 0) + 1;
  return Object.keys(by).sort((a, b) => by[b]! - by[a]! || a.localeCompare(b))[0]!;
}
async function open(page: Page, sports: string) {
  const date = await busiest(page);
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate(({ date, sports }) => void (window as any).editor.createShape({ id: "shape:s", type: "sport-slate", x: 300, y: 120, props: { date, sports }, meta: { corner: true } }), { date, sports });
  await expect(widget(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => (window as any).editor.getShape("shape:s").props.scale > 0)).toBe(true);
  await page.evaluate(() => {
    const e = (window as any).editor;
    const s = e.getShape("shape:s");
    e.updateShape({ id: s.id, type: s.type, props: { scale: 0.6, w: (s.props.w / s.props.scale) * 0.6, h: (s.props.h / s.props.scale) * 0.6 } });
    e.selectNone();
  });
  await page.waitForTimeout(200);
}
/** Starts sampling, on every frame, how many football and NBA windows are open (visible). */
const sample = (page: Page) =>
  page.evaluate(({ FOOTY, NBA }) => {
    const w = window as any;
    w.__frames = [] as { t: number; f: number; n: number }[];
    w.__sampling = true;
    const vis = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden").length;
    const tick = () => {
      if (!w.__sampling) return;
      w.__frames.push({ t: performance.now(), f: vis(FOOTY), n: vis(NBA), what: [...document.querySelectorAll<HTMLElement>(FOOTY + ", " + NBA)].filter((e) => e.getClientRects().length).map((e) => (e.dataset.testid ?? e.className).slice(0, 30)).join("|") });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { FOOTY, NBA });
const frames = (page: Page) => page.evaluate(() => ((window as any).__sampling = false, (window as any).__frames as { t: number; f: number; n: number }[]));
const center = async (page: Page, sel: string, i = 0) => {
  const b = await box(widget(page).locator(sel).nth(i));
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const footyChip = (sel: string) => `.gs-sport-cell[data-sport="football"] ${sel}`;
const CHIPS = ['[data-testid="streak"][data-streak]', '[data-testid="series-chip"]', '[data-testid="comp-mark"]'];

for (const sports of KINDS) {
  test(`GT-30 (${sports}): a pan or a zoom closes a football window on the next frame, as an NBA one`, async ({ page }) => {
    await open(page, sports);
    for (const chip of CHIPS)
      for (const to of ["pan", "zoom"]) {
        await page.mouse.move(EMPTY.x, EMPTY.y);
        await expect(page.locator(FOOTY)).toHaveCount(0);
        const c = await center(page, footyChip(chip));
        await page.mouse.move(c.x, c.y, { steps: 3 });
        await expect(page.locator(FOOTY).first(), chip).toBeVisible();
        await sample(page);
        const t0 = await page.evaluate((to) => {
          const e = (window as any).editor;
          const c = e.getCamera();
          // far enough that no chip of the Slate is under the still pointer any more (force: the page's bounds would
          // hold the camera where it is, and nothing would move)
          e.setCamera(to === "pan" ? { x: c.x - 3000, y: c.y, z: c.z } : { x: c.x + 2000, y: c.y, z: c.z * 0.5 }, { force: true });
          return performance.now();
        }, to);
        await page.waitForTimeout(300);
        const f = (await frames(page)).filter((x) => x.t > t0);
        const late = f.filter((x) => x.f > 0 && x.t - t0 > 40);
        expect(late.length, `${chip} ${to}: frames with a window still open more than 40 ms after`).toBe(0);
        await page.evaluate(() => void (window as any).editor.setCamera({ x: 0, y: 0, z: 1 }, { force: true }));
      }
  });

  test(`GT-30 (${sports}): a football window is on top of an item laid over the Slate`, async ({ page }) => {
    await open(page, sports);
    for (const chip of CHIPS) {
      await page.mouse.move(EMPTY.x, EMPTY.y);
      const c = await center(page, footyChip(chip));
      // a big rectangle over the whole Slate, on top of it
      await page.evaluate(({ y }) => {
        const e = (window as any).editor;
        const b = e.getShapePageBounds("shape:s");
        if (!e.getShape("shape:cover")) e.createShape({ id: "shape:cover", type: "geo", x: b.minX - 10, y: e.screenToPage({ x: 0, y: y + 14 }).y, props: { w: b.width + 20, h: 900, fill: "solid" } });
        e.selectNone();
      }, c);
      // (an item from just under the chip down, where its window opens; the chip itself left free)
      await page.mouse.move(c.x, c.y, { steps: 3 });
      const pop = page.locator(FOOTY).first();
      await expect(pop, chip).toBeVisible();
      {
        const onTop = await pop.evaluate((p) => {
          const b = p.getBoundingClientRect();
          // what is drawn on top at the window's middle (a window that lets the pointer through is asked as if it did not)
          const was = (p as HTMLElement).style.pointerEvents;
          (p as HTMLElement).style.pointerEvents = "auto";
          const mid = document.elementFromPoint(b.left + b.width / 2, b.top + b.height - 4);
          (p as HTMLElement).style.pointerEvents = was;
          return p.contains(mid);
        });
        expect(onTop, `${chip}: on top of the item over the Slate`).toBe(true);
      }
      await page.evaluate(() => void (window as any).editor.deleteShape("shape:cover"));
    }
  });

  test(`GT-30 (${sports}): sweeping the pointer fast over every football chip: one window at a time, none left once the pointer is off`, async ({ page }) => {
    await open(page, sports);
    const pts = [];
    for (const chip of CHIPS) {
      const n = Math.min(6, await widget(page).locator(footyChip(chip)).count());
      for (let i = 0; i < n; i++) pts.push(await center(page, footyChip(chip), i));
    }
    await sample(page);
    for (const p of pts) await page.mouse.move(p.x, p.y, { steps: 2 });
    for (const p of pts.reverse()) await page.mouse.move(p.x, p.y);
    await page.mouse.move(EMPTY.x, EMPTY.y);
    await page.waitForTimeout(400);
    const f = await frames(page);
    expect(Math.max(...f.map((x) => x.f + x.n)), "windows open on one frame: " + [...new Set(f.filter((x) => x.f + x.n > 1).map((x: any) => x.what))].join(" ; ")).toBeLessThanOrEqual(1);
    expect(f.at(-1)!.f + f.at(-1)!.n, "left behind").toBe(0);
  });

  test(`GT-30 (${sports}): at zoom 0.5, 1 and 2, and near the window's edges, a football window opens at the Slate's size (GT-39) inside the window`, async ({ page }) => {
    await open(page, sports);
    for (const z of [0.5, 1, 2]) {
      for (const corner of ["mid", "edge"]) {
        await page.mouse.move(EMPTY.x, EMPTY.y);
        await page.evaluate(({ z, corner }) => {
          const e = (window as any).editor;
          // where the first football card is on the page (on a Combined Slate it is under the NBA games)
          // (GT-151: there it is a line as wide as the Slate: where its last chip is)
          const r = document.querySelector('[id="shape:s"] .gs-line [data-streak], [id="shape:s"] .gs-sport-cell[data-sport="football"]:not(.gs-sport-line)')!.getBoundingClientRect();
          const b = e.screenToPage({ x: r.left, y: r.top });
          // that card near the right-bottom of the window (just above the whiteboard's bottom bar), or in the middle
          const sx = corner === "edge" ? 1920 - 260 : 700, sy = corner === "edge" ? 1080 - 220 : 300;
          e.setCamera({ x: sx / z - b.x, y: sy / z - b.y, z }, { force: true });
        }, { z, corner });
        await page.waitForTimeout(100);
        let tried = 0;
        for (const chip of CHIPS) {
          await page.mouse.move(EMPTY.x - 600, EMPTY.y - 600);
          const el = widget(page).locator(footyChip(chip)).first();
          const b = await box(el);
          const x = b.x + b.width / 2, y = b.y + b.height / 2;
          if (x < 0 || y < 0 || x > 1920 || y > 1080) continue;
          // a chip under the whiteboard's own controls (its bottom bar) cannot be pointed at
          if (!(await el.evaluate((c, p) => c.contains(document.elementFromPoint(p.x, p.y)), { x, y }))) continue;
          tried++;
          await page.mouse.move(x, y, { steps: 3 });
          const pop = page.locator(FOOTY).first();
          await expect(pop, `${chip} z${z} ${corner}`).toBeVisible();
          const r = await pop.evaluate((p) => { const b = p.getBoundingClientRect(); return { s: (p as HTMLElement).offsetWidth ? b.width / (p as HTMLElement).offsetWidth : 1, w: b.width, in: b.left >= -1 && b.top >= -1 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1 }; });
          // GT-39: drawn as big as the Slate (0.6 times the zoom), never under half size
          expect(r.s, `${chip} z${z} ${corner}: the Slate's size`).toBeCloseTo(Math.max(0.5, 0.6 * z), 2);
          expect(r.in, `${chip} z${z} ${corner}: inside the window`).toBe(true);
        }
        expect(tried, `z${z} ${corner}: chips pointed at`).toBeGreaterThan(0);
      }
    }
  });
}

test("GT-30 (nba+football): from an NBA chip straight to a football one and back: never both windows on one frame", async ({ page }) => {
  await open(page, "nba+football");
  const nba = await center(page, '.gs-sport-cell[data-sport="nba"] [data-streak]');
  const foot = await center(page, footyChip('[data-testid="streak"][data-streak]'));
  for (let i = 0; i < 2; i++) {
    await page.mouse.move(nba.x, nba.y, { steps: 3 });
    await expect(page.locator(NBA).first()).toBeVisible();
    await sample(page);
    await page.mouse.move(foot.x, foot.y, { steps: 2 });
    await expect(page.locator(FOOTY).first()).toBeVisible();
    await page.mouse.move(nba.x, nba.y, { steps: 2 });
    await expect(page.locator(NBA).first()).toBeVisible();
    await page.waitForTimeout(250);
    const f = await frames(page);
    expect(f.filter((x) => x.f > 0 && x.n > 0).length, "frames with a football and an NBA window").toBe(0);
  }
});

test("GT-30 (nba+football): a click on a football season-series chip keeps its window on every frame (no blink)", async ({ page }) => {
  await open(page, "nba+football");
  const c = await center(page, footyChip('[data-testid="series-chip"]'));
  await page.mouse.move(c.x, c.y, { steps: 3 });
  await expect(page.getByTestId("series-popup")).toBeVisible();
  await sample(page);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(250);
  const f = await frames(page);
  await expect(page.getByTestId("series-popup")).toBeVisible();
  expect(f.filter((x) => x.f === 0).length, "frames with no football window").toBe(0);
});
