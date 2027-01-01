import { readFile } from "node:fs/promises";

import { answer, cardsOf, openBoard, place, standIn, type Answer } from "./betsStandIn";
import { expect, test, type Locator, type Page } from "./test";

/**
 * GT-71: the owner's bets on a game, on its NBA card of a Slate: their number in its menu button all the time (GT-76:
 * a green box, "2⌄"), and a "Your bets" part above the links in the button's pop-up, one line per bet; a click opens that bet in bettracker. One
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
/** GT-76: how the button looks: the number in it, its colours, its arrow, and whether all of it is inside the box. */
const look = (l: Locator) =>
  l.evaluate((el) => {
    const s = getComputedStyle(el);
    const n = getComputedStyle(el, "::before");
    const icon = el.querySelector("svg");
    const b = el.getBoundingClientRect();
    const i = icon?.getBoundingClientRect();
    return {
      number: n.content,
      outside: getComputedStyle(el, "::after").content,
      numberLook: n.content === "none" ? "" : `${n.position} ${n.fontSize} ${n.fontWeight} ${n.color}`,
      border: s.borderTopColor,
      fill: s.backgroundColor,
      arrow: icon ? getComputedStyle(icon).color : el.textContent,
      fits: el.scrollWidth <= el.clientWidth && (!i || (i.left > b.left && i.right < b.right)),
    };
  });
const GREEN = { outside: "none", numberLook: "static 12px 600 rgb(93, 202, 165)", border: "rgb(29, 158, 117)", fill: "rgb(18, 53, 42)", arrow: "rgb(93, 202, 165)", fits: true };
/** Where every logo of the NBA cards is. */
const logos = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll(".ck-slate-card img")].map((el) => el.getBoundingClientRect()).map((r) => [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(" ")));
/** Every NBA card's size, and the two Slates' own. */
const sizes = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll('.ck-slate-card, [data-testid="slate-widget"], [data-testid="sport-slate-widget"], .ck-slate-name')].map((el) => `${(el as HTMLElement).offsetWidth}x${(el as HTMLElement).offsetHeight}`));

/** What of the card the button with its number lies over (the logo, the time, ...): nothing is right. */
const clear = (l: Locator) =>
  l.evaluate((el) => {
    const b = el.getBoundingClientRect();
    const words = document.createRange();
    const out: string[] = [];
    const hit = (r: DOMRect, what: string) => r.width > 0 && r.left < b.right - 0.5 && r.right > b.left + 0.5 && r.top < b.bottom - 1 && r.bottom > b.top + 1 && out.push(what);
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

/** The weather service's answer: −20 °C at every arena, every hour of the three days asked for. */
const coldEverywhere = (page: Page) =>
  page.route("https://api.open-meteo.com/**", (r) => {
    const u = new URL(r.request().url());
    const start = Date.parse(`${u.searchParams.get("start_date")}T00:00:00Z`);
    const time = Array.from({ length: 72 }, (_, i) => new Date(start + i * 3_600_000).toISOString().slice(0, 16));
    const all = u.searchParams.get("latitude")!.split(",").map(() => ({ hourly: { time, apparent_temperature: time.map(() => -20) } }));
    return r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(all.length === 1 ? all[0] : all) });
  });

test("a game's bets: their number in its green menu button on every NBA Slate kind, the lines in the pop-up, a click opens the bet; no card or logo moves", async ({ page, context }) => {
  const { date, games } = await aNight(page);
  const name = (g: RawGame) => `${g.awayTeam.teamTricode} @ ${g.homeTeam.teamTricode}`;
  const [a, b, c, d] = games as [RawGame, RawGame, RawGame, RawGame];
  const card = (key: string, game: string, more: object) => ({ key, kind: "bet", title: key, game, odds: "1.90", stake: "R$ 100,00", money: "real", pill: { label: "Pending", tone: "pending" }, settled: false, net: 0, label: "", lines: [], ...more });
  const cards = [
    card("bet:one", name(a), { title: "Tatum 25+ pts", settled: true, pill: { label: "Won", tone: "win" } }),
    card("dutch:two", `${name(a)} · ${name(b)}`, { kind: "dutch", title: "Night dutch", odds: "1.75", stake: "H$ 50,00", money: "hypothetical" }),
    card("bet:far", "Flamengo x Palmeiras", {}),
    ...Array.from({ length: 12 }, (_, i) => card(`bet:many${i}`, name(d), {})),
  ];
  const s = await standIn(page);
  await ready(page);
  await openBoard(page);
  // first a day with no bets on it: the same cards, their size taken
  await slates(page, date);
  await expect.poll(() => s.asked).toEqual([date]);
  for (const w of [NBA, MIX]) await expect(menuOf(page, w, a.gameId)).toBeVisible();
  const before = await sizes(page);
  const logosBefore = await logos(page);
  expect(logosBefore.length).toBeGreaterThanOrEqual(games.length * 4);
  const plain = await look(menuOf(page, NBA, a.gameId));
  expect(plain).toMatchObject({ number: "none", outside: "none", fits: true });
  expect(await page.locator("[data-gs-bets]").count()).toBe(0);

  s.days[date] = { ...answer(date, 0), cards, stamp: "with-bets" } as unknown as Answer;
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  for (const w of [NBA, MIX]) {
    await expect(menuOf(page, w, a.gameId)).toHaveAttribute("data-gs-bets", "2", { timeout: 30_000 });
    expect(await look(menuOf(page, w, a.gameId))).toEqual({ ...GREEN, number: '"2"' });
    await expect(menuOf(page, w, b.gameId)).toHaveAttribute("data-gs-bets", "1");
    await expect(menuOf(page, w, d.gameId)).toHaveAttribute("data-gs-bets", "12");
    expect(await look(menuOf(page, w, d.gameId))).toEqual({ ...GREEN, number: '"12"' });
    // a game with no bets: the kit's own button, untouched
    await expect(menuOf(page, w, c.gameId)).not.toHaveAttribute("data-gs-bets", /.*/);
    expect(await look(menuOf(page, w, c.gameId))).toEqual(plain);
    await expect(menuOf(page, w, c.gameId).getByTestId("game-menu-chevron")).toBeVisible();
    for (const g of [a, d]) expect(await clear(menuOf(page, w, g.gameId)), "the button covers nothing").toEqual([]);
  }
  expect(await sizes(page)).toEqual(before);
  expect(await logos(page)).toEqual(logosBefore);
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
    const links = page.locator(`${POPUP} a.ck-game-link:not(:has-text("last 10"))`);
    await expect(links).toHaveText(["NBA.com ↗"]); // GT-103; the game is not over (each team's "last 10" aside: CK-190)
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
  await expect(page.locator(`${POPUP} a.ck-game-link:not(:has-text("last 10"))`)).toHaveText(["NBA.com ↗"]);
  await expect(page.getByTestId("game-bets")).toHaveCount(0);

  // with the notes on show the cards are drawn again: the numbers stay
  await page.evaluate(() => void (window as any).editor.updateShape({ id: "shape:mix", type: "sport-slate", props: { hideNotes: false } }));
  await expect(page.locator(`${MIX} .ck-gnote`).first()).toBeVisible();
  await expect(menuOf(page, MIX, a.gameId)).toHaveAttribute("data-gs-bets", "2");
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds())).toEqual([]);
});

