import { expect, test, type Locator, type Page } from "./test";

import { answer, cardsOf, openBoard, place, standIn } from "./betsStandIn";
import { box } from "./helpers";

/**
 * GT-68: a click on what does something of its own in a widget (a Slate's note, chip, link; the Bets widget's links)
 * never draws the style panel, not even for one frame (src/widgets/holdPick.ts); picking the widget (its header, a plain
 * part of a card) shows it and it stays, and a drag from a card still moves the widget.
 * 2026-12-18 (owner: "clicking stuff inside the gauntlet doesnt do anything"): a plain part of a card picks the Slate,
 * and a click on a chip whose pointer slips 3 px still pins its pop-up.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

/** The schedule's latest finished night with at least 4 games. */
async function night(page: Page) {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as { leagueSchedule: { gameDates: { games: { gameId: string; gameDateEst: string; gameStatus: number }[] }[] } };
  const games = raw.leagueSchedule.gameDates.flatMap((d) => d.games).filter((g) => g.gameId.startsWith("002"));
  const by: Record<string, number[]> = {};
  for (const g of games) (by[g.gameDateEst.slice(0, 10)] ??= []).push(g.gameStatus);
  return Object.keys(by).sort().reverse().find((d) => by[d]!.length >= 4 && by[d]!.every((s) => s === 3))!;
}

async function open(page: Page, date: string, sports?: string) {
  await page.context().route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }));
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate(
    ({ date, sports }) =>
      void (window as any).editor.createShape(
        sports ? { id: "shape:s", type: "sport-slate", x: 40, y: 40, props: { date, sports }, meta: { corner: true } } : { id: "shape:s", type: "calendarkit-slate", x: 40, y: 40, props: { date } },
      ),
    { date, sports },
  );
  const w = page.locator(`[id="shape:s"] [data-testid="${sports ? "sport-slate-widget" : "slate-widget"}"]`);
  await expect(w).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await page.evaluate(() => void (window as any).editor.selectNone());
  await page.waitForTimeout(400);
  return w;
}

/** Starts watching every frame (and every DOM change) for the style panel; `seen()` says whether it was ever there. */
async function watch(page: Page) {
  await page.evaluate(() => {
    const w = window as any;
    w.__panel = [] as string[];
    w.__obs?.disconnect();
    const look = (why: string) => {
      if (document.querySelector('[data-testid="style-panel"], [data-testid="style-panel-tab"]')) w.__panel.push(why);
    };
    w.__obs = new MutationObserver(() => look("dom"));
    w.__obs.observe(document.body, { childList: true, subtree: true });
    const frame = () => {
      look("frame");
      w.__raf = requestAnimationFrame(frame);
    };
    cancelAnimationFrame(w.__raf);
    frame();
  });
}
const seen = (page: Page) => page.evaluate(() => ((window as any).__panel as string[]).length);
const sel = (page: Page) => page.evaluate(() => (window as any).editor.getSelectedShapeIds() as string[]);

