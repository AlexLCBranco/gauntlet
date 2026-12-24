import { realBets } from "./betsReal";
import { openBoard, planned, standIn } from "./betsStandIn";
import { whiteboardSaved } from "./helpers";
import { useTestFolder } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * GT-105: the Planned widget (src/bets/PlannedWidget.tsx, AddPlanned.tsx): a day's planned picks from bettracker, drawn
 * with bettracker's own code. bettracker is a stand-in (e2e/betsStandIn.ts), but for the last test: the real local one,
 * with throwaway picks made and deleted. Fresh browser profile.
 */

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1600, height: 1000 } });

const NOON = new Date("2026-12-23T15:00:00Z");
const DAY = "2026-12-23";
const BEFORE = "2026-12-22";
const AFTER = "2026-12-24";

type Shape = { id: string; x: number; y: number; props: { date: string; kept: Record<string, any>; w: number; h: number; scale: number } };
const shapes = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "bets-planned").map((s: any) => ({ id: s.id, x: s.x, y: s.y, props: s.props }))) as Promise<Shape[]>;
const w = (page: Page) => page.getByTestId("planned-widget");
const rows = (page: Page) => w(page).getByTestId("planned-row");
const reload = async (page: Page) => {
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
};
const tab = (page: Page, state: "hidden" | "visible") =>
  page.evaluate((state) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
    document.dispatchEvent(new Event("visibilitychange"));
  }, state);

test("the Planned button, next to Ladder, puts today's planned picks on the page; Place opens bettracker in a new tab; a corner drag scales it; the day changes; a day with none says so", async ({ page, context }) => {
  await page.clock.setFixedTime(NOON);
  const s = await standIn(page);
  s.planned = { [DAY]: planned(DAY, ["waiting", "placed", "skipped"]), [AFTER]: planned(AFTER, ["waiting"]) };
  await openBoard(page);
  expect(s.requests).toEqual([]);
  const order = await page.locator('[data-testid^="tools."]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
  expect(order.indexOf("tools.planned")).toBe(order.indexOf("tools.ladder") + 1);

  await page.getByTestId("tools.planned").click();
  await expect(w(page)).toHaveAttribute("data-state", "ready");
  await expect(w(page)).toHaveAttribute("data-date", DAY);
  await expect(w(page).getByTestId("planned-title")).toHaveText("Planned · 23/12/2026");
  await expect(rows(page)).toHaveText([/Pick 1.*Planned.*Place/, /Pick 2.*Placed/, /Pick 3.*Skipped/]);
  expect(s.askedPlanned).toEqual([DAY]);

  // its box is the size of what is drawn, and it is picked
  await expect.poll(async () => (await shapes(page))[0]!.props.scale).toBeGreaterThan(0);
  const [shape] = await shapes(page);
  const box = (await w(page).boundingBox())!;
  expect(Math.abs(box.width - shape!.props.w)).toBeLessThan(1);
  expect(Math.abs(box.height - shape!.props.h)).toBeLessThan(1);
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds())).toEqual([shape!.id]);

  // the day changes with the arrows over it, as a Slate's
  await page.getByTestId("slate-next").click();
  await expect(w(page)).toHaveAttribute("data-date", AFTER);
  await expect(rows(page)).toHaveCount(1);
  await page.keyboard.press("ArrowRight");
  await expect(w(page)).toHaveAttribute("data-state", "empty");
  await expect(w(page).getByTestId("planned-message")).toHaveText("No planned picks on 25/12");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  await expect(w(page)).toHaveAttribute("data-date", DAY);
  await expect(rows(page)).toHaveCount(3);

  // a corner drag scales it whole
  await page.waitForTimeout(300);
  const at = (await w(page).boundingBox())!;
  const before = (await shapes(page))[0]!.props;
  await page.mouse.move(at.x + at.width, at.y + at.height);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width * 0.8, at.y + at.height * 0.8, { steps: 6 });
  await page.mouse.up();
  const after = (await shapes(page))[0]!.props;
  expect(after.scale / before.scale).toBeGreaterThan(0.7);
  expect(after.scale / before.scale).toBeLessThan(0.9);

  // "Place", with nothing picked: bettracker's bet window in a new tab
  await page.evaluate(() => (window as any).editor.selectNone());
  const popup = context.waitForEvent("page");
  await rows(page).first().getByTestId("planned-place").click();
  const opened = await popup;
  expect(opened.url()).toMatch(/\/bets\?place=2026-12-23-1$/);
  await opened.close();

  // a drag that starts on "Place" moves the widget
  const from = (await shapes(page))[0]!;
  const place = (await rows(page).first().getByTestId("planned-place").boundingBox())!;
  await page.mouse.move(place.x + 5, place.y + 5);
  await page.mouse.down();
  await page.mouse.move(place.x + 65, place.y + 45, { steps: 6 });
  await page.mouse.up();
  const to = (await shapes(page))[0]!;
  expect(to.x - from.x).toBeGreaterThan(40);
  expect(to.y - from.y).toBeGreaterThan(20);
  expect(context.pages()).toHaveLength(1);
});

