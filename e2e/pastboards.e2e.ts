import { readFile } from "node:fs/promises";

import { box, whiteboardSaved } from "./helpers";
import { addOnGameBoard, DAY, feed, GAME, GAME_DB, line, openGameBoard, w } from "./rostersStandIn";
import { expect, sendBypass, test, type Page } from "./test";

/**
 * GT-87: "Past boards" in a game board's bar (src/games/PastBoards.tsx), and the fact sheet the board keeps of its game
 * once that is over (src/games/factSheetLive.ts). The game is the real Knicks @ Cavaliers of 21 Dec 2026; the teams met
 * on 7, 11 and 25 Nov before it (Hoop Rotations' saved copy). Odds are a stand-in.
 */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const AFTER = new Date("2026-12-22T18:00:00Z");
const list = (page: Page) => page.getByTestId("past-boards-list");
const lines = (page: Page, group: string) => list(page).getByTestId(group).locator("a, span").allTextContents();

async function odds(page: Page) {
  await page.context().route("**/calendar/api/odds**", (r) =>
    r.fulfill({ json: { date: new URL(r.request().url()).searchParams.get("date"), games: { "NYK@CLE": { away: 2.15, home: 1.72, provider: "Test" } }, finals: {}, live: false } }),
  );
}
/** More boards in the list, and that day's page in Saved boards for 11 Nov. */
async function past(page: Page) {
  await page.evaluate(() => {
    const all = JSON.parse(localStorage.getItem("gauntlet:game-boards")!);
    all["0022600191"] = { away: "Cavaliers", home: "Knicks", day: "2026-11-07", made: 2 };
    all["0022600300"] = { away: "Heat", home: "Knicks", day: "2026-12-01", made: 3 };
    all["0022600301"] = { away: "Cavaliers", home: "Bulls", day: "2026-12-02", made: 4 };
    all["0022600500"] = { away: "Knicks", home: "Bulls", day: "2026-12-28", made: 5 };
    localStorage.setItem("gauntlet:game-boards", JSON.stringify(all));
    localStorage.setItem("gauntlet:library", JSON.stringify({ folder: "x", pages: { "page:old": { file: "old.json", savedAt: "2026-11-12T00:00:00Z", print: "p", checked: true, day: "2026-11-11" } } }));
  });
  await page.reload();
}

test("GT-87: Past boards lists the teams' earlier games, then each team's other boards; asked only on the click; a click opens the board", async ({ page }) => {
  const f = await feed(page);
  await odds(page);
  await openGameBoard(page);
  await past(page);
  const button = page.getByTestId("past-boards");
  await expect(button).toBeVisible({ timeout: 30_000 });
  // in the bar, whole, over nothing
  const [b, both, bar] = [await box(button), await box(page.getByTestId("game-bar-both")), await box(page.getByTestId("game-strip"))];
  expect(b.x).toBeGreaterThanOrEqual(both.x + both.width);
  expect(b.x + b.width).toBeLessThanOrEqual(1600);
  expect([b.y >= 0, b.y + b.height <= bar.height, bar.height]).toEqual([true, true, 72]);
  expect(f.asked).toEqual([]);

  await button.click();
  await expect(list(page).getByTestId("past-between")).toBeVisible();
  expect(await lines(page, "past-between")).toEqual(["25 Nov · no board", "11 Nov · that day's page", "7 Nov · Cavaliers @ Knicks"]);
  expect(await lines(page, "past-away")).toEqual(["1 Dec · Heat @ Knicks"]);
  expect(await lines(page, "past-home")).toEqual(["2 Dec · Cavaliers @ Bulls"]);
  await expect(list(page).locator("section > p")).toHaveText(["These two teams this season", "Other games of the Knicks", "Other games of the Cavaliers"]);
  await expect(list(page).locator('[data-day="2026-11-11"]')).toHaveAttribute("href", "/?date=2026-11-11");
  expect(f.asked).toEqual(["NYK"]);
  const l = await box(list(page));
  expect(l.x >= 0 && l.x + l.width <= 1600 && l.y >= b.y + b.height && l.y + l.height <= 1000).toBe(true);

  await page.keyboard.press("Escape");
  await expect(list(page)).toHaveCount(0);
  await button.click();
  await Promise.all([page.waitForURL("**/?game=0022600191"), list(page).locator('[data-game="0022600191"]').click()]);
  await expect(page.getByTestId("game-strip-title")).toHaveText("Cavaliers @ Knicks");
});

test("GT-87: no past boards: it says so, with the days the teams met; Hoop Rotations down: plain words and Try again", async ({ page }) => {
  const f = await feed(page);
  await odds(page);
  f.down = true;
  await openGameBoard(page);
  await page.getByTestId("past-boards").click({ timeout: 30_000 });
  await expect(list(page).getByTestId("past-boards-trouble")).toContainText("Hoop Rotations did not answer.");
  f.down = false;
  await page.clock.fastForward(31_000);
  await list(page).getByRole("button", { name: "Try again" }).click();
  await expect(list(page).getByTestId("past-boards-none")).toHaveText("No past boards yet.");
  expect(await lines(page, "past-between")).toEqual(["25 Nov · no board", "11 Nov · no board", "7 Nov · no board"]);
});

