import { bet, realBets } from "./betsReal";
import { answer, openBoard, standIn, type Answer } from "./betsStandIn";
import { useTestFolder } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * GT-106: on a saved board a Slate's cards show that day's bets, as on the whiteboard: the green count on the menu button
 * and "Your bets" in its pop-up. One request for the day per board opened. bettracker is a stand-in.
 * bettracker lists a ladder under the day of its latest bet; its earlier days still give it, apart (`movedOn`, v0.228.0).
 */
test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1600, height: 1000 } });

type RawGame = { gameId: string; gameDateEst: string; awayTeam: { teamTricode: string }; homeTeam: { teamTricode: string } };
const DAY = "2026-12-15";
const menuOf = (page: Page, id: string) => page.locator(`[data-testid="slate-widget"] [data-game-links="${id}"]`);

/** The night's games in the live schedule. */
async function gamesOf(page: Page, day: string): Promise<RawGame[]> {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
  return raw.leagueSchedule.gameDates.flatMap((d) => d.games).filter((g) => g.gameDateEst.startsWith(day));
}

test("a saved board's Slate shows the day's bets", async ({ page }) => {
  const games = await gamesOf(page, DAY);
  expect(games.length).toBeGreaterThan(1);
  const [a, b] = games as [RawGame, RawGame];
  const s = await standIn(page);
  const two = answer(DAY, 2, "Pick");
  s.days[DAY] = { ...two, cards: two.cards.map((c) => ({ ...c, game: `${a.awayTeam.teamTricode} @ ${a.homeTeam.teamTricode}` })) } as Answer;
  await openBoard(page);
  await useTestFolder(page);
  await page.evaluate((date) => void (window as any).editor.createShape({ type: "calendarkit-slate", x: 100, y: 120, props: { date } }), DAY);
  await expect(menuOf(page, a.gameId)).toHaveAttribute("data-gs-bets", "2", { timeout: 30_000 });
  const id = await page.evaluate(async () => {
    await (window as any).gauntletLibrary.saveNow();
    return (window as any).editor.getCurrentPageId() as string;
  });
  s.asked.length = 0;
  await page.goto(`/library/?open=${id.replace(/^page:/, "")}.json`);
  await expect(page.getByTestId("slate-widget")).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect(menuOf(page, a.gameId)).toHaveAttribute("data-gs-bets", "2");
  await expect(menuOf(page, b.gameId)).not.toHaveAttribute("data-gs-bets", /./);
  expect(s.asked).toEqual([DAY]);
  await menuOf(page, a.gameId).hover();
  await expect(page.getByTestId("game-bet")).toHaveCount(2);
});

test("the bets also show on a board picked from the month, and on one reached by a flip", async ({ page }) => {
  const games = await gamesOf(page, DAY);
  const a = games[0]!;
  const s = await standIn(page);
  const two = answer(DAY, 2, "Pick");
  s.days[DAY] = { ...two, cards: two.cards.map((c) => ({ ...c, game: `${a.awayTeam.teamTricode} @ ${a.homeTeam.teamTricode}` })) } as Answer;
  await openBoard(page);
  await useTestFolder(page);
  await page.evaluate((date) => {
    const e = (window as any).editor;
    const first = e.getCurrentPageId();
    e.createPage({ name: "fifteen" });
    e.createPage({ name: "sixteen" });
    const [, p, q] = e.getPages();
    e.createShape({ type: "calendarkit-slate", parentId: p.id, x: 100, y: 120, props: { date, scale: 0.8 } });
    e.createShape({ type: "calendarkit-slate", parentId: q.id, x: 100, y: 120, props: { date: "2026-12-16", scale: 0.8 } });
    e.deletePage(first);
  }, DAY);
  await page.waitForFunction(() => "gauntletLibrary" in window);
  await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("gauntlet:bets-day:")) localStorage.removeItem(k); });
  for (const last of [false, true]) {
    await page.goto("/library/");
    const tiles = page.getByTestId("pick-open");
    await (last ? tiles.last() : tiles.first()).click();
    if (last) {
      await expect(page.getByTestId("slate-widget")).toHaveAttribute("data-date", "2026-12-16", { timeout: 30_000 });
      await expect(page.getByTestId("slate-widget")).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
      await page.keyboard.press("ArrowLeft");
    }
    await expect(page.getByTestId("slate-widget")).toHaveAttribute("data-date", DAY, { timeout: 30_000 });
    await expect(menuOf(page, a.gameId), `last ${last}`).toHaveAttribute("data-gs-bets", "2");
  }
});

