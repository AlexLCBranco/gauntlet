import { expect, test, type APIRequestContext, type Page } from "./test";

/**
 * GT-31: the NBA Slate on the whiteboard ends where its cards end: the widget's box (and so its selection outline)
 * hugs the header line and the outer cards, with no empty band round them, for a one-game night and a full night;
 * a Slate already on a board loses the band too, its cards staying where they were on the page.
 */

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1920, height: 1080 } });

async function nights(request: APIRequestContext) {
  const raw = (await (await request.get("/calendar/data/schedule.json")).json()) as { leagueSchedule: { gameDates: { games: { gameId: string; gameDateEst: string }[] }[] } };
  const by: Record<string, number> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (/^00[2456]/.test(g.gameId)) by[g.gameDateEst.slice(0, 10)] = (by[g.gameDateEst.slice(0, 10)] ?? 0) + 1;
  const all = Object.entries(by).sort(([a], [b]) => a.localeCompare(b));
  return { one: all.find(([, n]) => n === 1)![0], full: [...all].sort((a, b) => b[1] - a[1])[0]![0] };
}

const widget = (page: Page) => page.locator('[id="shape:n"] [data-testid="slate-widget"]');

/** The gaps (the cards' own px; under 1 is the whole-pixel rounding of the measured size) between the shape's box on the page and the union of the header line and the cards. */
const gaps = (page: Page) =>
  page.evaluate(() => {
    const e = (window as any).editor;
    const b = e.getShapePageBounds("shape:n");
    const tl = e.pageToScreen({ x: b.minX, y: b.minY });
    const br = e.pageToScreen({ x: b.maxX, y: b.maxY });
    const root = document.querySelector('[id="shape:n"] [data-testid="slate-widget"]')!;
    const parts = [...root.querySelectorAll(".ck-slate-card, .ck-slate-header")].map((el) => el.getBoundingClientRect());
    const u = { l: Math.min(...parts.map((r) => r.left)), t: Math.min(...parts.map((r) => r.top)), r: Math.max(...parts.map((r) => r.right)), b: Math.max(...parts.map((r) => r.bottom)) };
    const k = 1 / e.getZoomLevel() / e.getShape("shape:n").props.scale;
    return { left: (u.l - tl.x) * k, top: (u.t - tl.y) * k, right: (br.x - u.r) * k, bottom: (br.y - u.b) * k, cardsAt: { x: u.l, y: u.t } };
  });

async function place(page: Page, date: string, props: object = {}) {
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate(({ date, props }) => void (window as any).editor.createShape({ id: "shape:n", type: "calendarkit-slate", x: 300, y: 120, props: { date, ...props }, meta: { corner: true } }), { date, props });
  await expect(widget(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => (window as any).editor.getShape("shape:n").props.scale > 0)).toBe(true);
  await page.waitForTimeout(300);
}

for (const which of ["one", "full"] as const)
  for (const notes of [false, true])
    test(`GT-31: a ${which === "one" ? "one-game" : "full"} night${notes ? ", notes on show" : ""}: no empty band between the widget's edge and its header and outer cards`, async ({ page, request }) => {
      const n = await nights(request);
      await place(page, n[which], { hideNotes: !notes });
      const g = await gaps(page);
      for (const side of ["left", "top", "right", "bottom"] as const) expect(Math.abs(g[side]), `${side} gap: ${JSON.stringify(g)}`).toBeLessThan(1);
    });

test("GT-31: a Slate already on a board (from before GT-31) loses the band once, its cards staying where they were on the page; then it stays put", async ({ page, request }) => {
  const n = await nights(request);
  // as a Slate saved before GT-31 opens: sized (scale 0.6) and not snug; its cards were drawn 12 px (x 0.6) in from its corner
  await place(page, n.full, { scale: 0.6, w: 600, h: 400, snug: false });
  await expect.poll(() => page.evaluate(() => (window as any).editor.getShape("shape:n").props.snug)).toBe(true);
  const s = await page.evaluate(() => { const s = (window as any).editor.getShape("shape:n"); return { x: s.x, y: s.y }; });
  expect(s.x).toBeCloseTo(300 + 12 * 0.6, 3);
  expect(s.y).toBeCloseTo(120 + 12 * 0.6, 3);
  const g = await gaps(page);
  for (const side of ["left", "top", "right", "bottom"] as const) expect(Math.abs(g[side]), side).toBeLessThan(1);
  // the cards are where they were drawn before: 12 px (x 0.6) in from the old corner
  const at = await page.evaluate(() => { const p = (window as any).editor.pageToScreen({ x: 300 + 12 * 0.6, y: 120 + 12 * 0.6 }); return { x: p.x, y: p.y }; });
  expect(g.cardsAt.x).toBeCloseTo(at.x, 0);
  expect(g.cardsAt.y).toBeCloseTo(at.y, 0);
  // a new sizing (notes shown) moves it no more
  await page.evaluate(() => void (window as any).editor.updateShape({ id: "shape:n", type: "calendarkit-slate", props: { hideNotes: false } }));
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => { const s = (window as any).editor.getShape("shape:n"); return { x: s.x, y: s.y }; })).toEqual(s);
});
