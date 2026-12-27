import { bet, realBets } from "./betsReal";
import { answer, BET, standIn, widget, type Answer } from "./betsStandIn";
import { whiteboardSaved } from "./helpers";
import { DAY, GAME, GAME_DB, openGameBoard } from "./rostersStandIn";
import { expect, test, type Page } from "./test";

/**
 * GT-89: the Bets widget on a game's board (Knicks @ Cavaliers, 21 Dec 2026): only that game's bets, each with its Pre
 * and Post notes in full and how sure he was. GT-90: the notes are written there too. bettracker is a stand-in, but for the test that says the real (local) one.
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

test("GT-135: on a game board the picks planned on the game are in the bar's count and list, and under the Bets widget's bets; with no bet on it they stand alone", async ({ page }, info) => {
  const pick = (id: string, game: string, odds = "") => ({ id, planned: true, text: `${id} pick`, game, gameIds: [], odds, state: "waiting" });
  const planned = [pick("Mitchell", GAME_NAME, "1.80"), pick("Jokic", "Nuggets @ Bulls")];
  const s = await standIn(page, { [DAY]: { ...day(), planned } as Answer });
  await openGameBoard(page);
  await add(page);
  expect(await titles(page)).toEqual(["Cavs ML", "Hart over 9.5 reb"]);
  const lines = w(page).getByTestId("bets-planned-pick");
  await expect(lines).toHaveText(["PlannedMitchell pick1.80"]);
  await expect(lines).toHaveAttribute("href", "/bets?tab=planned");
  const [last, line] = [(await w(page).locator(BET).last().boundingBox())!, (await lines.boundingBox())!];
  expect(line.y).toBeGreaterThan(last.y + last.height);
  // the widget's box holds it all
  const [el, h] = await Promise.all([w(page).evaluate((e) => (e as HTMLElement).offsetHeight), page.evaluate(() => (window as any).editor.getCurrentPageShapes()[0].props)]);
  expect(Math.abs(h.h - el * h.scale)).toBeLessThan(1);
  const menu = page.locator(`[data-testid="game-bar-card"] [data-game-links="${GAME}"]`);
  await expect(menu).toHaveAttribute("data-gs-bets", "2");
  await expect(menu).toHaveAttribute("data-gs-planned", "+1");
  await page.screenshot({ path: info.outputPath("board.png") });
  await menu.hover();
  await expect(page.getByTestId("game-planned")).toHaveText(["PlannedMitchell pick1.80"]);
  await page.mouse.move(900, 900);

  // no bet on the game: the picks, and no "No bets on this game."
  s.days[DAY] = { ...answer(DAY, 0), planned, stamp: "planned only" } as unknown as Answer;
  await page.clock.fastForward(31_000);
  await w(page).getByTestId("bets-refresh").click();
  await expect(w(page).locator(BET)).toHaveCount(0);
  await expect(lines).toHaveCount(1);
  await expect(w(page).getByTestId("bets-message")).toHaveCount(0);
  await expect(menu).not.toHaveAttribute("data-gs-bets", /./);
  await expect(menu).toHaveAttribute("data-gs-planned", "+1");
});

test("GT-89: on a game board only the game's bets, the long Pre note whole, 3/5 at the row's end, Post after it; the choice off shows the day", async ({ page }) => {
  // still to be played, as on that afternoon: the real schedule has it as over since (then a Post note is offered at once)
  await page.route("**/calendar/data/schedule.json*", async (r) => {
    const res = await r.fetch();
    const raw = await res.json();
    for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId === GAME) g.gameStatus = 1;
    await r.fulfill({ response: res, json: raw });
  });
  const s = await standIn(page, { [DAY]: day() });
  await openGameBoard(page);
  await add(page);
  expect(await titles(page)).toEqual(["Cavs ML", "Hart over 9.5 reb"]);
  await expect(w(page).getByTestId("bets-title")).toHaveText(`Bets · ${GAME_NAME}`);
  await expect(w(page).getByTestId("bet-pre")).toHaveText([LONG, "Write why"]);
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
  const [pre, post] = [(await w(page).getByTestId("bet-pre").first().boundingBox())!, (await w(page).getByTestId("bet-post").boundingBox())!];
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
  } finally {
    await real.cleanUp();
  }
});

// ---- GT-90: writing the notes ----