test("GT-144: a bet logged twice whose two differ is two lines with \"×2\", in the pop-up and in the right-click menu, and counts as two", async ({ page }, info) => {
  const { date, games } = await aNight(page);
  const [a, b] = games as [RawGame, RawGame];
  const name = (g: RawGame) => `${g.awayTeam.teamTricode} @ ${g.homeTeam.teamTricode}`;
  const card = (key: string, game: string, more: object) => ({ key, kind: "bet", title: "Acuff 30 pts or 10 ass", game, odds: "1.59", stake: "H$ 1.000,00", money: "hypothetical", pill: { label: "Pending", tone: "pending" }, settled: false, net: 0, label: "", lines: [], ...more });
  const cards = [card("bet:one", name(a), { twice: true }), card("bet:two", name(a), { twice: true, stake: "H$ 500,00", settled: true, pill: { label: "Won", tone: "win" } }), card("bet:alone", name(b), {})];
  await standIn(page, { [date]: { ...answer(date, 0), cards, stamp: "twice" } as unknown as Answer });
  await ready(page);
  await openBoard(page);
  await slates(page, date);
  for (const w of [NBA, MIX]) {
    await expect(menuOf(page, w, a.gameId)).toHaveAttribute("data-gs-bets", "2", { timeout: 30_000 });
    await expect(menuOf(page, w, b.gameId)).toHaveAttribute("data-gs-bets", "1");
    await page.mouse.move(960, 1000);
    await menuOf(page, w, a.gameId).hover();
    const lines = page.locator(POPUP).getByTestId("game-bet");
    await expect(lines).toHaveCount(2);
    expect((await lines.allInnerTexts()).map((t) => t.split(/\n+/))).toEqual([["Acuff 30 pts or 10 ass", "×2", "1.59", "H$ 1.000,00"], ["Acuff 30 pts or 10 ass", "×2", "1.59", "H$ 500,00", "Won"]]);
    expect(await lines.evaluateAll((els) => els.map((e) => new URL((e as HTMLAnchorElement).href).searchParams.get("sel")))).toEqual(["bet:one", "bet:two"]);
    await page.locator(POPUP).screenshot({ path: info.outputPath(`twice-${w === NBA ? "nba" : "both"}.png`) });
  }
  await page.mouse.move(960, 1000);
  await expect(page.locator(POPUP)).toHaveCount(0);
  await page.locator(`${NBA} .ck-slate-card[data-game-id="${a.gameId}"]`).click({ button: "right", position: { x: 12, y: 6 } });
  const menu = page.getByTestId("thing-menu");
  await expect(menu.getByTestId("thing-bet-0")).toHaveText("Acuff 30 pts or 10 ass ×2 · 1.59 · H$ 1.000,00 ↗");
  await expect(menu.getByTestId("thing-bet-1")).toHaveText("Acuff 30 pts or 10 ass ×2 · 1.59 · H$ 500,00 · Won ↗");
  await expect(menu.getByTestId("thing-bet-2")).toHaveCount(0);
});

test("GT-161: a bet logged twice is one line with one \"×2\", in the pop-up and in the right-click menu, and a click opens the first; the button still counts two", async ({ page }, info) => {
  const { date, games } = await aNight(page);
  const a = games[0]!;
  const card = (key: string) => ({ key, kind: "bet", title: "Acuff 30 pts or 10 ass", game: `${a.awayTeam.teamTricode} @ ${a.homeTeam.teamTricode}`, twice: true, odds: "2.05", stake: "H$ 1.000,00", money: "hypothetical", pill: { label: "Pending", tone: "pending" }, settled: false, net: 0, label: "", lines: [] });
  await standIn(page, { [date]: { ...answer(date, 0), cards: [card("bet:one"), card("bet:two")], stamp: "pair" } as unknown as Answer });
  await ready(page);
  await openBoard(page);
  await slates(page, date);
  for (const w of [NBA, MIX]) {
    await expect(menuOf(page, w, a.gameId)).toHaveAttribute("data-gs-bets", "2", { timeout: 30_000 });
    await page.mouse.move(960, 1000);
    await menuOf(page, w, a.gameId).hover();
    const lines = page.locator(POPUP).getByTestId("game-bet");
    await expect(lines).toHaveCount(1);
    expect((await lines.innerText()).split(/\n+/)).toEqual(["Acuff 30 pts or 10 ass", "×2", "2.05", "H$ 1.000,00"]);
    expect(new URL(await lines.evaluate((e) => (e as HTMLAnchorElement).href)).searchParams.get("sel")).toBe("bet:one");
    await page.locator(POPUP).screenshot({ path: info.outputPath(`pair-${w === NBA ? "nba" : "both"}.png`) });
  }
  await page.mouse.move(960, 1000);
  await expect(page.locator(POPUP)).toHaveCount(0);
  await page.locator(`${NBA} .ck-slate-card[data-game-id="${a.gameId}"]`).click({ button: "right", position: { x: 12, y: 6 } });
  const menu = page.getByTestId("thing-menu");
  await expect(menu.getByTestId("thing-bet-0")).toHaveText("Acuff 30 pts or 10 ass ×2 · 2.05 · H$ 1.000,00 ↗");
  await expect(menu.getByTestId("thing-bet-1")).toHaveCount(0);
});

