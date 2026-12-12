import { expect, test, type Locator, type Page } from "./test";

import { box } from "./helpers";

/**
 * GT-22: in the NBA Slate widget, the season-series popup's past-season
 * games are links, as in /calendar (calendarkit CK-35): each square of an
 * earlier season opens NBA.com's games of that date in a new tab. The popup
 * is calendarkit's own (src/slate/hover.tsx draws it above the whiteboard);
 * a click in it is never the whiteboard's: the widget stays unselected and
 * in place. The schedule and the past seasons are what /calendar serves
 * locally; NBA.com itself is never reached: its address is answered here.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

type RawGame = { gameId: string; gameDateEst: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };

/** A regular-season night two weeks or more into the season, with 5+ games. */
async function midSeasonNight(page: Page) {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const nights = raw.leagueSchedule.gameDates.map((d) => d.games.filter((g) => g.gameId.startsWith("002"))).filter((gs) => gs.length);
  return nights.find((gs, k) => k >= 14 && gs.length >= 5)![0]!.gameDateEst.slice(0, 10);
}

const center = async (l: Locator) => {
  const b = await box(l);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const state = (page: Page) =>
  page.evaluate(() => {
    const editor = (window as any).editor;
    const s = editor.getShape("shape:series");
    return { x: s.x as number, y: s.y as number, selected: editor.getSelectedShapeIds() as string[] };
  });

test("GT-22: the season-series popup's past-season squares in the Slate widget are links to NBA.com's games of that date; a click opens one in a new tab and leaves the widget unselected and in place", async ({ page, context }) => {
  const date = await midSeasonNight(page);
  await context.route("https://www.nba.com/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>nba</title>" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate((date) => void (window as any).editor.createShape({ id: "shape:series", type: "calendarkit-slate", x: 200, y: 150, props: { date } }), date);
  const w = page.locator('[id="shape:series"] [data-testid="slate-widget"]');
  await expect(w).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => (window as any).editor.getShape("shape:series").props.scale as number)).toBeGreaterThan(0);
  await page.evaluate(() => void (window as any).editor.selectNone());
  await page.evaluate(() => document.fonts.ready);
  const before = await state(page);
  expect(before.selected).toEqual([]);

  // the season-series popup of the first card that has one, then one season back
  const chip = await center(w.getByTestId("series-chip").first());
  await page.mouse.move(chip.x - 40, chip.y - 40);
  await page.mouse.move(chip.x, chip.y, { steps: 6 });
  const pop = page.getByTestId("series-popup");
  await expect(pop).toBeVisible();
  const season = (await pop.getByTestId("series-season").textContent())!;
  const prev = await center(pop.getByTestId("series-prev-season"));
  await page.mouse.move(prev.x, prev.y, { steps: 6 });
  await page.mouse.click(prev.x, prev.y);
  await expect(pop.getByTestId("series-season")).not.toHaveText(season);
  const past = pop.locator(".ck-series-past");
  await expect(past.first()).toBeVisible({ timeout: 15_000 });

  // every square of that season is a link to NBA.com's games of its date
  const squares = await past.evaluateAll((els) => els.map((el) => ({ date: el.getAttribute("data-date"), a: el.querySelector("a")?.href ?? null, target: el.querySelector("a")?.target ?? null })));
  expect(squares.length).toBeGreaterThan(0);
  for (const s of squares) {
    expect(s.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(s.a).toBe(`https://www.nba.com/games?date=${s.date}`);
    expect(s.target).toBe("_blank");
  }

  // a click on one: its page in one new tab; the whiteboard never saw the press
  const link = past.first().getByTestId("series-past-link");
  const to = await center(link);
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await expect(pop).toBeVisible();
  const [tab] = await Promise.all([context.waitForEvent("page"), page.mouse.click(to.x, to.y)]);
  await tab.waitForLoadState();
  expect(tab.url()).toBe(squares[0]!.a);
  await tab.close();
  await page.waitForTimeout(300);
  expect(context.pages().length, "one new tab, not two").toBe(1);
  expect(page.url()).not.toContain("nba.com");
  expect(await state(page)).toEqual(before);
});
