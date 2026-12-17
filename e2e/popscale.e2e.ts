import { expect, test, type APIRequestContext, type Locator, type Page } from "./test";

import { box } from "./helpers";

/**
 * GT-39 (owner, 2026-12-10: "popups have to be dynamic with widget sizes"): a Slate's hover popups are drawn as big
 * as the Slate is drawn (its scale times the whiteboard's zoom; src/slate/popScale.ts sets `--slate-pop-scale`, read
 * by calendarkit CK-66 and footykit FK-116). Owner, 2026-12-12: down to half size, then they stop shrinking. A popup
 * still sits by what was hovered and stays inside the window. `window.editor` sets the scales and places (set up).
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

type Snapshot = { matches: { id: string; t: string; tbd?: boolean }[] };
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);

/** A night two weeks or more into the season with 5+ games (teams have streaks). */
async function nbaNight(request: APIRequestContext) {
  const raw = (await (await request.get("/calendar/data/schedule.json")).json()) as {
    leagueSchedule: { gameDates: { games: { gameId: string; gameDateEst: string }[] }[] };
  };
  const by: Record<string, number> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002")) by[g.gameDateEst.slice(0, 10)] = (by[g.gameDateEst.slice(0, 10)] ?? 0) + 1;
  return Object.keys(by).sort().filter((d) => by[d]! >= 5)[14]!;
}

/** The busiest football day of the served snapshot. */
async function footyDay(request: APIRequestContext) {
  const snap = (await (await request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const by: Record<string, number> = {};
  for (const m of snap.matches) if (!m.tbd) by[slateDay(m.t)] = (by[slateDay(m.t)] ?? 0) + 1;
  return Object.keys(by).sort((a, b) => by[b]! - by[a]! || a.localeCompare(b))[0]!;
}

const KINDS = {
  nba: { type: "calendarkit-slate", root: "slate-widget", card: ".ck-slate-card", streak: '[data-side="away"] [data-testid="slate-streak"][data-streak]' },
  football: { type: "sport-slate", root: "sport-slate-widget", card: ".fk-card", streak: '[data-testid="streak"][data-streak]' },
} as const;
type Kind = keyof typeof KINDS;

const widget = (page: Page, kind: Kind) => page.locator(`[id="shape:s"] [data-testid="${KINDS[kind].root}"]`);

async function open(page: Page, kind: Kind, date: string) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate(
    ({ date, type }) => {
      const e = (window as any).editor;
      const props = type === "sport-slate" ? { date, sports: "football", hideNotes: true } : { date, hideNotes: true };
      e.createShape({ id: "shape:s", type, x: 300, y: 120, props, meta: { corner: true } });
    },
    { date, type: KINDS[kind].type },
  );
  await expect(widget(page, kind)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => (window as any).editor.getShape("shape:s").props.scale > 0)).toBe(true);
  await page.evaluate(() => document.fonts.ready);
}

/** The Slate drawn at `scale` on a whiteboard zoomed to `zoom`, its top-left `at` (screen) or near the view's top-left. */
async function draw(page: Page, scale: number, zoom = 1, at?: { x: number; y: number }) {
  await page.evaluate(
    ({ scale, zoom, at }) => {
      const e = (window as any).editor;
      e.setCamera({ x: 0, y: 0, z: zoom }, { force: true });
      const s = e.getShape("shape:s");
      const p = at ? e.screenToPage(at) : (() => { const v = e.getViewportPageBounds(); return { x: v.x + 80 / zoom, y: v.y + 100 / zoom }; })();
      e.updateShape({ id: s.id, type: s.type, x: p.x, y: p.y, props: { scale, w: (s.props.w / s.props.scale) * scale, h: (s.props.h / s.props.scale) * scale } });
      e.selectNone();
    },
    { scale, zoom, at },
  );
}

async function away(page: Page) {
  await page.mouse.move(1900, 1070, { steps: 2 });
  await expect(page.getByTestId("streak-popup")).toHaveCount(0);
}
async function hover(page: Page, l: Locator) {
  const b = await box(l);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
}