/** GT-159: StatMuse builder's list of players, as GitHub answers it; what was asked is counted. */
async function playersFile(page: Page, players: { name: string; espn: string; team: string }[], wait?: Promise<void>) {
  const asked: string[] = [];
  await page.route("https://raw.githubusercontent.com/**", async (r) => {
    asked.push(r.request().url());
    await wait;
    await r.fulfill({ json: { players }, headers: { "access-control-allow-origin": "*" } });
  });
  return asked;
}

test("GT-159: under a bet on a player's number its three links, under a moneyline the team's two, under a pick not understood none; the pop-up keeps its size when the players arrive", async ({ page, context }, info) => {
  const { date, games } = await aNight(page);
  const [a, , c] = games as [RawGame, RawGame, RawGame];
  const home = a.homeTeam.teamTricode;
  const name = (g: RawGame) => `${g.awayTeam.teamTricode} @ ${g.homeTeam.teamTricode}`;
  const card = (key: string, title: string, game: string) => ({ key, kind: "bet", title, game, odds: "1.82", stake: "H$ 1.000,00", money: "hypothetical", pill: { label: "Pending", tone: "pending" }, settled: false, net: 0, label: "", lines: [] });
  await standIn(page, { [date]: { ...answer(date, 0), cards: [card("bet:p", "Zed Mitchell 8 ass", name(a)), card("bet:t", `${home} ML`, name(a)), card("bet:x", "Night special", name(a)), card("bet:c", "Something else", name(c))], stamp: "links" } as unknown as Answer });
  let arrive = () => {};
  const asked = await playersFile(page, [{ name: "Zed Mitchell", espn: "77", team: home }, { name: "Zed Mitchell", espn: "78", team: "XXX" }], new Promise<void>((r) => (arrive = r)));
  await page.route(/\/gamelog/, () => {}); // his last five (GT-160) stay to come: their room is kept
  await ready(page);
  await openBoard(page);
  await slates(page, date);
  await expect(menuOf(page, NBA, a.gameId)).toHaveAttribute("data-gs-bets", "3", { timeout: 30_000 });
  // a menu with no bet on a player asks nothing
  await menuOf(page, NBA, c.gameId).hover();
  await expect(page.locator(POPUP).getByTestId("game-bet")).toHaveCount(1);
  expect(asked).toEqual([]);
  await page.mouse.move(960, 1000);
  await expect(page.locator(POPUP)).toHaveCount(0);

  await menuOf(page, NBA, a.gameId).hover();
  await expect(page.getByTestId("pick-waiting")).toHaveCount(1);
  const before = await page.locator(POPUP).boundingBox();
  arrive();
  const groups = page.locator(POPUP).getByTestId("pick-links");
  await expect(groups).toHaveCount(2);
  const found = await groups.evaluateAll((els) => els.map((el) => [...el.querySelectorAll("a")].map((l) => [l.textContent, l.href, l.target])));
  const nick = (await page.locator(`${POPUP} a.ck-game-link:has-text("last 10")`).allInnerTexts()).map((t) => t.replace(/ last 10.*/, "")); // "Heat", "Mavericks": away, home
  expect(found[0]!.map(([t]) => t)).toEqual(["Mitchell assists, last 10 ↗", "Mitchell rotations ↗", expect.stringMatching(/^Mitchell vs .+ ↗$/)]);
  expect(found[0]!.map(([, u]) => u)).toEqual(["https://statmuse-builder.vercel.app/?player=Zed%20Mitchell&stat=assists&period=last%2010%20games", "https://rotationkit.vercel.app/player?name=Zed%20Mitchell", expect.stringContaining("&view=gamelog&opponent=")]);
  expect(found[1]!.map(([t]) => t)).toEqual([expect.stringMatching(/last 10 ↗$/), expect.stringMatching(/ vs .+ this season ↗$/)]);
  expect(found.flat().every(([, , t]) => t === "_blank")).toBe(true);
  expect(nick.length, "the menu's own links stay").toBe(2);
  expect(await page.locator(POPUP).boundingBox()).toEqual(before);
  expect(asked.length).toBe(1);
  await page.locator(POPUP).screenshot({ path: info.outputPath("links.png") });
  // a click opens the link, not the bet
  await context.route("https://statmuse-builder.vercel.app/**", (r) => r.fulfill({ contentType: "text/html", body: "builder" }));
  const to = (await page.getByTestId("pick-last10").first().boundingBox())!;
  await page.mouse.move(to.x + 10, to.y + to.height / 2, { steps: 6 });
  const [tab] = await Promise.all([context.waitForEvent("page"), page.mouse.click(to.x + 10, to.y + to.height / 2)]);
  await tab.waitForLoadState();
  expect(new URL(tab.url()).searchParams.get("stat")).toBe("assists");
  await tab.close();
  // once for the page, whatever is opened after
  await page.mouse.move(960, 1000);
  await expect(page.locator(POPUP)).toHaveCount(0);
  await menuOf(page, MIX, a.gameId).hover();
  await expect(page.locator(POPUP).getByTestId("pick-links")).toHaveCount(2);
  expect(asked.length).toBe(1);
});

