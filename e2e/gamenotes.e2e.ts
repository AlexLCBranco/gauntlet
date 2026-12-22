import { bet, realBets } from "./betsReal";
import { answer, BET, standIn, widget, type Answer } from "./betsStandIn";
import { whiteboardSaved } from "./helpers";
import { DAY, GAME_DB, openGameBoard } from "./rostersStandIn";
import { expect, test, type Page } from "./test";

/**
 * GT-89: the Bets widget on a game's board (Knicks @ Cavaliers, 21 Dec 2026): only that game's bets, each with its Pre
 * and Post notes in full and how sure he was. bettracker is a stand-in, but for the test that says the real (local) one.
 */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const GAME_NAME = "Knicks @ Cavaliers";
const LONG = "Knicks without Brunson can not make 2s. The Cavs had two days off and play at home, and Mitchell makes his 3s here. ".repeat(6).trim();
const note = (text: string) => ({ text, stamp: `stamp of ${text}` });
/** Three bets: two on the game (one written with short names), one on another game. */
function day(more: { post?: string } = {}): Answer {
  const a = answer(DAY, 3, "Bet", `three-${more.post ?? ""}`) as Answer & { cards: any[] };
  Object.assign(a.cards[0], { key: "bet:1", title: "Cavs ML", game: GAME_NAME, confidence: 3, notes: { of: { kind: "bet", id: "1" }, pre: note(LONG), post: note(more.post ?? "") } });
  Object.assign(a.cards[1], { key: "bet:2", title: "Jokic 10+ ast", game: "Nuggets @ Bulls", confidence: 5, notes: { of: { kind: "bet", id: "2" }, pre: note("other game"), post: note("") } });
  Object.assign(a.cards[2], { key: "bet:3", title: "Hart over 9.5 reb", game: "NYK vs Cavs", confidence: null, notes: { of: { kind: "bet", id: "3" }, pre: note(""), post: note("") } });
  return a;
}
const w = (page: Page) => page.getByTestId("bets-widget");
const titles = (page: Page) => w(page).locator(BET).locator("b").allTextContents();
async function add(page: Page) {
  await page.keyboard.press("g");
  await expect(w(page)).toHaveAttribute("data-state", /ready|empty/, { timeout: 20_000 });
}
/** Nothing in it is cut or scrolls. */
const cut = (page: Page) => w(page).evaluate((el) => [...el.querySelectorAll(".gb-game, .gb-game :is(.gb-notes, .gb-note, .gb-one)")].filter((x) => x.scrollHeight > x.clientHeight + 1 || /auto|scroll/.test(getComputedStyle(x).overflowY)).map((x) => x.className));

test("GT-89: on a game board only the game's bets, the long Pre note whole, 3/5 at the row's end, Post after it; the choice off shows the day", async ({ page }) => {
  const s = await standIn(page, { [DAY]: day() });
  await openGameBoard(page);
  await add(page);
  expect(await titles(page)).toEqual(["Cavs ML", "Hart over 9.5 reb"]);
  await expect(w(page).getByTestId("bets-title")).toHaveText(`Bets · ${GAME_NAME}`);
  await expect(w(page).getByTestId("bet-pre")).toHaveText([LONG]);
  await expect(w(page).getByTestId("bet-post")).toHaveCount(0);
  expect(await cut(page)).toEqual([]);
  // the box on the page is as tall as it all
  const [el, h] = await Promise.all([w(page).evaluate((e) => (e as HTMLElement).offsetHeight), page.evaluate(() => (window as any).editor.getCurrentPageShapes()[0].props)]);
  expect(Math.abs(h.h - el * h.scale)).toBeLessThan(1);
  // "3/5" right of its row, level with it; the bet with none has none
  await expect(w(page).getByTestId("bet-sure")).toHaveText(["3/5"]);
  const [row, sure] = [(await w(page).locator(BET).first().boundingBox())!, (await w(page).getByTestId("bet-sure").boundingBox())!];
  expect(sure.x).toBeGreaterThanOrEqual(row.x + row.width);
  expect(Math.abs(sure.y + sure.height / 2 - row.y - row.height / 2)).toBeLessThan(3);

  // after the game
  s.days[DAY] = day({ post: "Mitchell had 40." });
  await page.clock.fastForward(31_000);
  await w(page).getByTestId("bets-refresh").click();
  await expect(w(page).getByTestId("bet-post")).toHaveText(["After Mitchell had 40."]);
  const [pre, post] = [(await w(page).getByTestId("bet-pre").boundingBox())!, (await w(page).getByTestId("bet-post").boundingBox())!];
  expect(post.y).toBeGreaterThanOrEqual(pre.y + pre.height);

  // the choice, in the widget's bar: off = every bet of the day, as on the whiteboard; one undo step; kept
  await page.mouse.click(150, 800);
  await w(page).click({ position: { x: 5, y: 5 } });
  const choice = page.getByTestId("bets-only");
  await expect(choice).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("slate-next")).toHaveCount(0);
  const lit = await choice.evaluate((e) => getComputedStyle(e).backgroundColor);
  await choice.click();
  await page.mouse.move(150, 800);
  await expect.poll(() => choice.evaluate((e) => getComputedStyle(e).backgroundColor), "lit only while it is on").not.toBe(lit);
  await expect.poll(() => titles(page)).toEqual(["Cavs ML", "Jokic 10+ ast", "Hart over 9.5 reb"]);
  await expect(w(page).getByTestId("bet-notes")).toHaveCount(0);
  await expect(page.getByTestId("slate-next")).toHaveCount(1);
  await page.keyboard.press("Control+z");
  await expect.poll(() => titles(page)).toEqual(["Cavs ML", "Hart over 9.5 reb"]);
  await whiteboardSaved(page, GAME_DB);
  await page.reload();
  await expect(w(page).getByTestId("bet-post")).toHaveText(["After Mitchell had 40."], { timeout: 20_000 });
  expect(await titles(page)).toEqual(["Cavs ML", "Hart over 9.5 reb"]);
});