/** A plain click (press + release on the spot) on `l`; returns whether the style panel was ever in the page meanwhile. */
async function click(page: Page, l: Locator) {
  await page.keyboard.press("Escape");
  await page.evaluate(() => void (window as any).editor.selectNone());
  await page.mouse.move(1900, 1060);
  await page.waitForTimeout(200);
  await watch(page);
  const b = await box(l);
  await page.mouse.move(b.x + Math.min(6, b.width / 2), b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(120);
  await page.mouse.up();
  await page.waitForTimeout(400);
  const n = await seen(page);
  // close whatever the click opened
  for (const p of page.context().pages()) if (p !== page) await p.close();
  return n;
}

const SHOWN = '[data-testid="style-panel"]';

for (const kind of ["nba", "nba+football"] as const)
  test(`GT-68: ${kind} Slate: a click on a note, a chip or a link never shows the style panel; picking the Slate by its header or a plain part of a card does`, async ({ page }) => {
    const date = await night(page);
    const w = await open(page, date, kind === "nba" ? undefined : kind);
    const card = w.locator(".ck-slate-card").first();
    const plain = card.locator('[data-testid="slate-status"]').first();
    const what: Record<string, Locator> = {
      note: card.locator('[data-testid="note"]').first(),
      chip: card.locator("[data-tip]").first(),
      link: card.locator("a[href]").first(),
      "⋯": card.locator("[data-game-links]").first(),
    };
    for (const [k, l] of Object.entries(what)) {
      if (k === "note" && kind !== "nba" && !(await l.count())) continue; // a Combined Slate hides its notes at first
      await expect(l, k).toBeVisible();
      expect(await click(page, l), `${k}: frames with the style panel`).toBe(0);
      expect(await sel(page), `${k}: nothing picked`).toEqual([]);
    }
    // a plain part of a card: the Slate is picked, the panel and the date bar come and stay
    await click(page, plain);
    expect(await sel(page), "a plain part of a card picks the Slate").toEqual(["shape:s"]);
    await expect(page.locator(SHOWN)).toBeVisible();
    await expect(page.locator(".gs-slate-bar").first()).toBeVisible();
    // a chip clicked by a hand that slips 3 px: its pop-up stays open, the Slate is not picked
    await page.keyboard.press("Escape");
    await page.evaluate(() => void (window as any).editor.selectNone());
    const c = await box(card.locator("[data-streak]").first());
    await page.mouse.move(c.x + 2, c.y + c.height / 2, { steps: 3 });
    await page.waitForTimeout(200);
    await page.mouse.down();
    await page.mouse.move(c.x + 5, c.y + c.height / 2, { steps: 3 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    expect(await page.locator("[data-pinned]").count(), "the chip's pop-up is kept open").toBe(1);
    expect(await sel(page), "a slipped click on a chip does not pick the Slate").toEqual([]);
    await page.keyboard.press("Escape");
    // a press on a chip held still past tldraw's long press (500 ms), then dragged: the Slate moves
    // (not a double-click with the click before)
    await page.waitForTimeout(700);
    const x1 = await page.evaluate(() => (window as any).editor.getShape("shape:s").x);
    await page.mouse.move(c.x + 2, c.y + c.height / 2, { steps: 3 });
    await page.mouse.down();
    await page.waitForTimeout(800);
    expect(await sel(page), "a press held still picks nothing yet").toEqual([]);
    await page.mouse.move(c.x + 62, c.y + c.height / 2, { steps: 8 });
    await page.mouse.up();
    expect(await page.evaluate(() => (window as any).editor.getShape("shape:s").x), "a drag after a long hold moves the Slate").toBeGreaterThan(x1 + 40);
    // the Slate's header (not a link): the Slate is picked and the panel shows
    const head = page.locator('[id="shape:s"] [data-testid="slate-header"] > :first-child, [id="shape:s"] [data-testid="sport-slate-header-label"]').first();
    await click(page, head);
    expect(await sel(page)).toEqual(["shape:s"]);
    await expect(page.locator(SHOWN)).toBeVisible();
    // a drag that starts on a card still moves the Slate
    await page.keyboard.press("Escape");
    await page.evaluate(() => void (window as any).editor.selectNone());
    const x0 = await page.evaluate(() => (window as any).editor.getShape("shape:s").x);
    const b = await box(plain);
    await page.mouse.move(b.x + 3, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + 63, b.y + b.height / 2, { steps: 8 });
    await page.mouse.up();
    expect(await page.evaluate(() => (window as any).editor.getShape("shape:s").x)).toBeGreaterThan(x0 + 40);
  });

test("GT-68: Bets widget: a click on its title link or its ⟳ never shows the style panel (its cards take no clicks: a press there picks it)", async ({ page }) => {
  const DAY = "2026-12-11";
  await standIn(page, { [DAY]: answer(DAY, 2) });
  await openBoard(page);
  await place(page, DAY);
  await expect(cardsOf(page)).toHaveCount(2);
  await page.evaluate(() => void (window as any).editor.selectNone());
  const w = page.locator('[id="shape:bets"]');
  for (const k of ["bets-title", "bets-refresh"]) {
    expect(await click(page, w.getByTestId(k)), `${k}: frames with the style panel`).toBe(0);
    expect(await sel(page), `${k}: nothing picked`).toEqual([]);
  }
});