test("GT-160: under a bet on a player's points his last five as squares, oldest first, green or red against the line, in the room kept for them; asked once, only when the menu opens; no answer from ESPN: the links alone", async ({ page }, info) => {
  const { date, games } = await aNight(page);
  const [a, b] = games as [RawGame, RawGame];
  const name = (g: RawGame) => `${g.awayTeam.teamTricode} @ ${g.homeTeam.teamTricode}`;
  const card = (key: string, title: string, game: string) => ({ key, kind: "bet", title, game, odds: "1.82", stake: "H$ 1.000,00", money: "hypothetical", pill: { label: "Pending", tone: "pending" }, settled: false, net: 0, label: "", lines: [] });
  await standIn(page, { [date]: { ...answer(date, 0), cards: [card("bet:p", "Wemby 25 pts", name(a)), card("bet:q", "Silent 4 4q pts", name(b))], stamp: "five" } as unknown as Answer });
  await playersFile(page, [{ name: "Victor Wembanyama", espn: "5104157", team: a.homeTeam.teamTricode }, { name: "Joe Silent", espn: "99", team: b.homeTeam.teamTricode }]);
  const log = JSON.parse(await readFile("src/stats/fixtures/gamelog-2027.json", "utf8"));
  const asked: string[] = [];
  let arrive = () => {};
  const wait = new Promise<void>((r) => (arrive = r));
  await page.route(/^https:\/\/site\.web\.api\.espn\.com\/.*\/athletes\/(\d+)\/gamelog/, async (r) => {
    asked.push(/athletes\/(\d+)/.exec(r.request().url())![1]!);
    if (asked.at(-1) === "99") return r.fulfill({ status: 500, body: "" });
    await wait;
    return r.fulfill({ json: log, headers: { "access-control-allow-origin": "*" } });
  });
  await ready(page);
  await openBoard(page);
  await slates(page, date);
  await expect(menuOf(page, NBA, a.gameId)).toHaveAttribute("data-gs-bets", "1", { timeout: 30_000 });
  expect(asked).toEqual([]);
  await menuOf(page, NBA, a.gameId).hover();
  await expect(page.locator(POPUP).getByTestId("pick-links")).toHaveCount(1);
  await expect.poll(() => asked).toEqual(["5104157"]);
  const before = await page.locator(POPUP).boundingBox();
  arrive();
  const squares = page.locator(POPUP).getByTestId("pick-square");
  await expect(squares).toHaveCount(5);
  // the five newest of the saved log, oldest first
  const at = log.labels.indexOf("PTS");
  const all = log.seasonTypes.filter((t: { displayName: string }) => !/preseason/i.test(t.displayName)).flatMap((t: { categories: { type: string; events: { eventId: string; stats: string[] }[] }[] }) => t.categories.filter((c) => c.type === "event").flatMap((c) => c.events));
  const want = all.map((e: { eventId: string; stats: string[] }) => ({ on: Date.parse(log.events[e.eventId].gameDate), pts: e.stats[at]! })).sort((x: { on: number }, y: { on: number }) => x.on - y.on).slice(-5).map((x: { pts: string }) => [x.pts, String(Number(x.pts) >= 25), Number(x.pts) >= 25 ? "rgb(22, 101, 52)" : "rgb(127, 29, 29)"]);
  expect(await squares.evaluateAll((els) => els.map((el) => [el.textContent, (el as HTMLElement).dataset.won, getComputedStyle(el).backgroundColor]))).toEqual(want);
  await expect(page.locator(POPUP).getByTestId("pick-five")).toContainText("Last 5 points (needs 25+)");
  await expect(squares.first()).toHaveAttribute("title", /^\w{3} \d+ · (vs|@) [A-Z]{3}$/);
  expect(await page.locator(POPUP).boundingBox()).toEqual(before);
  await page.locator(POPUP).screenshot({ path: info.outputPath("five.png") });
  await page.mouse.move(960, 1000);
  await expect(page.locator(POPUP)).toHaveCount(0);
  await menuOf(page, MIX, a.gameId).hover();
  await expect(squares).toHaveCount(5);
  expect(asked).toEqual(["5104157"]);
  // ESPN does not answer: the links, no squares, nothing said
  await page.mouse.move(960, 1000);
  await expect(page.locator(POPUP)).toHaveCount(0);
  await menuOf(page, NBA, b.gameId).hover();
  await expect(page.locator(POPUP).getByTestId("pick-last10")).toHaveText("Silent 4th quarter points, last 10 ↗");
  await expect.poll(() => asked.at(-1)).toBe("99");
  await expect(page.locator(POPUP).locator(".gs-five")).toHaveCount(0);
});

