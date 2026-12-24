import { expect, test, type APIRequestContext, type Locator, type Page } from "./test";

import { box } from "./helpers";

/**
 * GT-59: calendarkit's busy-stretch pop-up (a "3in4" / "4in6" chip) colours each finished game's square green for a
 * win and red for a loss (CK-78). On a Slate whose scores are hidden (GT-24) those colours would give results away:
 * every square is drawn as a game not played yet, a game opened with "Show score" gets its colour back, and "Show
 * scores" brings them all back. Before GT-59 the hidden Slate's pop-up still showed green and red squares.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** A night past the season's first two weeks whose week before is all final, with a team playing its 3rd game in
    4 days: the night, that game, that team's side of it. */
async function stretchNight(request: APIRequestContext) {
  const raw = (await (await request.get("/calendar/data/schedule.json")).json()) as {
    leagueSchedule: { gameDates: { games: { gameId: string; gameDateEst: string; gameStatus: number; homeTeam: { teamTricode: string }; awayTeam: { teamTricode: string } }[] }[] };
  };
  const games = raw.leagueSchedule.gameDates.flatMap((d) => d.games).filter((g) => g.gameId.startsWith("002"));
  const dates = [...new Set(games.map((g) => g.gameDateEst.slice(0, 10)))].sort();
  const final = (date: string) => games.filter((g) => g.gameDateEst.startsWith(date)).every((g) => g.gameStatus === 3);
  const plays = (tri: string, date: string) => games.some((g) => g.gameDateEst.startsWith(date) && (g.homeTeam.teamTricode === tri || g.awayTeam.teamTricode === tri));
  for (const date of dates.slice(14).reverse()) {
    if (![0, 1, 2, 3, 4, 5, 6].every((n) => final(addDays(date, -n)) || !dates.includes(addDays(date, -n)))) continue;
    // the last games first: on a full night the top row lies under the toolbar
    for (const g of games.filter((x) => x.gameDateEst.startsWith(date)).reverse())
      for (const tri of [g.awayTeam.teamTricode, g.homeTeam.teamTricode])
        if ([1, 2, 3].filter((n) => plays(tri, addDays(date, -n))).length >= 2) return { date, gameId: g.gameId, side: tri === g.homeTeam.teamTricode ? "home" : "away" };
  }
  throw new Error("no night with a 3-in-4 stretch in the schedule");
}

const widget = (page: Page) => page.locator('[id="shape:s"] [data-testid="slate-widget"]');
/** That team's chip: the other team can have one too, for games mostly still to come (no results in its squares). */
const chip = (page: Page, n: { gameId: string; side: string }) => widget(page).locator(`[data-game-id="${n.gameId}"] [data-side="${n.side}"] [data-testid="fatigue"][data-tip-days]`);

/** Opens the stretch pop-up from the chip (from an empty corner, as a hand would) and reads its squares: the days
    with a result and each square's background colour. */
async function squares(page: Page, target: Locator) {
  await expect(async () => {
    await page.mouse.move(1900, 1060, { steps: 2 });
    await expect(page.getByTestId("tip-days")).toHaveCount(0, { timeout: 1500 });
    const b = await box(target);
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
    await expect(page.getByTestId("tip-days")).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 20_000 });
  return page.getByTestId("tip-days").evaluate((el) =>
    [...el.querySelectorAll<HTMLElement>("[data-testid=tip-day]")].map((d) => {
      const sq = d.querySelector<HTMLElement>(".ck-tip-sq")!;
      return { date: d.dataset.date!, kind: d.dataset.kind!, result: sq.getAttribute("data-result"), bg: getComputedStyle(sq).backgroundColor };
    }),
  );
}

test("GT-59: Hide scores → the stretch pop-up has no green or red square; Show score on one game → its square only; Show scores → all of them", async ({ page, request }) => {
  test.setTimeout(120_000);
  const n = await stretchNight(request);
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${addDays(n.date, 1)}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate((date) => void (window as any).editor.createShape({ id: "shape:s", type: "calendarkit-slate", x: 260, y: 110, props: { date, scale: 0.8 }, meta: { corner: true } }), n.date);
  await expect(widget(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });

  // scores on show: the finished games are green or red, tonight's among them
  const before = await squares(page, chip(page, n));
  const played = before.filter((s) => s.result);
  expect(played.length, "squares with a result").toBeGreaterThanOrEqual(3);
  expect(played.map((s) => s.date)).toContain(n.date);
  const plain = before.find((s) => s.kind !== "rest" && !s.result)?.bg;

  // hidden: no square says who won, each is drawn as a game not played yet
  const setProps = (p: object) => page.evaluate((p) => void (window as any).editor.updateShape({ id: "shape:s", type: "calendarkit-slate", props: p }), p);
  await setProps({ hideScores: true, shownScores: [] });
  await expect(widget(page)).toHaveAttribute("data-scores", "hidden");
  const hidden = await squares(page, chip(page, n));
  expect(hidden.filter((s) => s.result)).toEqual([]);
  expect(hidden.map((s) => s.date)).toEqual(before.map((s) => s.date));
  const colours = new Set(hidden.filter((s) => s.kind !== "rest").map((s) => s.bg));
  expect(colours.size, "one colour for every game square").toBe(1);
  if (plain) expect([...colours][0]).toBe(plain);

  // "Show score" on tonight's game: its square only gets its colour back
  await page.evaluate(() => void (window as any).editor.select("shape:s"));
  const show = page.locator(`[data-testid="show-score"][data-game="nba:${n.gameId}"]`);
  await expect(show).toBeVisible();
  const c = await box(show);
  await page.mouse.click(c.x + c.width / 2, c.y + c.height / 2);
  await expect.poll(() => page.evaluate(() => (window as any).editor.getShape("shape:s").props.shownScores)).toEqual([`nba:${n.gameId}`]);
  await page.evaluate(() => void (window as any).editor.selectNone());
  const one = await squares(page, chip(page, n));
  expect(one.filter((s) => s.result).map((s) => s.date)).toEqual([n.date]);
  expect(one.find((s) => s.date === n.date)!.bg).toBe(before.find((s) => s.date === n.date)!.bg);

  // "Show scores": every colour is back
  await setProps({ hideScores: false, shownScores: [] });
  expect(await squares(page, chip(page, n))).toEqual(before);
});
