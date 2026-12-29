import { expect, test, type Page } from "./test";

/**
 * The Slate button asks which Slate (owner, 2026-12-06; src/slate/SlateKinds.tsx,
 * slateMemory.ts): S or a click opens a four-row list (1 NBA, 2 Football,
 * 3 NBA + Football), the kind placed last lit; a number, Enter or a click
 * places it. Every kind arrives in 3 columns, as wide as the page, its top
 * right under the toolbar (GT-109, src/slate/wide.ts).
 * Fresh browser profile per test; the page's clock is noon on footykit's
 * busiest recorded day, so a Football Slate has cards.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1600, height: 1000 } });

const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);

async function open(page: Page) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as { matches: { t: string; tbd?: boolean }[] };
  const by: Record<string, number> = {};
  for (const m of snap.matches) if (!m.tbd) by[slateDay(m.t)] = (by[slateDay(m.t)] ?? 0) + 1;
  const date = Object.keys(by).sort((a, b) => by[b]! - by[a]! || a.localeCompare(b))[0]!;
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  return date;
}

type S = { id: string; kind: string; date: string; scale: number; x: number; y: number };
const slates = (page: Page) =>
  page.evaluate(() =>
    ((window as any).editor.getCurrentPageShapes() as any[])
      .filter((s) => s.type === "calendarkit-slate" || s.type === "sport-slate")
      .sort((a, b) => (a.index < b.index ? -1 : 1))
      .map((s) => ({ id: s.id, kind: s.type === "calendarkit-slate" ? "nba" : s.props.sports, date: s.props.date, scale: s.props.scale, x: s.x, y: s.y })),
  ) as Promise<S[]>;
const kinds = async (page: Page) => (await slates(page)).map((s) => s.kind);
const list = (page: Page) => page.getByTestId("slate-kinds");
const lit = (page: Page) => list(page).locator("[data-lit]").getAttribute("data-kind");

test("The Slate button asks which Slate: a number, Enter or a click places it, the kind placed last is lit; Esc or a press elsewhere places nothing", async ({ page }) => {
  const date = await open(page);
  // by the button: the list under it, NBA lit the first time
  await page.getByTestId("tools.slate").click();
  await expect(list(page)).toBeVisible();
  await expect(list(page)).toHaveAttribute("data-corner", "middle");
  await expect(list(page).getByTestId("slate-kind")).toHaveText(["1NBA", "2Football", "3NBA + Football", "4My Slate (starred football)", "5NBA + My Slate", "6Tennis"]);
  expect(await lit(page)).toBe("nba");
  const button = (await page.getByTestId("tools.slate").boundingBox())!;
  const box = (await list(page).boundingBox())!;
  expect(box.y).toBeGreaterThan(button.y + button.height);
  expect(Math.abs(box.x + box.width / 2 - (button.x + button.width / 2))).toBeLessThan(2);
  expect(await kinds(page)).toEqual([]);

  // 2: a Football Slate for today, the list gone
  await page.keyboard.press("2");
  await expect(list(page)).toHaveCount(0);
  await expect.poll(() => kinds(page)).toEqual(["football"]);
  expect((await slates(page))[0]!.date).toBe(date);

  // again: Football is lit, Enter places another
  await page.getByTestId("tools.slate").click();
  expect(await lit(page)).toBe("football");
  await page.keyboard.press("Enter");
  await expect.poll(() => kinds(page)).toEqual(["football", "football"]);

  // by the key over the page: the list at the cursor (the Slate goes to the page's top left, GT-109)
  await page.evaluate(() => void (window as any).editor.selectNone());
  await page.mouse.move(300, 600, { steps: 3 });
  await page.keyboard.press("s");
  await expect(list(page)).toBeVisible();
  const at = (await list(page).boundingBox())!;
  expect([Math.round(at.x), Math.round(at.y)]).toEqual([300, 600]);
  // ↓ moves the light on (Football → NBA + Football); a click on a row places that row
  await page.keyboard.press("ArrowDown");
  expect(await lit(page)).toBe("nba+football");
  await list(page).locator('[data-kind="nba"]').click();
  await expect(list(page)).toHaveCount(0);
  await expect.poll(() => kinds(page)).toEqual(["football", "football", "nba"]);
  await expect.poll(async () => (await slates(page))[2]!.scale).toBeGreaterThan(0);
  const nba = (await slates(page))[2]!;
  expect(nba.x).toBeCloseTo(0, 1);
  expect(nba.y).toBeLessThan(70);

  // 3: both sports
  await page.evaluate(() => void (window as any).editor.selectNone());
  await page.keyboard.press("s");
  await page.keyboard.press("3");
  await expect.poll(() => kinds(page)).toEqual(["football", "football", "nba", "nba+football"]);

  // Esc, the button again, or a press elsewhere: closed, nothing placed; the tool keys 1-3 are not taken while it is closed
  await page.evaluate(() => void (window as any).editor.selectNone());
  await page.keyboard.press("s");
  await expect(list(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list(page)).toHaveCount(0);
  await page.getByTestId("tools.slate").click();
  await expect(list(page)).toBeVisible();
  await page.getByTestId("tools.slate").click();
  await expect(list(page)).toHaveCount(0);
  await page.getByTestId("tools.slate").click();
  await page.mouse.click(1300, 800);
  await expect(list(page)).toHaveCount(0);
  await page.keyboard.press("2");
  expect(await page.evaluate(() => (window as any).editor.getCurrentToolId())).toBe("geo");
  expect(await kinds(page)).toEqual(["football", "football", "nba", "nba+football"]);
});

test.describe("GT-109: a new Slate starts at 3 columns, as wide as the page, right under the toolbar", () => {
  test.use({ viewport: { width: 1900, height: 870 } });
  /** The Slates' boxes and columns, and the page's width. */
  const boxes = (page: Page) =>
    page.evaluate(() => {
      const e = (window as any).editor;
      return (e.getCurrentPageShapes() as any[]).filter((s) => s.type === "calendarkit-slate" || s.type === "sport-slate").map((s) => ({ id: s.id as string, x: s.x as number, y: s.y as number, w: s.props.w as number, h: s.props.h as number, cols: s.props.cols as number, scale: s.props.scale as number }));
    });
  const toolbar = async (page: Page) => (await page.locator(".gk-toolbar").boundingBox())!;

  test("every kind, by the button and by the key; what is there stays, one undo takes it back, the columns can still be changed", async ({ page }) => {
    test.setTimeout(180_000);
    await open(page);
    // My Slate has matches only once some are starred: all of the day's here
    await page.evaluate(async () => {
      const snap = await (await fetch("/football/data/snapshot.json")).json();
      localStorage.setItem("fk:picks:v1", JSON.stringify(snap.matches.map((m: any) => m.id)));
    });
    const bar = await toolbar(page);
    const under = bar.y + bar.height;
    // something is where the Slate goes: it stays
    await page.evaluate(() => void (window as any).editor.createShape({ id: "shape:mine", type: "geo", x: 100, y: 200, props: { w: 50, h: 50 } }));
    for (const [key, kind] of [["1", "nba"], ["2", "football"], ["3", "nba+football"], ["4", "my-football"], ["5", "nba+my-football"]] as const) {
      await page.evaluate(() => void (window as any).editor.selectNone());
      if (key === "2") {
        await page.mouse.move(900, 600, { steps: 2 });
        await page.keyboard.press("s");
      } else await page.getByTestId("tools.slate").click();
      await page.keyboard.press(key);
      await expect.poll(async () => (await boxes(page))[0]?.scale ?? 0, { message: kind, timeout: 30_000 }).toBeGreaterThan(0);
      await page.waitForTimeout(500);
      const [s] = await boxes(page);
      expect((await slates(page))[0]!.kind).toBe(kind);
      expect(s!.cols, kind).toBe(3);
      expect(Math.abs(s!.x), kind).toBeLessThan(1);
      // 3 columns are the page's width; a day of 1 or 2 games has its cards as big as in 3
      const drawn = await page.locator(`[id="${s!.id}"]`).evaluate((el) => new Set([...el.querySelectorAll(".ck-slate-card, .gs-sport-cell")].filter((c) => !c.parentElement!.closest(".gs-sport-cell")).map((c) => Math.round(c.getBoundingClientRect().left))).size);
      expect(drawn, kind).toBeGreaterThan(0);
      expect(Math.abs(s!.w - (1900 * drawn) / 3), `${kind}: ${s!.w} wide, ${drawn} columns drawn`).toBeLessThan(drawn === 3 ? 2 : 6);
      await page.screenshot({ path: `node_modules/.tmp/wide-${key}.png` });
      expect(s!.y - under, kind).toBeGreaterThanOrEqual(0);
      expect(s!.y - under, kind).toBeLessThan(12);
      // still at 100%, from the page's top left
      expect(await page.evaluate(() => { const c = (window as any).editor.getCamera(); return [c.x, c.y, c.z].map((v) => Math.round(v) + 0); }), kind).toEqual([0, 0, 1]);
      expect(await page.evaluate(() => { const g = (window as any).editor.getShape("shape:mine"); return [g.x, g.y]; }), kind).toEqual([100, 200]);
      if (key === "1") {
        await page.locator('[data-testid="slate-cols-2"]').first().click();
        await expect.poll(async () => (await boxes(page))[0]!.cols).toBe(2);
        expect((await boxes(page))[0]!.scale).toBeCloseTo(s!.scale, 5);
        await page.keyboard.press("Control+z");
        await expect.poll(async () => (await boxes(page))[0]!.cols).toBe(3);
      }
      await page.keyboard.press("Control+z");
      await expect.poll(async () => (await boxes(page)).length, { message: kind }).toBe(0);
    }
  });

  test("a day without games, turned to one with games, is as wide as the page; a day of 1 game has a card of the usual size; an old Slate keeps its columns and size after a reload", async ({ page }) => {
    test.setTimeout(120_000);
    await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
    const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as { leagueSchedule: { gameDates: { games: { gameId: string; gameDateEst: string }[] }[] } };
    const by: Record<string, number> = {};
    for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (/^00[2456]/.test(g.gameId)) by[g.gameDateEst.slice(0, 10)] = (by[g.gameDateEst.slice(0, 10)] ?? 0) + 1;
    const next = (d: string) => new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    const before = (d: string) => new Date(Date.parse(`${d}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
    const days = Object.keys(by).sort();
    const full = days.slice(1).find((d) => by[d]! >= 3 && !by[before(d)])!;
    expect(full, "a night of 3 or more games after a day without").toBeTruthy();
    await page.clock.install({ time: new Date(`${before(full)}T15:00:00Z`) });
    await page.goto("/");
    await page.waitForFunction(() => "editor" in window);
    // an old Slate, as it was placed before
    await page.evaluate((date) => void (window as any).editor.createShape({ id: "shape:old", type: "calendarkit-slate", x: 1000, y: 400, props: { date, scale: 0.4 }, meta: { corner: true } }), full);
    await expect(page.locator('[id="shape:old"] .ck-slate-card').first()).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(500);
    const old = (await boxes(page)).find((s) => s.id === "shape:old")!;
    expect(old.cols).toBe(2);

    await page.getByTestId("tools.slate").click();
    await page.keyboard.press("1");
    const mine = async () => (await boxes(page)).find((s) => s.id !== "shape:old")!;
    await expect.poll(async () => (await mine())?.scale ?? 0).toBeGreaterThan(0);
    const w = page.locator('[data-testid="slate-widget"]:not([id="shape:old"] *)');
    await expect(w).toHaveAttribute("data-state", "empty");
    await page.keyboard.press("ArrowRight");
    await expect(w).toHaveAttribute("data-date", next(before(full)));
    await expect.poll(async () => Math.abs((await mine()).w - 1900)).toBeLessThan(2);
    expect(Math.abs((await mine()).x)).toBeLessThan(1);

    // one game: a third of the page, not one card over all of it
    const single = days.find((d) => by[d] === 1);
    if (single) {
      await page.evaluate((date) => {
        const e = (window as any).editor;
        e.createShape({ id: "shape:one", type: "calendarkit-slate", x: 0, y: 60, props: { date, cols: 3 }, meta: { wide: true } });
      }, single);
      const one = async () => (await boxes(page)).find((s) => s.id === "shape:one")!;
      await expect.poll(async () => (await one()).scale).toBeGreaterThan(0);
      expect(Math.abs((await one()).w - 1900 / 3)).toBeLessThan(6);
    }

    await page.waitForTimeout(1_000);
    await page.reload();
    await page.waitForFunction(() => "editor" in window);
    await expect(page.locator('[id="shape:old"] .ck-slate-card').first()).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(500);
    expect((await boxes(page)).find((s) => s.id === "shape:old")).toEqual(old);
  });
});