test("GT-164: a square of the last five opens its game on Hoops Junkie, one of an older season NBA.com's games of its day, in a new tab; a drag from it moves the widget and opens nothing", async ({ page, context }) => {
  const { date, games } = await aNight(page);
  const a = games[0]!;
  const home = a.homeTeam.teamTricode;
  const card = { key: "bet:p", kind: "bet", title: "Zed Mitchell 8 ass", game: `${a.awayTeam.teamTricode} @ ${home}`, odds: "1.82", stake: "H$ 1.000,00", money: "hypothetical", pill: { label: "Pending", tone: "pending" }, settled: false, net: 0, label: "", lines: [] };
  await standIn(page, { [date]: { ...answer(date, 0), cards: [card], stamp: "open" } as unknown as Answer });
  await playersFile(page, [{ name: "Zed Mitchell", espn: "77", team: home }]);
  // the home team's own last two games before this one, as ESPN writes them, and one of the season before
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const own = raw.leagueSchedule.gameDates
    .flatMap((d) => d.games)
    .filter((g) => g.gameId.startsWith("002") && Date.parse(g.gameDateTimeUTC) < Date.parse(a.gameDateTimeUTC) && [g.awayTeam.teamTricode, g.homeTeam.teamTricode].includes(home))
    .sort((x, y) => Date.parse(x.gameDateTimeUTC) - Date.parse(y.gameDateTimeUTC))
    .slice(-2);
  expect(own.length).toBe(2);
  const past = own.map((g, i) => ({ id: `n${i}`, at: g.gameDateTimeUTC, atHome: g.homeTeam.teamTricode === home, opp: g.homeTeam.teamTricode === home ? g.awayTeam.teamTricode : g.homeTeam.teamTricode }));
  const all = [{ id: "old", at: "2026-04-04T00:30:00Z", atHome: false, opp: home === "ATL" ? "BOS" : "ATL" }, ...past];
  const log = {
    filters: [{ name: "season", value: "2027", options: [{ value: "2027" }] }],
    labels: ["AST"],
    events: Object.fromEntries(all.map((g) => [g.id, { id: g.id, gameDate: g.at, atVs: g.atHome ? "vs" : "@", gameResult: "W", score: "110-100", opponent: { abbreviation: g.opp } }])),
    seasonTypes: [{ displayName: "Regular Season", categories: [{ type: "event", events: all.map((g, i) => ({ eventId: g.id, stats: [String(7 + i)] })) }] }],
  };
  await page.route(/^https:\/\/site\.web\.api\.espn\.com\/.*\/gamelog/, (r) => r.fulfill({ json: log, headers: { "access-control-allow-origin": "*" } }));
  for (const site of ["https://hoopsjunkie.io/**", "https://www.nba.com/**"]) await context.route(site, (r) => r.fulfill({ contentType: "text/html", body: "ok" }));
  await ready(page);
  await openBoard(page);
  await slates(page, date);
  const squares = page.locator(POPUP).getByTestId("pick-square");
  const wordsOf = (g: { at: string; atHome: boolean; opp: string }) => `${new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "short", day: "numeric" }).format(Date.parse(g.at))} · ${g.atHome ? "vs" : "@"} ${g.opp}`;
  const want = ["https://www.nba.com/games?date=2026-04-03", ...own.map((g) => `https://hoopsjunkie.io/games/${g.gameDateEst.slice(0, 10)}/${g.awayTeam.teamTricode.toLowerCase()}-vs-${g.homeTeam.teamTricode.toLowerCase()}`)];
  const middle = async (l: Locator) => {
    const b = (await l.boundingBox())!;
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const openMenu = async (w: string) => {
    await page.mouse.move(960, 1000);
    await expect(page.locator(POPUP)).toHaveCount(0);
    await menuOf(page, w, a.gameId).hover();
    await expect(squares).toHaveCount(3);
  };
  // (dx: away from the page's side the Slate is at, which stops it)
  for (const [w, id, dx] of [[NBA, "shape:nba", -60], [MIX, "shape:mix", 60]] as const) {
    await expect(menuOf(page, w, a.gameId)).toHaveAttribute("data-gs-bets", "1", { timeout: 30_000 });
    await openMenu(w);
    expect(await squares.evaluateAll((els) => els.map((el) => (el as HTMLAnchorElement).href))).toEqual(want);
    expect(await squares.evaluateAll((els) => els.map((el) => el.title))).toEqual(all.map(wordsOf));
    for (const n of [0, 2]) {
      const at = await middle(squares.nth(n));
      await page.mouse.move(at.x, at.y, { steps: 6 });
      const [tab] = await Promise.all([context.waitForEvent("page"), page.mouse.click(at.x, at.y)]);
      await tab.waitForLoadState();
      expect(tab.url()).toBe(want[n]);
      await tab.close();
      await openMenu(w);
    }
    // a drag from a square: the widget goes with the pointer, the pop-up closes, nothing opens, one undo takes it back
    const place = () => page.evaluate((id) => { const e = (window as any).editor; const s = e.getShape(id); return { x: s.x as number, y: s.y as number, zoom: e.getZoomLevel() as number }; }, id);
    const pages = context.pages().length;
    const from = await middle(squares.nth(1));
    // an item whose edge is right under the square: it is neither resized nor moved
    await page.evaluate(({ x, y }) => { const e = (window as any).editor; const p = e.screenToPage({ x, y }); e.markHistoryStoppingPoint("under"); e.createShape({ id: "shape:under", type: "geo", x: p.x, y: p.y - 50, props: { w: 200, h: 100 } }); }, from);
    const under = () => page.evaluate(() => { const s = (window as any).editor.getShape("shape:under"); return [s.x, s.y, s.props.w, s.props.h]; });
    const wasUnder = await under();
    const before = await place();
    await page.mouse.move(from.x, from.y, { steps: 6 });
    await page.mouse.down();
    await page.mouse.move(from.x + dx, from.y + 40, { steps: 8 });
    await expect(page.locator(POPUP)).toHaveCount(0);
    await page.mouse.up();
    const after = await place();
    expect(after.x - before.x).toBeCloseTo(dx / before.zoom, 0);
    expect(after.y - before.y).toBeCloseTo(40 / before.zoom, 0);
    await page.waitForTimeout(500);
    expect(context.pages().length).toBe(pages);
    expect(await under()).toEqual(wasUnder);
    // let go: it stays there when the pointer moves on
    await page.mouse.move(from.x + 200, from.y + 200, { steps: 4 });
    expect(await place()).toEqual(after);
    await page.evaluate(() => void (window as any).editor.undo());
    expect(await place()).toEqual(before);
    await page.evaluate(() => void (window as any).editor.deleteShape("shape:under").selectNone());
  }
});

test("GT-78: a rollover in \"Your bets\" has its tag and a tint and starts with the piece on this game; a banked win says so; nothing is cut", async ({ page }, info) => {
  const { date, games } = await aNight(page);
  const name = (g: RawGame) => `${g.awayTeam.teamTricode} @ ${g.homeTeam.teamTricode}`;
  const [a, b] = games as [RawGame, RawGame];
  const card = (key: string, game: string, more: object) => ({ key, kind: "bet", title: key, game, odds: "1.90", stake: "R$ 100,00", money: "real", pill: { label: "Won", tone: "win" }, settled: true, net: 0, banked: false, label: "", lines: [], ...more });
  const piece = (text: string, game: string) => ({ text, game, situation: "live", odds: "1.50", stake: "R$ 100,00", pill: { label: "Won", tone: "win" }, actual: "" });
  const cards = [
    card("bet:one", name(b), { title: "Tatum 25+ pts" }),
    card("rollover:r", `${name(a)} · ${name(b)}`, { kind: "rollover", title: "Blazers ML + Coward 4 4q pts", pill: { label: "Open", tone: "pending" }, settled: false, banked: true, lines: [piece("Blazers ML", name(a)), piece("Coward 4 4q pts", name(b))] }),
  ];
  await standIn(page, { [date]: { ...answer(date, 0), cards, stamp: "banked" } as unknown as Answer });
  await ready(page);
  await openBoard(page);
  await slates(page, date);
  for (const w of [NBA, MIX]) {
    await expect(menuOf(page, w, b.gameId)).toHaveAttribute("data-gs-bets", "2");
    await page.mouse.move(960, 1000);
    await menuOf(page, w, b.gameId).hover();
    const lines = page.locator(POPUP).getByTestId("game-bet");
    await expect(lines).toHaveCount(2);
    expect((await lines.allInnerTexts()).map((t) => t.split(/\n+/))).toEqual([["Tatum 25+ pts", "1.90", "R$ 100,00", "Won"], ["ROLLOVER", "Coward 4 4q pts + Blazers ML", "1.90", "R$ 100,00", "Banked win"]]);
    await expect(lines.nth(0).getByTestId("game-bet-rollover")).toHaveCount(0);
    const tag = lines.nth(1).getByTestId("game-bet-rollover");
    expect(await tag.evaluate((el) => getComputedStyle(el).color)).toBe("rgb(125, 211, 252)");
    const fill = (l: Locator) => l.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(await fill(lines.nth(0))).toBe("rgba(0, 0, 0, 0)");
    expect(await fill(lines.nth(1))).toBe("rgba(56, 189, 248, 0.1)");
    expect(await lines.nth(1).locator(".gs-game-bet-result").evaluate((el) => getComputedStyle(el).color)).toBe("rgb(74, 222, 128)");
    expect(await lines.locator(".gs-game-bet-text").evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent))).toEqual([]);
    const box = (await page.locator(POPUP).boundingBox())!;
    expect(box.x >= 0 && box.x + box.width <= 1920, JSON.stringify(box)).toBe(true);
    await page.screenshot({ path: info.outputPath(`popup-${w === NBA ? "nba" : "mix"}.png`) });
  }
});