type Put = { of: { kind: string; id: string }; slot: "pre" | "post"; text: string; stamp: string };
/** The stand-in's way in for a note, as bettracker's (its src/app/api/card-notes/route.ts); every save it was sent. */
async function saves(page: Page, s: Awaited<ReturnType<typeof standIn>>) {
  const got = { puts: [] as Put[], down: false, hold: null as Promise<void> | null };
  await page.context().route("**/bets/api/card-notes", async (route) => {
    const p = route.request().postDataJSON() as Put;
    expect(route.request().method()).toBe("PUT");
    expect(Object.keys(p).sort()).toEqual(["of", "slot", "stamp", "text"]);
    got.puts.push(p);
    await got.hold;
    if (got.down) return route.abort("connectionrefused");
    const a = s.days[DAY] as any;
    const n = a.cards.find((c: any) => c.notes.of.id === p.of.id).notes;
    if (n[p.slot].stamp !== p.stamp) return route.fulfill({ status: 409, json: { error: "changed", note: n[p.slot] } });
    n[p.slot] = note(p.text);
    a.stamp += "!";
    return route.fulfill({ json: { note: n[p.slot] } });
  });
  return got;
}
const bet3 = (page: Page) => w(page).locator('[data-key="bet:3"]');
const inTracker = (s: Awaited<ReturnType<typeof standIn>>, id: string) => (s.days[DAY] as any).cards.find((c: any) => c.key === id).notes;
/** The game to come, or over, in the schedule. */
async function schedule(page: Page) {
  const raw = await (await page.request.get("/calendar/data/schedule.json")).json();
  const game = raw.leagueSchedule.gameDates.flatMap((d: any) => d.games).find((g: any) => g.gameId === GAME);
  const set = (final: boolean) => {
    Object.assign(game, { gameStatus: final ? 3 : 1, gameStatusText: final ? "Final" : "7:00 pm ET" });
    game.awayTeam.score = final ? 100 : 0;
    game.homeTeam.score = final ? 107 : 0;
  };
  set(false);
  await page.context().route("**/calendar/data/schedule.json**", (r) => r.fulfill({ json: raw }));
  return set;
}
const tabBack = (page: Page) => page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));

test("GT-90: a Pre note is written in place and saved in bettracker; after the game the Post one; a reload keeps them; Live is never there", async ({ page }) => {
  const s = await standIn(page, { [DAY]: day() });
  const put = await saves(page, s);
  const final = await schedule(page);
  await openGameBoard(page);
  await add(page);
  await page.mouse.click(150, 800);
  await expect(w(page).getByTestId("bet-post")).toHaveCount(0);
  await bet3(page).getByTestId("bet-pre-write").click();
  await expect(bet3(page).getByTestId("bet-pre-field")).toBeFocused();
  await page.keyboard.type("Hart plays 38 minutes.");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Robinson is out, rebounds are free.");
  await page.keyboard.press("Enter");
  expect(put.puts, "nothing is sent while he types").toEqual([]);
  await page.keyboard.press("Enter"); // on an empty line
  await expect(bet3(page).getByTestId("bet-pre-field")).toHaveCount(0);
  const text = "Hart plays 38 minutes.\nRobinson is out, rebounds are free.";
  await expect.poll(() => put.puts).toEqual([{ of: { kind: "bet", id: "3" }, slot: "pre", text, stamp: "stamp of " }]);
  await expect(bet3(page).getByTestId("bet-pre-write")).toHaveText(text);
  await expect(w(page).getByTestId("bet-note-trouble")).toHaveCount(0);
  // an edit right after goes over the note just saved; a click away saves; one opened and left alone sends nothing
  await bet3(page).getByTestId("bet-pre-write").click();
  await page.keyboard.type(" Yes.");
  await w(page).locator('[data-key="bet:1"]').getByTestId("bet-pre-write").click();
  await expect.poll(() => inTracker(s, "bet:3").pre.text).toBe(`${text} Yes.`);
  await expect(w(page).locator('[data-key="bet:1"]').getByTestId("bet-pre-field"), "the other note stays open while the first is saved").toBeFocused();
  await page.mouse.click(150, 800);
  await page.waitForTimeout(300);
  expect(put.puts).toHaveLength(2);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("gauntlet:bet-note:")))).toEqual([]);

  final(true);
  await whiteboardSaved(page, GAME_DB);
  await page.reload();
  await expect(bet3(page).getByTestId("bet-pre-write")).toHaveText(`${text} Yes.`, { timeout: 20_000 });
  await expect(bet3(page).getByTestId("bet-post-write")).toHaveText("Write what happened", { timeout: 30_000 });
  await bet3(page).getByTestId("bet-post-write").click();
  await page.keyboard.type("He had 14.");
  await page.mouse.click(150, 800);
  await expect(bet3(page).getByTestId("bet-post-write")).toHaveText("After He had 14.");
  await expect.poll(() => inTracker(s, "bet:3").post.text).toBe("He had 14.");
  expect(put.puts.every((p) => p.slot === "pre" || p.slot === "post")).toBe(true);
  await expect(w(page)).not.toContainText("Live");
});