/** Hovers the streak of the widget's first card that has one; the popup's drawn size, its drawn scale, the card's width, where it is. */
async function streakPopup(page: Page, kind: Kind, card?: Locator) {
  await away(page);
  const c = card ?? widget(page, kind).locator(`${KINDS[kind].card}:has(${KINDS[kind].streak})`).first();
  const el = c.locator(KINDS[kind].streak).first();
  // along the card's row from its left edge: a straight line from the window's corner can cross a "3in4" chip of
  // another card, whose tip then covers this streak and stays while the pointer is on it (GT-67)
  const cb = await box(c);
  const eb = await box(el);
  await page.mouse.move(cb.x + 4, eb.y + eb.height / 2, { steps: 2 });
  await hover(page, el);
  const pop = page.getByTestId("streak-popup");
  await expect(pop).toBeVisible();
  // the popup settles where it goes (placed after its first draw)
  await page.waitForTimeout(100);
  const at = await box(el);
  const r = await pop.evaluate((p) => {
    const b = p.getBoundingClientRect();
    return { w: b.width, left: b.left, top: b.top, right: b.right, bottom: b.bottom, s: b.width / (p as HTMLElement).offsetWidth, font: parseFloat(getComputedStyle(p).fontSize), inWindow: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight };
  });
  return { ...r, cardW: (await box(c)).width, at };
}

for (const kind of ["nba", "football"] as const) {
  test(`GT-39 (${kind}): a streak popup is drawn as big as its Slate (50 %, 100 %, 150 %, and 100 % at zoom 0.5); at 20 % it stops at half size`, async ({ page, request }) => {
    test.setTimeout(120_000);
    await open(page, kind, kind === "nba" ? await nbaNight(request) : await footyDay(request));
    const ratios: Record<string, number> = {};
    for (const [scale, zoom] of [[0.5, 1], [1, 1], [1.5, 1], [1, 0.5]] as const) {
      await draw(page, scale, zoom);
      await expect.poll(() => widget(page, kind).evaluate((el) => getComputedStyle(el).getPropertyValue("--slate-pop-scale").trim())).toBe(String(scale * zoom));
      const r = await streakPopup(page, kind);
      expect(r.s, `${scale} at zoom ${zoom}: drawn at the Slate's size`).toBeCloseTo(scale * zoom, 2);
      expect(r.inWindow, `${scale} at zoom ${zoom}: inside the window`).toBe(true);
      ratios[`${scale}@${zoom}`] = r.w / r.cardW;
    }
    const base = ratios["1@1"]!;
    for (const [k, v] of Object.entries(ratios)) expect(Math.abs(v / base - 1), `popup / card at ${k} as at 100 %`).toBeLessThan(0.05);

    // 20 %: drawn at half size (the smallest), its text half its full size
    await draw(page, 0.2);
    const small = await streakPopup(page, kind);
    expect(small.s, "20 %: half size").toBeCloseTo(0.5, 2);
    expect(small.font * small.s, "20 %: the text half its full size").toBeCloseTo(small.font / 2, 1);
  });
}

test("GT-39: a popup of a Slate drawn big at the window's right and bottom edges is whole inside the window, by its streak", async ({ page, request }) => {
  test.setTimeout(120_000);
  await open(page, "nba", await nbaNight(request));
  await draw(page, 1.4);
  const card = widget(page, "nba").locator(`${KINDS.nba.card}:has(${KINDS.nba.streak})`).last();
  // the Slate moved so that card's right edge is 10 px from the window's right, then its bottom 10 px from the bottom
  for (const edge of ["right", "bottom"] as const) {
    const cb = await box(card);
    const wb = await box(widget(page, "nba"));
    const at = edge === "right" ? { x: wb.x + 1910 - (cb.x + cb.width), y: wb.y } : { x: wb.x, y: wb.y + 1070 - (cb.y + cb.height) };
    await draw(page, 1.4, 1, at);
    const r = await streakPopup(page, "nba", card);
    expect(r.s, `${edge}: drawn at 1.4`).toBeCloseTo(1.4, 2);
    expect(r.inWindow, `${edge}: whole inside the window`).toBe(true);
    // still by its streak: overlapping it sideways, right under or over it
    expect(r.left, `${edge}: by its streak`).toBeLessThanOrEqual(r.at.x + r.at.width);
    expect(r.right, `${edge}: by its streak`).toBeGreaterThanOrEqual(r.at.x);
    const gap = Math.min(Math.abs(r.top - (r.at.y + r.at.height)), Math.abs(r.at.y - r.bottom));
    expect(gap, `${edge}: right under or over its streak`).toBeLessThanOrEqual(10);
  }
});