test("GT-134: this game's leg is bright and first, a leg that ended is dim with its result, one to come with its start; the right-click list too", async ({ page }, info) => {
  const { date, games } = await aNight(page);
  const name = (g: RawGame) => `${g.awayTeam.teamTricode} @ ${g.homeTeam.teamTricode}`;
  const [a, b] = games as [RawGame, RawGame];
  const leg = (text: string, g: RawGame, result: string) => ({ bet: text, text, game: name(g), gameIds: [g.gameId], day: date, result, odds: "1.50" });
  const card = (key: string, kind: string, title: string, legs: object[], more: object = {}) => ({ key, kind, title, game: `${name(a)} · ${name(b)}`, odds: "2.70", stake: "R$ 100,00", money: "real", pill: { label: "Open", tone: "pending" }, settled: false, net: 0, banked: false, label: "", lines: [], legs, ...more });
  const cards = [
    card("rollover:r", "rollover", "Shai 30 pts + Grizzlies ML", [leg("Shai 30 pts", a, "won"), leg("Grizzlies ML", b, "pending")]),
    card("rollover:l", "ladder", "Ladder ×2", [leg("Shai 30 pts", a, "won"), leg("Grizzlies ML", b, "pending")], { pill: { label: "Alive R$ 100,00", tone: "alive" }, ladder: { state: "alive", label: "Alive R$ 100,00", games: [{ game: name(a), result: "won", label: "Lives" }, { game: name(b), result: "pending", label: "Alive" }] } }),
  ];
  await standIn(page, { [date]: { ...answer(date, 0), cards, stamp: "legs" } as unknown as Answer });
  await ready(page);
  await openBoard(page);
  await slates(page, date);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(Date.parse(b.gameDateTimeUTC));
  const [bright, dim] = ["rgb(230, 232, 236)", "rgb(125, 134, 150)"];
  const on = { [b.gameId]: [["Grizzlies ML", bright], ["+ Shai 30 pts · won", dim]], [a.gameId]: [["Shai 30 pts", bright], [`+ Grizzlies ML · ${time}`, dim]] };
  for (const w of [NBA, MIX])
    for (const [id, legs] of Object.entries(on)) {
      await page.mouse.move(960, 1000);
      await expect(page.locator(POPUP)).toHaveCount(0);
      await menuOf(page, w, id).hover();
      const lines = page.locator(POPUP).getByTestId("game-bet");
      await expect(lines).toHaveCount(2);
      for (const i of [0, 1]) expect(await lines.nth(i).getByTestId("game-bet-leg").evaluateAll((els) => els.map((el) => [el.textContent, getComputedStyle(el).color]))).toEqual(legs);
      await expect(lines.nth(1).getByTestId("game-bet-ladder")).toHaveText("Ladder ×2");
      expect(await lines.locator(".gs-game-bet-legs > *").evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent)), "nothing is cut").toEqual([]);
      await page.screenshot({ path: info.outputPath(`legs-${w === NBA ? "nba" : "mix"}-${id}.png`) });
    }
  await page.mouse.move(960, 1000);
  await expect(page.locator(POPUP)).toHaveCount(0);
  await menuOf(page, NBA, b.gameId).click({ button: "right" });
  await expect(page.getByTestId("thing-bet-0")).toHaveText("Grizzlies ML + Shai 30 pts · won · 2.70 · R$ 100,00 ↗");
  await expect(page.getByTestId("thing-bet-1")).toHaveText("Ladder ×2: Grizzlies ML + Shai 30 pts · won · 2.70 · R$ 100,00 · Alive ↗");
  await expect(page.getByTestId("thing-bet-0").locator(".gw-pop-dim")).toHaveText("+ Shai 30 pts · won");
  await expect(page.getByTestId("thing-bet-0").locator(".gw-pop-dim")).toHaveCSS("color", dim);
});