/** A ladder card as bettracker answers it (from its BT-239 on: "Alive" and the money while it is played). */
const ladderCard = (key: string, title: string, game: string) => ({ key, kind: "ladder", title, game, odds: "3.61", stake: "R$ 100,00", money: "real", pill: { label: "Alive R$ 100,00", tone: "alive" }, ladder: { state: "alive", label: "Alive R$ 100,00", games: [{ game, result: "won", label: "Lives" }] }, settled: false, banked: false, lines: [] });

test("a ladder that went on to a later day is still on its earlier day's game, not among that day's bets", async ({ page }) => {
  const [a, b] = (await gamesOf(page, DAY)) as [RawGame, RawGame];
  const s = await standIn(page);
  const nameOf = (g: RawGame) => `${g.awayTeam.teamTricode} @ ${g.homeTeam.teamTricode}`;
  // the day's own bets: none on game a. What bettracker lists under a later day comes beside them.
  s.days[DAY] = { ...answer(DAY, 1, "Own"), movedOn: [ladderCard("rollover:went-on", "Went on", nameOf(a))] } as Answer;
  await openBoard(page);
  await useTestFolder(page);
  await page.evaluate((date) => void (window as any).editor.createShape({ type: "calendarkit-slate", x: 100, y: 120, props: { date } }), DAY);
  await expect(menuOf(page, a.gameId)).toHaveAttribute("data-gs-bets", "1", { timeout: 30_000 });
  const id = await page.evaluate(async () => {
    await (window as any).gauntletLibrary.saveNow();
    return (window as any).editor.getCurrentPageId() as string;
  });
  s.asked.length = 0;
  await page.goto(`/library/?open=${id.replace(/^page:/, "")}.json`);
  await expect(menuOf(page, a.gameId)).toHaveAttribute("data-gs-bets", "1", { timeout: 30_000 });
  await expect(menuOf(page, b.gameId)).not.toHaveAttribute("data-gs-bets", /./);
  expect(s.asked).toEqual([DAY]);
  await menuOf(page, a.gameId).hover();
  await expect(page.getByTestId("game-bet")).toHaveCount(1);
  await expect(page.getByTestId("game-bet")).toContainText("Went on");
  // GT-126
  await expect(page.getByTestId("game-bet").getByText("Lives", { exact: true })).toHaveCSS("color", "rgb(74, 222, 128)");
  // bettracker does not list it on that day, so the link names no day
  await expect(page.getByTestId("game-bet")).toHaveAttribute("href", "/bets?sel=rollover%3Awent-on");
});

test("with the real bettracker: a ladder's first day still shows it once its second bet is on a later day", async ({ page }) => {
  test.skip(!process.env.BETS_PASSWORD, "needs the local bettracker's test password (npm run e2e)");
  const [a] = (await gamesOf(page, DAY)) as [RawGame];
  await openBoard(page);
  const real = await realBets(page);
  const more = { rolloverId: `gt106-${Date.now()}`, ladder: { goalRungs: null, goalAmount: null, taken: false } };
  const legs = [{ sport: "Basketball", game: `${a.awayTeam.teamTricode} @ ${a.homeTeam.teamTricode}`, selection: "GT106 first" }];
  try {
    await real.make([bet(DAY, "GT106 first", { ...more, legs, result: "won", odds: 1.9 }), bet("2026-12-16", "GT106 second", more)]);
    await page.evaluate((date) => void (window as any).editor.createShape({ type: "calendarkit-slate", x: 100, y: 120, props: { date } }), DAY);
    await expect(menuOf(page, a.gameId)).toHaveAttribute("data-gs-bets", "1", { timeout: 30_000 });
    await menuOf(page, a.gameId).hover();
    await expect(page.getByTestId("game-bet")).toHaveCount(1);
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-moved.png` });
  } finally {
    await real.cleanUp();
  }
});
