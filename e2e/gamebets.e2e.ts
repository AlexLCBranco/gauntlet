import { answer, openBoard, place, standIn, type Answer } from "./betsStandIn";
import { expect, test, type Locator, type Page } from "./test";

/**
 * GT-71: the owner's bets on a game, on its NBA card of a Slate: their number beside the "⋯" all the time, and a
 * "Your bets" part above the links in the "⋯" pop-up, one line per bet; a click opens that bet in bettracker. One
 * request per day, shared with a Bets widget; a day with no bets shows nothing new. bettracker is a stand-in.
 */

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1920, height: 1080 } });

type Team = { teamTricode: string };
type RawGame = { gameId: string; gameDateEst: string; gameDateTimeUTC: string; awayTeam: Team; homeTeam: Team };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);

/** A night with 4 or more NBA games, all on that same Slate day. */
async function aNight(page: Page) {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const nights: Record<string, RawGame[]> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002") && g.gameDateTimeUTC) (nights[g.gameDateEst.slice(0, 10)] ??= []).push(g);
  const date = Object.keys(nights).sort().find((d) => d >= "2027-01-05" && nights[d]!.length >= 4 && nights[d]!.every((g) => slateDay(g.gameDateTimeUTC) === d))!;
  expect(date, "a night with 4 games").toBeTruthy();
  return { date, games: nights[date]! };
}

const NBA = '[id="shape:nba"] [data-testid="slate-widget"]';
const MIX = '[id="shape:mix"] [data-testid="sport-slate-widget"]';
const POPUP = '[data-testid="slate-popups"] [data-testid="game-links-popup"]';

async function slates(page: Page, date: string, mixProps: object = {}) {
  await page.evaluate(
    ({ date, mixProps }) => {
      const e = (window as any).editor;
      e.createShape({ id: "shape:nba", type: "calendarkit-slate", x: 1000, y: 110, props: { date, scale: 0.6 }, meta: { corner: true } });
      e.createShape({ id: "shape:mix", type: "sport-slate", x: 20, y: 110, props: { date, sports: "nba+football", scale: 0.6, ...mixProps }, meta: { corner: true } });
      e.selectNone();
    },
    { date, mixProps },
  );
  for (const w of [NBA, MIX]) await expect(page.locator(w)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
}
const menuOf = (page: Page, w: string, id: string) => page.locator(`${w} [data-game-links="${id}"]`);
const count = (l: Locator) => l.evaluate((el) => [el.getAttribute("data-gs-bets"), getComputedStyle(el, "::after").content]);
/** Every NBA card's size, and the two Slates' own. */
const sizes = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll('.ck-slate-card, [data-testid="slate-widget"], [data-testid="sport-slate-widget"], .ck-slate-name')].map((el) => `${(el as HTMLElement).offsetWidth}x${(el as HTMLElement).offsetHeight}`));

/** What of the card the "⋯" with its number lies over (the logo, the time, ...): nothing is right. */
const clear = (l: Locator) =>
  l.evaluate((el) => {
    const b = el.getBoundingClientRect();
    const k = b.width / (el as HTMLElement).offsetWidth;
    const right = b.right + parseFloat(getComputedStyle(el, "::after").width) * k;
    const words = document.createRange();
    const out: string[] = [];
    const hit = (r: DOMRect, what: string) => r.width > 0 && r.left < right - 0.5 && r.right > b.left + 0.5 && r.top < b.bottom - 1 && r.bottom > b.top + 1 && out.push(what);
    const walk = document.createTreeWalker(el.closest(".ck-slate-card")!, NodeFilter.SHOW_ALL);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (el.contains(n)) continue;
      if (n instanceof HTMLImageElement) hit(n.getBoundingClientRect(), "a picture");
      else if (n.nodeType === Node.TEXT_NODE && n.textContent!.trim()) {
        words.selectNodeContents(n);
        hit(words.getBoundingClientRect(), n.textContent!);
      }
    }
    return out;
  });

async function ready(page: Page) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
}