test("it takes the page's day when the page has one", async ({ page }) => {
  await page.clock.setFixedTime(NOON);
  const s = await standIn(page);
  s.planned = { "2026-11-24": planned("2026-11-24", ["not-placed"]) };
  await openBoard(page);
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.renamePage(e.getCurrentPageId(), "24/11/2026");
  });
  await page.keyboard.press("h");
  await expect(w(page)).toHaveAttribute("data-date", "2026-11-24");
  await expect(rows(page)).toHaveCount(1);
});

test("live while the day is on: asked again when the tab comes back, at most every 30 seconds; bettracker down or logged out says so; once the day is over the lines stay as they were and nothing is asked", async ({ page }) => {
  await page.clock.install({ time: NOON });
  const s = await standIn(page);
  s.planned = { [DAY]: planned(DAY, ["waiting", "waiting"]), [BEFORE]: planned(BEFORE, ["not-placed"]) };
  await openBoard(page);
  await page.getByTestId("tools.planned").click();
  await expect(rows(page)).toHaveCount(2);
  await page.clock.fastForward("10:00");
  expect(s.askedPlanned).toEqual([DAY]);

  // one placed in bettracker's tab, back here
  s.planned[DAY] = planned(DAY, ["placed", "waiting"]);
  await tab(page, "hidden");
  await tab(page, "visible");
  await expect(rows(page).first()).toContainText("Placed");
  expect(s.askedPlanned).toEqual([DAY, DAY]);
  // too soon: it waits its turn
  await w(page).getByTestId("planned-refresh").click();
  await expect(w(page)).toHaveAttribute("data-waiting", "true");
  expect(s.askedPlanned).toHaveLength(2);

  s.down = true;
  await page.clock.fastForward(31_000);
  await expect(w(page).getByTestId("planned-old")).toBeVisible();
  await expect(rows(page)).toHaveCount(2);
  s.down = false;
  s.planned[DAY] = 401;
  await page.clock.fastForward(31_000);
  await w(page).getByTestId("planned-refresh").click();
  await expect(w(page).getByTestId("planned-login")).toHaveAttribute("href", "/bets/login");
  s.planned[DAY] = planned(DAY, ["placed", "waiting"]);
  await page.clock.fastForward(31_000);
  await tab(page, "visible");
  await expect(w(page)).toHaveAttribute("data-state", "ready");

  // a past day this widget never had is asked for once, then kept
  await page.getByTestId("slate-prev").click();
  await expect(w(page)).toHaveAttribute("data-state", "over");
  await expect(rows(page)).toHaveText([/Pick 1.*Not placed/]);
  await page.getByTestId("slate-next").click();
  await expect(rows(page)).toHaveCount(2);
  await expect.poll(async () => Object.keys((await shapes(page))[0]!.props.kept).sort()).toEqual([BEFORE, DAY]);

  // the next day: bettracker says something else now, the lines stay as they were
  await whiteboardSaved(page);
  s.planned[DAY] = planned(DAY, ["placed", "not-placed", "placed"]);
  s.askedPlanned.length = 0;
  await page.clock.setSystemTime(new Date("2026-12-24T15:00:00Z"));
  await tab(page, "hidden");
  await tab(page, "visible");
  await expect(w(page)).toHaveAttribute("data-state", "over");
  await reload(page);
  await expect(w(page)).toHaveAttribute("data-state", "over", { timeout: 20_000 });
  await expect(rows(page)).toHaveText([/Pick 1.*Placed/, /Pick 2.*Planned/]);
  await expect(w(page).getByTestId("planned-over")).toBeVisible();
  await expect(w(page).getByTestId("planned-refresh")).toHaveCount(0);
  await page.waitForTimeout(500);
  expect(s.askedPlanned).toEqual([]);
});