const facts = (page: Page) => page.evaluate(() => (window as any).editor.getDocumentSettings().meta.facts ?? null);
/** The fact sheet as saved in the board's own database. */
const savedFacts = (page: Page) =>
  page.evaluate(async (name) => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const o = indexedDB.open(name);
      o.onsuccess = () => res(o.result);
      o.onerror = () => rej(o.error);
    });
    const doc = await new Promise<any>((res) => (db.transaction("records").objectStore("records").get("document:document").onsuccess = (e) => res((e.target as IDBRequest).result)));
    db.close();
    return doc?.meta?.facts ?? null;
  }, GAME_DB);

test("GT-87: the fact sheet is written once the game is over, never again, and comes back with a backup", async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000);
  await feed(page);
  await odds(page);
  // the schedule: this game to come, then final
  const raw = await (await page.request.get("/calendar/data/schedule.json")).json();
  const game = raw.leagueSchedule.gameDates.flatMap((d: any) => d.games).find((g: any) => g.gameId === GAME);
  const set = (final: boolean) => {
    Object.assign(game, { gameStatus: final ? 3 : 1, gameStatusText: final ? "Final" : "7:00 pm ET" });
    game.awayTeam.score = final ? 100 : 0;
    game.homeTeam.score = final ? 107 : 0;
  };
  set(false);
  await page.context().route("**/calendar/data/schedule.json**", (r) => r.fulfill({ json: raw }));

  await addOnGameBoard(page);
  await line(page, "Hart").getByTestId("rosters-status").click();
  await expect.poll(async () => page.evaluate(() => (window as any).editor.getCurrentPageShapes().find((s: any) => s.type === "rosters").props.kept?.away.find((l: any) => l.name === "Hart").status)).toBe("questionable");
  await page.waitForTimeout(500);
  expect(await facts(page), "nothing before the game is over").toBeNull();
  await whiteboardSaved(page, GAME_DB);

  set(true);
  await page.clock.setSystemTime(AFTER);
  await page.reload();
  await expect(w(page)).toHaveAttribute("data-state", "kept", { timeout: 20_000 });
  await expect.poll(() => facts(page), { timeout: 20_000 }).not.toBeNull();
  const sheet = await facts(page);
  expect(sheet).toMatchObject({
    v: 1,
    game: GAME,
    day: DAY,
    away: { tri: "NYK", name: "Knicks", score: 100, odds: 2.15 },
    home: { tri: "CLE", name: "Cavaliers", score: 107, odds: 1.72 },
    roster: { late: false },
  });
  expect(sheet.away.players.map((p: any) => [p.full, p.status, p.mine]).sort()).toEqual([["Jalen Brunson", "out", false], ["Josh Hart", "questionable", true]]);
  expect(sheet.home.players.map((p: any) => [p.full, p.status, p.mine])).toEqual([["Evan Mobley", "questionable", false]]);
  // the rest marks are the ones the bar shows
  const chips = await page.evaluate(() => ["away", "home"].map((s) => document.querySelectorAll(`.gs-bar-card .ck-slate-row[data-side="${s}"] :is(.ck-fx-b2b, .ck-fx-chip, .ck-fx-rest)`).length));
  expect([sheet.away.rest.length, sheet.home.rest.length]).toEqual(chips);
  expect(chips[0]! + chips[1]!, "a game with a rest mark").toBeGreaterThan(0);
  // no undo step
  expect(await page.evaluate(() => (window as any).editor.getCanUndo())).toBe(false);
  await whiteboardSaved(page, GAME_DB);
  expect(await savedFacts(page)).toEqual(sheet);

  // opened again with another score: as it was
  game.awayTeam.score = 1;
  await page.clock.setSystemTime(new Date(AFTER.getTime() + 86_400_000));
  await page.reload();
  await expect(page.getByTestId("game-bar-card")).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
  await page.waitForTimeout(1000);
  expect(await facts(page)).toEqual(sheet);

  // a backup, restored in an empty browser
  await page.goto("/backup/");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a backup" }).click()]);
  const text = await readFile((await download.path())!, "utf-8");
  const empty = await browser.newContext();
  await sendBypass(empty, baseURL);
  const fresh = await empty.newPage();
  await fresh.goto("/backup/");
  await fresh.getByLabel("Backup file").setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(text) });
  const dialog = fresh.getByRole("dialog", { name: "Replace what's here with this backup?" });
  await Promise.all([fresh.waitForEvent("download"), dialog.getByRole("button", { name: "Replace with this backup" }).click()]);
  await expect(fresh.getByRole("status")).toContainText("Restored", { timeout: 30_000 });
  expect(await savedFacts(fresh)).toEqual(sheet);
  await empty.close();
});