test("a game's bets: their number on its ⋯ on every NBA Slate kind, the lines in the pop-up, a click opens the bet; no card changes size", async ({ page, context }) => {
  const { date, games } = await aNight(page);
  const name = (g: RawGame) => `${g.awayTeam.teamTricode} @ ${g.homeTeam.teamTricode}`;
  const [a, b, c] = games as [RawGame, RawGame, RawGame];
  const card = (key: string, game: string, more: object) => ({ key, kind: "bet", title: key, game, odds: "1.90", stake: "R$ 100,00", money: "real", pill: { label: "Pending", tone: "pending" }, settled: false, net: 0, label: "", lines: [], ...more });
  const cards = [
    card("bet:one", name(a), { title: "Tatum 25+ pts", settled: true, pill: { label: "Won", tone: "win" } }),
    card("dutch:two", `${name(a)} · ${name(b)}`, { kind: "dutch", title: "Night dutch", odds: "1.75", stake: "H$ 50,00", money: "hypothetical" }),
    card("bet:far", "Flamengo x Palmeiras", {}),
  ];
  const s = await standIn(page);
  await ready(page);
  await openBoard(page);
  // first a day with no bets on it: the same cards, their size taken
  await slates(page, date);
  await expect.poll(() => s.asked).toEqual([date]);
  const before = await sizes(page);
  expect(await page.locator("[data-gs-bets]").count()).toBe(0);

  s.days[date] = { ...answer(date, 0), cards, stamp: "with-bets" } as unknown as Answer;
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  for (const w of [NBA, MIX]) {
    await expect(menuOf(page, w, a.gameId)).toHaveAttribute("data-gs-bets", "2", { timeout: 30_000 });
    expect(await count(menuOf(page, w, a.gameId))).toEqual(["2", '"2"']);
    await expect(menuOf(page, w, b.gameId)).toHaveAttribute("data-gs-bets", "1");
    expect((await count(menuOf(page, w, c.gameId)))[0]).toBeNull();
    expect(await clear(menuOf(page, w, a.gameId)), "the number covers nothing").toEqual([]);
  }
  expect(await sizes(page)).toEqual(before);
  // two Slates, one request; the betkit is not loaded for them
  expect(s.asked).toEqual([date, date]);
  expect(s.requests.filter((r) => r.includes("betkit"))).toEqual([]);

  for (const w of [NBA, MIX]) {
    await page.mouse.move(960, 1000);
    await menuOf(page, w, a.gameId).hover();
    const lines = page.locator(POPUP).getByTestId("game-bet");
    await expect(lines).toHaveCount(2);
    expect((await lines.allInnerTexts()).map((t) => t.split(/\n+/))).toEqual([["Tatum 25+ pts", "1.90", "R$ 100,00", "Won"], ["Night dutch", "1.75", "H$ 50,00"]]);
    // above the links, which are all still there
    const links = page.locator(`${POPUP} a.ck-game-link`);
    await expect(links).toHaveCount(4);
    expect((await lines.last().boundingBox())!.y).toBeLessThan((await links.first().boundingBox())!.y);
    const to = (await lines.last().boundingBox())!;
    await page.mouse.move(to.x + 20, to.y + to.height / 2, { steps: 6 });
    const [tab] = await Promise.all([context.waitForEvent("page"), page.mouse.click(to.x + 20, to.y + to.height / 2)]);
    await tab.waitForLoadState();
    const u = new URL(tab.url());
    expect([u.pathname, u.searchParams.get("day"), u.searchParams.get("sel")]).toEqual(["/bets", date, "dutch:two"]);
    await tab.close();
  }
  // a game with no bets: the pop-up as it was
  await page.mouse.move(960, 1000);
  await menuOf(page, NBA, c.gameId).hover();
  await expect(page.locator(`${POPUP} a.ck-game-link`)).toHaveCount(4);
  await expect(page.getByTestId("game-bets")).toHaveCount(0);

  // with the notes on show the cards are drawn again: the numbers stay
  await page.evaluate(() => void (window as any).editor.updateShape({ id: "shape:mix", type: "sport-slate", props: { hideNotes: false } }));
  await expect(page.locator(`${MIX} .ck-gnote`).first()).toBeVisible();
  await expect(menuOf(page, MIX, a.gameId)).toHaveAttribute("data-gs-bets", "2");
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds())).toEqual([]);
});

test("a Slate added when the games and the bets are already here shows the numbers too", async ({ page }) => {
  const { date, games } = await aNight(page);
  const g = games[0]!;
  const s = await standIn(page, { [date]: { ...answer(date, 1), cards: [{ ...answer(date, 1).cards[0]!, game: `${g.awayTeam.teamTricode} @ ${g.homeTeam.teamTricode}` }] } as unknown as Answer });
  await ready(page);
  await openBoard(page);
  await slates(page, date);
  for (const w of [NBA, MIX]) await expect(menuOf(page, w, g.gameId)).toHaveAttribute("data-gs-bets", "1");
  await page.evaluate((date) => {
    const e = (window as any).editor;
    e.createShape({ id: "shape:nba2", type: "calendarkit-slate", x: 1000, y: 700, props: { date, scale: 0.4 }, meta: { corner: true } });
    e.createShape({ id: "shape:mix2", type: "sport-slate", x: 20, y: 700, props: { date, sports: "nba+football", scale: 0.4 }, meta: { corner: true } });
  }, date);
  for (const id of ["nba2", "mix2"]) await expect(page.locator(`[id="shape:${id}"] [data-game-links="${g.gameId}"]`), id).toHaveAttribute("data-gs-bets", "1");
  expect(s.asked).toEqual([date]);
});

test("one request for a day, shared by its Slates and a Bets widget placed beside them; not logged in: nothing shows", async ({ page }) => {
  const { date, games } = await aNight(page);
  const s = await standIn(page, { [date]: answer(date, 2) });
  await ready(page);
  await openBoard(page);
  await slates(page, date);
  await expect.poll(() => s.asked).toEqual([date]);
  await place(page, date, "shape:bets", { x: 400, y: 700 });
  await expect(page.locator('[id="shape:bets"] [data-testid="bet-card"]')).toHaveCount(2);
  await page.waitForTimeout(500);
  expect(s.asked).toEqual([date]);
  await expect(page.locator('[id="shape:bets"] [data-testid="bets-widget"]')).not.toHaveAttribute("data-waiting", /.*/);

  s.days[date] = 401;
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(menuOf(page, NBA, games[0]!.gameId)).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => s.asked.length).toBe(2);
  expect(await page.locator("[data-gs-bets]").count()).toBe(0);
});