test("GT-90: bettracker down: the words stay, it says so, and they are saved when the tab comes back, also after a reload in the middle of typing", async ({ page }) => {
  const s = await standIn(page, { [DAY]: day() });
  const put = await saves(page, s);
  await openGameBoard(page);
  await add(page);
  await page.mouse.click(150, 800);
  put.down = true;
  await bet3(page).getByTestId("bet-pre-write").click();
  await page.keyboard.type("Hart plays a lot.");
  await page.mouse.click(150, 800);
  await expect(bet3(page).getByTestId("bet-note-trouble")).toHaveText("Not saved in bettracker yet. Trying again.");
  await expect(bet3(page).getByTestId("bet-pre-write")).toHaveText("Hart plays a lot.");
  put.down = false;
  await tabBack(page);
  await expect(bet3(page).getByTestId("bet-note-trouble")).toHaveCount(0);
  await expect.poll(() => inTracker(s, "bet:3").pre.text).toBe("Hart plays a lot.");

  await whiteboardSaved(page, GAME_DB);
  await bet3(page).getByTestId("bet-pre-write").click();
  await page.keyboard.type(" Always.");
  await page.reload();
  await expect.poll(() => inTracker(s, "bet:3").pre.text, { timeout: 30_000 }).toBe("Hart plays a lot. Always.");
  await expect(bet3(page).getByTestId("bet-pre-write")).toHaveText("Hart plays a lot. Always.");
});

test("GT-90: the note was changed in bettracker meanwhile: its text shows, with a line that says so and what was typed here", async ({ page }) => {
  const s = await standIn(page, { [DAY]: day() });
  const put = await saves(page, s);
  await openGameBoard(page);
  await add(page);
  await page.mouse.click(150, 800);
  inTracker(s, "bet:3").pre = note("written in bettracker");
  await bet3(page).getByTestId("bet-pre-write").click();
  await page.keyboard.type("written here");
  await page.mouse.click(150, 800);
  await expect(bet3(page).getByTestId("bet-pre-write")).toHaveText("written in bettracker");
  await expect(bet3(page).getByTestId("bet-note-trouble")).toContainText("This note was changed in bettracker.");
  await expect(bet3(page).getByTestId("bet-note-mine")).toHaveText("You wrote: written here");
  expect(inTracker(s, "bet:3").pre.text).toBe("written in bettracker");
  // both put together, over bettracker's: his own words stay in view while he types
  await bet3(page).getByTestId("bet-pre-write").click();
  await page.keyboard.type(", and here");
  await expect(bet3(page).getByTestId("bet-note-mine")).toHaveText("You wrote: written here");
  await page.mouse.click(150, 800);
  await expect.poll(() => inTracker(s, "bet:3").pre.text).toBe("written in bettracker, and here");
  await expect(bet3(page).getByTestId("bet-note-mine")).toHaveCount(0);
  expect(put.puts).toHaveLength(2);
  // OK takes the line away
  inTracker(s, "bet:3").pre = note("again");
  await bet3(page).getByTestId("bet-pre-write").click();
  await page.keyboard.type("!");
  await page.mouse.click(150, 800);
  await bet3(page).getByTestId("bet-note-ok").click();
  await expect(bet3(page).getByTestId("bet-note-trouble")).toHaveCount(0);
  await expect(bet3(page).getByTestId("bet-pre-write")).toHaveText("again");
});

test("GT-90: opened again while the last save is on its way: the words typed once it has landed are saved too", async ({ page }) => {
  const s = await standIn(page, { [DAY]: day() });
  const put = await saves(page, s);
  await openGameBoard(page);
  await add(page);
  await page.mouse.click(150, 800);
  let land!: () => void;
  put.hold = new Promise((r) => (land = r));
  const pre = bet3(page).getByTestId("bet-pre-write");
  await pre.click();
  await page.keyboard.type("one");
  await page.mouse.click(150, 800);
  await expect.poll(() => put.puts.length).toBe(1);
  await pre.click();
  await expect(bet3(page).getByTestId("bet-pre-field")).toHaveValue("one");
  land();
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("gauntlet:bet-note:")))).toEqual([]);
  await page.keyboard.type(" two");
  await page.mouse.click(150, 800);
  await expect.poll(() => inTracker(s, "bet:3").pre.text).toBe("one two");
  await expect(bet3(page).getByTestId("bet-note-trouble")).toHaveCount(0);
  await expect(pre).toHaveText("one two");
});

test("GT-90: with the real bettracker: a note written on the board is the bet's own there", async ({ page }) => {
  const real = await realBets(page);
  try {
    const [id] = await real.make([bet(DAY, "Cavs ML", { legs: [{ game: GAME_NAME, selection: "Cavs ML", odds: 2, result: "pending" }], preAnalysis: "first why", liveAnalysis: "live words" })]);
    await openGameBoard(page);
    await add(page);
    await page.mouse.click(150, 800);
    // this run's own bet: the same test may be running beside it
    const mine = w(page).locator(`[data-key="bet:${id}"]`);
    const pre = mine.getByTestId("bet-pre-write");
    await expect(pre).toHaveText("first why", { timeout: 20_000 });
    for (const more of [" two", " three"]) {
      await pre.click();
      await page.keyboard.type(more);
      await page.mouse.click(150, 800);
    }
    const there = async () => ((await (await page.request.get(`/bets/api/cards?date=${DAY}&money=both`)).json()).cards as any[]).find((c) => c.key === `bet:${id}`)?.notes.pre.text;
    await expect.poll(there).toBe("first why two three");
    await expect(mine.getByTestId("bet-note-trouble")).toHaveCount(0);
    await expect(w(page)).not.toContainText("live words");
  } finally {
    await real.cleanUp();
  }
});