test("GT-135: the picks planned on a game: \"+1\" on its button, muted, and their lines under its bets; a click opens the Planned tab; the right-click list too", async ({ page, context }, info) => {
  const { date, games } = await aNight(page);
  const [a, b, c] = games as [RawGame, RawGame, RawGame];
  const name = (g: RawGame) => `${g.awayTeam.teamTricode} @ ${g.homeTeam.teamTricode}`;
  const pick = (id: string, g: RawGame, more: object = {}) => ({ id, planned: true, text: `${id} ML`, game: name(g), gameIds: [g.gameId], odds: "", state: "waiting", place: `/bets?place=${id}`, ...more });
  const s = await standIn(page, { [date]: { ...answer(date, 0), cards: [{ ...answer(date, 1).cards[0]!, game: name(a) }], planned: [pick("Hawks", a, { odds: "1.80" }), pick("Suns", b)], stamp: "planned" } as unknown as Answer });
  await ready(page);
  await openBoard(page);
  await slates(page, date);
  const plus = (l: Locator) => l.evaluate((el) => [getComputedStyle(el, "::before").content, getComputedStyle(el, "::after").content, getComputedStyle(el, "::after").color]);
  const MUTED = "rgb(154, 163, 178)";
  for (const w of [NBA, MIX]) {
    await expect(menuOf(page, w, a.gameId)).toHaveAttribute("data-gs-planned", "+1");
    expect(await plus(menuOf(page, w, a.gameId))).toEqual(['"1"', '"+1"', MUTED]);
    expect(await plus(menuOf(page, w, b.gameId))).toEqual(["none", '"+1"', MUTED]);
    // only planned: not the green of a placed bet
    expect((await look(menuOf(page, w, a.gameId))).border).toBe(GREEN.border);
    expect((await look(menuOf(page, w, b.gameId))).border).toBe((await look(menuOf(page, w, c.gameId))).border);
    await expect(menuOf(page, w, c.gameId)).not.toHaveAttribute("data-gs-planned", /./);

    const lines = page.locator(POPUP).locator(".gs-game-bet");
    await page.mouse.move(960, 1000);
    await expect(page.locator(POPUP)).toHaveCount(0);
    await menuOf(page, w, b.gameId).hover();
    expect((await lines.allInnerTexts()).map((t) => t.split(/\n+/).filter(Boolean))).toEqual([["PLANNED", "Suns ML"]]);
    await page.mouse.move(960, 1000);
    await expect(page.locator(POPUP)).toHaveCount(0);
    await menuOf(page, w, a.gameId).hover();
    expect((await lines.allInnerTexts()).map((t) => t.split(/\n+/).filter(Boolean))).toEqual([["Bet 1", "1.50", "R$ 10,00"], ["PLANNED", "Hawks ML", "1.80"]]);
    await page.screenshot({ path: info.outputPath(`planned-${w === NBA ? "nba" : "mix"}.png`) });
    const to = (await lines.last().boundingBox())!;
    await page.mouse.move(to.x + 20, to.y + to.height / 2, { steps: 6 });
    const [tab] = await Promise.all([context.waitForEvent("page"), page.mouse.click(to.x + 20, to.y + to.height / 2)]);
    await tab.waitForLoadState();
    expect(new URL(tab.url()).pathname + new URL(tab.url()).search).toBe("/bets?tab=planned");
    await tab.close();
  }
  await page.mouse.move(960, 1000);
  await expect(page.locator(POPUP)).toHaveCount(0);
  await menuOf(page, NBA, a.gameId).click({ button: "right" });
  await expect(page.getByTestId("thing-planned-0")).toHaveText("Planned · Hawks ML · 1.80 ↗");
  await expect(page.getByTestId("thing-planned-0")).toHaveAttribute("href", "/bets?tab=planned");
  // the day's own answer has them: nothing more is asked
  expect(s.askedPlanned).toEqual([]);
});