test("a saved board shows the lines it kept and asks bettracker for none", async ({ page }) => {
  await page.clock.setFixedTime(NOON);
  const s = await standIn(page);
  s.planned = { [DAY]: planned(DAY, ["waiting", "skipped"]) };
  await openBoard(page);
  await useTestFolder(page);
  await page.getByTestId("tools.planned").click();
  await expect(rows(page)).toHaveCount(2);
  await expect.poll(async () => Object.keys((await shapes(page))[0]!.props.kept)).toEqual([DAY]);
  await page.waitForFunction(() => "gauntletLibrary" in window);
  const id = await page.evaluate(async () => {
    await (window as any).gauntletLibrary.saveNow();
    return (window as any).editor.getCurrentPageId() as string;
  });
  s.planned[DAY] = planned(DAY, ["placed", "placed", "placed"]);
  s.askedPlanned.length = 0;
  await page.goto(`/library/?open=${id.replace(/^page:/, "")}.json`);
  await expect(w(page)).toHaveAttribute("data-state", "over", { timeout: 30_000 });
  await expect(rows(page)).toHaveText([/Pick 1.*Planned/, /Pick 2.*Skipped/]);
  await expect(w(page).getByTestId("planned-refresh")).toHaveCount(0);
  expect(s.askedPlanned).toEqual([]);
});

test("with the real bettracker: throwaway picks show as lines of one height, with Place, and the empty text shows once they are gone", async ({ page }) => {
  test.skip(!process.env.BETS_PASSWORD, "needs the local bettracker's test password (npm run e2e)");
  await openBoard(page);
  await realBets(page);
  const day = "2099-01-23";
  const ids = [1, 2].map((n) => `gt105-${Date.now()}-${n}`);
  try {
    for (const [i, id] of ids.entries()) {
      const r = await page.request.put("/bets/api/planned-bets", { data: { id, selection: `GT105 pick ${i + 1}`, odds: i ? null : 1.8, date: day, note: "", createdAt: new Date(Date.now() + i * 1000).toISOString() } });
      expect(r.ok(), await r.text()).toBe(true);
    }
    await page.evaluate((date) => void (window as any).editor.createShape({ id: "shape:planned", type: "bets-planned", x: 200, y: 150, props: { date } }), day);
    await expect(rows(page)).toHaveText([/GT105 pick 1.*Place$/, /GT105 pick 2.*Place$/], { timeout: 20_000 });
    await expect(rows(page).first()).toContainText("1.80");
    await expect(rows(page).first().getByTestId("planned-place")).toHaveAttribute("href", `/bets?place=${ids[0]}`);
    const heights = await rows(page).evaluateAll((els) => els.map((e) => (e as HTMLElement).offsetHeight));
    expect(new Set(heights).size).toBe(1);
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-planned.png` });
  } finally {
    for (const id of ids) await page.request.delete("/bets/api/planned-bets", { data: { id } });
  }
  await reload(page);
  await expect(w(page).getByTestId("planned-message")).toHaveText("No planned picks on 23/01", { timeout: 20_000 });
});