test("GT-89: a game with no bets says so; on the whiteboard a Bets widget is as before, with no such choice", async ({ page }) => {
  const s = await standIn(page, { [DAY]: answer(DAY, 2) });
  await openGameBoard(page);
  await add(page);
  await expect(w(page).getByTestId("bets-message")).toHaveText("No bets on this game.");
  delete s.days[DAY];
  await page.clock.fastForward(31_000);
  await w(page).getByTestId("bets-refresh").click();
  await expect(w(page)).toHaveAttribute("data-state", "empty");
  await expect(w(page).getByTestId("bets-message")).toHaveText("No bets on this game.");

  s.days[DAY] = day();
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await page.evaluate((date) => void (window as any).editor.createShape({ id: "shape:bets", type: "bets-day", x: 200, y: 150, props: { date } }), DAY);
  await expect(widget(page)).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
  expect(await titles(page)).toEqual(["Cavs ML", "Jokic 10+ ast", "Hart over 9.5 reb"]);
  await expect(w(page).getByTestId("bet-notes")).toHaveCount(0);
  await expect(w(page).getByTestId("bet-sure")).toHaveCount(0);
  await page.evaluate(() => void (window as any).editor.select("shape:bets"));
  await expect(page.getByTestId("bets-layout")).toBeVisible();
  await expect(page.getByTestId("bets-only")).toHaveCount(0);
});

test("GT-89: with the real bettracker: a bet's note and confidence, and a rollover's piece on this game", async ({ page }) => {
  const real = await realBets(page);
  const legs = (game: string, selection: string) => [{ game, selection, odds: 2, result: "pending" }];
  try {
    await real.make([
      bet(DAY, "Cavs ML", { legs: legs(GAME_NAME, "Cavs ML"), preAnalysis: LONG, confidence: 4 }),
      bet(DAY, "Jokic 10+ ast", { legs: legs("Nuggets @ Bulls", "Jokic 10+ ast"), preAnalysis: "other game" }),
      bet(DAY, "Hart 9+ reb", { legs: legs(GAME_NAME, "Hart 9+ reb"), rolloverId: "e2e-gt89", preAnalysis: "Hart plays 38 minutes", confidence: 2 }),
    ]);
    await openGameBoard(page);
    await add(page);
    await expect(w(page).getByTestId("game-bet")).toHaveCount(2, { timeout: 20_000 });
    await expect(w(page).getByTestId("bet-pre").filter({ hasText: LONG })).toHaveCount(1);
    await expect(w(page).getByTestId("bet-pre").filter({ hasText: "Hart plays 38 minutes" })).toHaveCount(1);
    await expect(w(page)).not.toContainText("Jokic");
    await expect(w(page).getByTestId("bet-sure")).toHaveCount(2);
    expect(await cut(page)).toEqual([]);
    // each 3/5 is level with a row of the real kit, right of it
    for (const m of await w(page).getByTestId("bet-sure").all()) {
      const b = (await m.boundingBox())!;
      const rows = await Promise.all((await w(page).getByTestId("bet-row").all()).map((r) => r.boundingBox()));
      expect(rows.some((r) => Math.abs(r!.y + r!.height / 2 - b.y - b.height / 2) < 3 && b.x >= r!.x + r!.width - 1)).toBe(true);
    }
    await page.screenshot({ path: "test-results/gamenotes.png" });
  } finally {
    await real.cleanUp();
  }
});