test("GT-126, GT-136: a ladder in \"Your bets\" says \"Alive\" in blue while its bet on this game is to settle, \"Lives\" in green once that bet won, \"Dead\" in red, \"Cashed\" with its amount; another open bet says nothing; the right-click list too", async ({ page }) => {
  const { date, games } = await aNight(page);
  const a = games[0]!;
  const game = `${a.awayTeam.teamTricode} @ ${a.homeTeam.teamTricode}`;
  const card = (key: string, pill: object, more: object = {}) => ({ key, kind: "ladder", title: "Ladder ×2", game, odds: "3.43", stake: "H$ 3.495,04", money: "hypothetical", pill, settled: true, net: 0, banked: false, label: "", lines: [], ...more });
  const cards = [
    card("rollover:alive", { label: "Alive H$ 15.337,14", tone: "alive" }, { settled: false, ladder: { state: "alive", games: [{ game, result: "pending", label: "Alive" }] } }),
    card("rollover:lives", { label: "Alive H$ 15.337,14", tone: "alive" }, { settled: false, ladder: { state: "alive", games: [{ game, result: "won", label: "Lives" }] } }),
    card("rollover:dead", { label: "Dead", tone: "loss" }),
    card("rollover:cashed", { label: "Cashed H$ 850,00", tone: "win" }),
    card("bet:open", { label: "Pending", tone: "pending" }, { kind: "bet", title: "Tatum 25+ pts", settled: false }),
  ];
  await standIn(page, { [date]: { ...answer(date, 0), cards, stamp: "ladders" } as unknown as Answer });
  await ready(page);
  await openBoard(page);
  await slates(page, date);
  for (const w of [NBA, MIX]) {
    await expect(menuOf(page, w, a.gameId)).toHaveAttribute("data-gs-bets", "5");
    await page.mouse.move(960, 1000);
    await menuOf(page, w, a.gameId).hover();
    const lines = page.locator(POPUP).getByTestId("game-bet");
    await expect(lines).toHaveCount(5);
    const ends = await lines.evaluateAll((els) => els.map((el) => [...el.querySelectorAll(".gs-game-bet-result")].map((r) => `${r.textContent} ${getComputedStyle(r).color}`).join()));
    expect(ends).toEqual(["Alive rgb(96, 165, 250)", "Lives rgb(74, 222, 128)", "Dead rgb(248, 113, 113)", "Cashed H$ 850,00 rgb(74, 222, 128)", ""]);
    expect(await lines.locator(".gs-game-bet-text").evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent))).toEqual([]);
  }
  await page.mouse.move(960, 1000);
  await expect(page.locator(POPUP)).toHaveCount(0);
  await menuOf(page, NBA, a.gameId).click({ button: "right" });
  await expect(page.getByText("Ladder ×2 · 3.43 · H$ 3.495,04 · Alive")).toBeVisible();
  await expect(page.getByText("Ladder ×2 · 3.43 · H$ 3.495,04 · Lives")).toBeVisible();
  await expect(page.getByText("Ladder ×2 · 3.43 · H$ 3.495,04 · Dead")).toBeVisible();
});

test("GT-76: with 1, 2 and 2-digit numbers of bets, and planned picks (GT-135), the box covers nothing on any card and no logo moves; warm and very cold", async ({ page }) => {
  const { date, games } = await aNight(page);
  const s = await standIn(page);
  await ready(page);
  await coldEverywhere(page);
  const one = answer(date, 1).cards[0]!;
  // at noon three weeks before, no weather is known yet (the arrow); on the day, −20 °C everywhere (the "❄")
  for (const [icon, now] of [["", Date.parse(`${date}T15:00:00Z`) - 21 * 86_400_000], ["❄", Date.parse(`${date}T15:00:00Z`)]] as const) {
    if (icon) await page.clock.setFixedTime(now);
    else await page.clock.install({ time: now });
    let still: string[] | undefined;
    for (const [n, plans] of [[0, 0], [1, 0], [2, 0], [28, 0], [0, 1], [1, 1], [28, 2]] as const) {
      const cards = games.flatMap((g) => Array.from({ length: n }, (_, i) => ({ ...one, key: `${g.gameId}-${i}`, game: `${g.awayTeam.teamTricode} @ ${g.homeTeam.teamTricode}` })));
      const planned = games.flatMap((g) => Array.from({ length: plans }, (_, i) => ({ id: `${g.gameId}-p${i}`, planned: true, text: "Pick", game: `${g.awayTeam.teamTricode} @ ${g.homeTeam.teamTricode}`, gameIds: [g.gameId], odds: "", state: "waiting" })));
      s.days[date] = { ...answer(date, 0), cards, planned, stamp: `${icon}${n}+${plans}` } as unknown as Answer;
      if (!icon && !n && !plans) {
        await openBoard(page);
        await slates(page, date);
      } else {
        await page.reload();
        await page.waitForFunction(() => "editor" in window);
      }
      for (const w of [NBA, MIX]) {
        for (const g of games) {
          const menu = menuOf(page, w, g.gameId);
          await expect(menu).toHaveText(icon, { timeout: 30_000 });
          if (n) await expect(menu).toHaveAttribute("data-gs-bets", String(n));
          if (plans) await expect(menu).toHaveAttribute("data-gs-planned", `+${plans}`);
          if (!n && !plans) continue;
          expect.soft(await clear(menu), `${n} bets, ${plans} planned ${icon} on ${g.gameId}, ${w}`).toEqual([]);
          expect.soft((await look(menu)).fits).toBe(true);
        }
      }
      still ??= await logos(page);
      expect(await logos(page)).toEqual(still);
    }
  }
});

test("GT-76: a very cold game with bets: the number, then the ❄ in its own colour, in the green box", async ({ page }) => {
  const { date, games } = await aNight(page);
  const [a, b] = games as [RawGame, RawGame];
  const one = answer(date, 1).cards[0]!;
  await standIn(page, { [date]: { ...answer(date, 1), cards: [{ ...one, game: `${a.awayTeam.teamTricode} @ ${a.homeTeam.teamTricode}` }] } as unknown as Answer });
  await ready(page);
  await coldEverywhere(page);
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) }); // the weather is asked only for nights near today
  await openBoard(page);
  await slates(page, date);
  for (const w of [NBA, MIX]) {
    const menu = menuOf(page, w, a.gameId);
    await expect(menu).toHaveText("❄", { timeout: 30_000 });
    await expect(menu).toHaveAttribute("data-gs-bets", "1");
    expect(await look(menu)).toEqual({ ...GREEN, number: '"1"', arrow: "❄" });
    const colour = (l: Locator) => l.evaluate((el) => getComputedStyle(el).color);
    await expect(menuOf(page, w, b.gameId)).toHaveText("❄");
    expect(await colour(menu)).toBe(await colour(menuOf(page, w, b.gameId)));
    expect(await clear(menu)).toEqual([]);
  }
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
  await expect(cardsOf(page)).toHaveCount(2);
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
