import { bet, realBets } from "./betsReal";
import { boardLadder, openBoard, standIn, type StandIn } from "./betsStandIn";
import { whiteboardSaved } from "./helpers";
import { useTestFolder } from "./savedDays";
import { expect, test, type Locator, type Page } from "./test";

/**
 * GT-137: a board for one ladder (src/games/LadderBar.tsx, ladderBoards.ts), at `/?ladder=<id>`: a bar with the ladder on
 * top and pages of its own under it. bettracker is a stand-in, but for the last test. Fresh browser profile.
 */
test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1600, height: 1000 } });

const bar = (page: Page) => page.getByTestId("ladder-bar");
const widget = (page: Page) => page.getByTestId("ladder-widget");
const put = (page: Page, id = "l1") => page.evaluate((id) => void (window as any).editor.createShape({ id: `shape:${id}`, type: "bets-ladder", x: 300, y: 200, props: { ladder: id, name: "To 20k" } }), id);
const onBoard = async (page: Page, id = "l1") => {
  await page.waitForURL(`**/?ladder=${id}`);
  await page.waitForFunction(() => "editor" in window);
  await expect(bar(page).getByTestId("ladder-bar-pill")).toBeVisible({ timeout: 20_000 });
};
/** The board made by a click on the small page its address opens. */
async function make(page: Page, id = "l1") {
  await page.goto(`/?ladder=${id}`);
  await page.getByTestId("new-ladder-board-make").click();
  await onBoard(page, id);
}
const DB = "TLDRAW_DOCUMENT_v2gauntlet-ladder-l1";
const boards = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("gauntlet:ladder-boards") ?? "{}"));
const readonly = (page: Page) => page.evaluate(() => (window as any).editor.getIsReadonly() as boolean);
const box = (page: Page) => page.evaluate(() => void (window as any).editor.createShape({ id: "shape:mine", type: "geo", x: 700, y: 700, props: { w: 50, h: 50 } }));
const has = (page: Page) => page.evaluate(() => !!(window as any).editor.getShape("shape:mine"));
const alive = (s: StandIn) => (s.ladders = { l1: boardLadder("l1", "To 20k", ["won", "pending"]) });

test("the Ladder widget's Board button opens the ladder's own board: the bar's words and links, one request, no Board button for this ladder there; the whiteboard is untouched", async ({ page }, info) => {
  const s = await standIn(page);
  alive(s);
  await openBoard(page);
  await put(page);
  await expect(widget(page).getByTestId("ladder-row")).toHaveCount(2);
  await page.evaluate(() => void (window as any).editor.selectNone());
  await whiteboardSaved(page);
  const main = () => page.evaluate(() => (window as any).editor.getCurrentPageShapes().map((x: any) => x.id));
  const before = await main();
  s.askedLadders.length = 0;
  await widget(page).getByTestId("ladder-board-button").click();
  await onBoard(page);
  expect(await boards(page)).toMatchObject({ l1: { name: "To 20k" } });
  await expect(bar(page).getByTestId("ladder-bar-name")).toHaveText("To 20k");
  await expect(bar(page).getByTestId("ladder-bar-pill")).toHaveText("Alive R$ 40,00");
  await expect(bar(page).getByTestId("ladder-bar-pill")).toHaveCSS("color", "rgb(96, 165, 250)");
  await expect(bar(page).getByTestId("ladder-bar-rung")).toHaveText("On rung 2");
  await expect(bar(page).getByTestId("ladder-bar-goal")).toHaveText("Goal: R$ 40,00 of R$ 200,00 · 20%");
  await expect(bar(page).getByTestId("ladder-bar-from")).toHaveText("AD or Trae dutch · both won");
  await expect(bar(page).getByTestId("ladder-bar-from")).toHaveAttribute("href", "/bets?sel=dutch%3Aad");
  await expect(bar(page).getByTestId("ladder-bar-ladders")).toHaveAttribute("href", "/bets/ladders?sel=rollover%3Al1");
  await expect(bar(page).getByTestId("ladder-bar-bets")).toHaveAttribute("href", "/bets?sel=rollover%3Al1");
  expect((await bar(page).boundingBox())!.height).toBe(72);
  await expect(page).toHaveTitle("Gauntlet · To 20k · Ladder");
  await expect(page.getByTestId("page-day")).toHaveCount(0);

  // the same ladder's widget here: no second request, and no Board button (another ladder's has one)
  s.ladders.l2 = boardLadder("l2", "Small", ["pending"]);
  if (!(await widget(page).count())) await put(page);
  await put(page, "l2");
  const w = (id: string) => page.locator(`[data-testid="ladder-widget"][data-ladder="${id}"]`);
  await expect(w("l1").getByTestId("ladder-card")).toBeVisible();
  await expect(w("l1").getByTestId("ladder-board-button")).toHaveCount(0);
  await expect(w("l2").getByTestId("ladder-board-button")).toHaveCount(1);
  expect(s.askedLadders.filter((x) => x === "l1")).toEqual(["l1"]);
  await page.screenshot({ path: info.outputPath("board.png") });

  // a page of its own, and all of it is there after a reload
  await box(page);
  await page.getByTestId("add-page").click();
  await expect(page.getByTestId("page-position")).toContainText(/(\d+) \/ \1/);
  await whiteboardSaved(page, DB);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  expect(await has(page)).toBe(true);
  await bar(page).getByTestId("ladder-bar-back").click();
  await page.waitForFunction(() => "editor" in window && !location.search);
  expect(await main()).toEqual(before);
  await expect(bar(page)).toHaveCount(0);
});

test("GT-142: \"Chat\" beside \"Board\" on the Ladder widget and in the bar of the ladder's board opens its messages in SelfChat in a new tab; without its address there is none", async ({ page, context }, info) => {
  await context.route("https://selfchat.alexlcb.workers.dev/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>SelfChat</title>" }));
  const chat = "https://selfchat.alexlcb.workers.dev/?ramble=ladder%3Al1";
  const opens = async (link: Locator) => {
    const [tab] = await Promise.all([context.waitForEvent("page"), link.click()]);
    await expect.poll(() => tab.url()).toBe(chat);
    await tab.close();
  };
  const s = await standIn(page);
  s.ladders = { l1: boardLadder("l1", "To 20k", ["won", "pending"], { chat }), old: boardLadder("old", "To 20k", ["won", "pending"]) };
  await openBoard(page);
  await put(page);
  await page.evaluate(() => void (window as any).editor.createShape({ id: "shape:old", type: "bets-ladder", x: 300, y: 550, props: { ladder: "old", name: "To 20k" } }));
  await page.evaluate(() => void (window as any).editor.selectNone());
  const w = (id: string) => page.locator(`[data-testid="ladder-widget"][data-ladder="${id}"]`);
  await expect(w("l1").getByTestId("ladder-chat")).toHaveText("Chat");
  await expect(w("old").getByTestId("ladder-board-button")).toBeVisible();
  await expect(w("old").getByTestId("ladder-chat")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("widget.png") });
  const place = () => page.evaluate(() => [(window as any).editor.getShape("shape:l1").x, (window as any).editor.getSelectedShapeIds().length]);
  const before = await place();
  await opens(w("l1").getByTestId("ladder-chat"));
  expect(await place()).toEqual(before);

  await make(page);
  const link = bar(page).getByTestId("ladder-bar-chat");
  await expect(link).toHaveText("Chat ↗");
  const [l, b] = [(await link.boundingBox())!, (await bar(page).boundingBox())!];
  expect([l.x + l.width <= 1600, l.y >= b.y, l.y + l.height <= b.y + b.height, b.height]).toEqual([true, true, true, 72]);
  await page.screenshot({ path: info.outputPath("bar.png") });
  await opens(link);
  await make(page, "old");
  await expect(bar(page).getByTestId("ladder-bar-bets")).toBeVisible();
  await expect(bar(page).getByTestId("ladder-bar-chat")).toHaveCount(0);
});

test("the address of a ladder with no board makes nothing until the click; a deleted ladder and no login say so; the right-click menu and the ladder list open the board too", async ({ page }) => {
  const s = await standIn(page);
  alive(s);
  await page.goto("/?ladder=l1");
  await expect(page.getByTestId("new-ladder-board-text")).toContainText("“To 20k” has no board yet.");
  expect(await boards(page)).toEqual({});
  await page.getByTestId("new-ladder-board-make").click();
  await onBoard(page);
  await page.goto("/?ladder=none");
  await expect(page.getByTestId("new-ladder-board")).toContainText("This ladder is not in bettracker any more.");
  await expect(page.getByTestId("new-ladder-board-make")).toHaveCount(0);
  s.ladders.none = 401;
  await page.reload();
  await expect(page.getByTestId("new-ladder-board")).toContainText("Log in to bettracker");

  await openBoard(page);
  await put(page);
  await expect(widget(page).getByTestId("ladder-row")).toHaveCount(2);
  const row = (await widget(page).getByTestId("ladder-row").first().boundingBox())!;
  await page.mouse.click(row.x + row.width / 2, row.y + row.height / 2, { button: "right" });
  await page.getByTestId("context-menu.widget-ladder-board").click();
  await onBoard(page);
  await openBoard(page);
  await page.getByTestId("tools.ladder").click();
  await page.getByTestId("ladder-pick-board").click();
  await onBoard(page);
});

test("the list has the boards of ladders being played; a dead ladder's moves to Saved boards, under its last day, and opens to look at first; Delete asks", async ({ page }, info) => {
  const s = await standIn(page);
  alive(s);
  await make(page);
  await box(page);
  await whiteboardSaved(page, DB);
  const list = async () => {
    await page.getByTestId("main-menu.button").click();
    await page.getByTestId("main-menu.game-boards").click();
  };
  await openBoard(page);
  await list();
  await expect(page.getByTestId("ladder-board-open")).toContainText("To 20k");
  await expect(page.getByTestId("ladder-board-open")).toHaveAttribute("href", "/?ladder=l1");

  // it dies while its board is closed: the list finds out by itself
  s.ladders.l1 = boardLadder("l1", "To 20k", ["won", "lost"]);
  await openBoard(page);
  await list();
  await expect(page.getByTestId("ladder-boards-over")).toBeVisible();
  await expect(page.getByTestId("ladder-board-row")).toHaveCount(0);
  await page.keyboard.press("Escape");

  await useTestFolder(page);
  await box(page);
  await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
  await page.goto("/library/");
  await page.getByTestId("pick-month").selectOption("2026-12");
  const link = page.locator('[data-testid="pick-tile"][data-day="2026-12-21"]').getByTestId("day-ladder-board");
  await expect(link).toHaveText("To 20k · Dead");
  await page.screenshot({ path: info.outputPath("saved.png") });
  await link.click();
  await onBoard(page);

  await expect(bar(page).getByTestId("ladder-bar-rung")).toHaveText("Ended on rung 2");
  await expect(bar(page).getByTestId("ladder-bar-looking")).toBeVisible();
  expect([await readonly(page), await has(page)]).toEqual([true, true]);
  await expect(page.getByTestId("toolbar")).toHaveCount(0);
  await expect(page.getByTestId("add-page")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("over.png") });
  await bar(page).getByTestId("ladder-bar-write").click();
  await expect(page.getByTestId("toolbar")).toBeVisible();
  expect(await readonly(page)).toBe(false);
});

test("a ladder that ends while its board is open: the pen stays; one played again can be written on; a deleted one keeps its board; Delete", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-21T15:00:00Z") });
  const s = await standIn(page);
  alive(s);
  await make(page);
  s.ladders.l1 = boardLadder("l1", "To 20k", ["won", "lost"]);
  await page.clock.fastForward(31_000);
  await bar(page).getByTestId("ladder-bar-refresh").click();
  await expect(bar(page).getByTestId("ladder-bar-pill")).toHaveText("Dead");
  expect(await readonly(page)).toBe(false);
  await page.reload();
  await expect(bar(page).getByTestId("ladder-bar-looking")).toBeVisible();
  // its result is taken back in bettracker
  alive(s);
  await page.reload();
  await expect(bar(page).getByTestId("ladder-bar-pill")).toHaveText("Alive R$ 40,00");
  await expect(bar(page).getByTestId("ladder-bar-looking")).toHaveCount(0);
  expect(await readonly(page)).toBe(false);

  s.ladders.l1 = 404;
  await page.reload();
  await expect(bar(page).getByTestId("ladder-bar-trouble")).toHaveText("This ladder is not in bettracker any more.");
  await expect(bar(page).getByTestId("ladder-bar-name")).toHaveText("To 20k");
  await page.goto("/library/");
  await expect(page.getByTestId("ladder-board-row")).toContainText("Not in bettracker any more");
  await page.getByTestId("ladder-board-delete").click();
  await page.getByTestId("ladder-board-delete-yes").click();
  await expect(page.getByTestId("ladder-board-row")).toHaveCount(0);
  expect(await page.evaluate(async () => (await indexedDB.databases()).filter((d) => d.name?.includes("gauntlet-ladder-")).length)).toBe(0);
});

test("with the real bettracker: a throwaway ladder's board opens from its address, the bar says how it stands", async ({ page }, info) => {
  test.skip(!process.env.BETS_PASSWORD, "needs the local bettracker's test password (npm run e2e)");
  await openBoard(page);
  const real = await realBets(page);
  const id = `gt137-${Date.now()}`;
  const more = { rolloverId: id, money: "hypothetical", ladder: { goalRungs: null, goalAmount: 20000, taken: false } };
  try {
    await real.make([bet("2000-01-05", "GT137 first", { ...more, stake: 2800, odds: 1.9, result: "won" }), bet("2000-01-06", "GT137 second", { ...more, stake: 5320, odds: 2.03 })]);
    // GT-142: bettracker's own card: its pill, then Board, Chat and ⟳ side by side, nothing over another
    await put(page, id);
    await expect(widget(page).getByTestId("ladder-chat")).toBeVisible({ timeout: 20_000 });
    const at = async (part: string) => (await widget(page).getByTestId(part).boundingBox())!;
    const row = [(await widget(page).getByText(/^Alive/).boundingBox())!, await at("ladder-board-button"), await at("ladder-chat"), await at("ladder-refresh")];
    for (let i = 1; i < row.length; i++) expect(row[i]!.x).toBeGreaterThanOrEqual(row[i - 1]!.x + row[i - 1]!.width);
    await page.screenshot({ path: info.outputPath("real.png") });
    await make(page, id);
    await expect(bar(page).getByTestId("ladder-bar-pill")).toHaveText(/^Alive H\$\s5\.320,00$/);
    await expect(bar(page).getByTestId("ladder-bar-rung")).toHaveText("On rung 2");
    await expect(bar(page).getByTestId("ladder-bar-goal")).toContainText("20.000,00");
    // GT-142
    await expect(bar(page).getByTestId("ladder-bar-chat")).toHaveAttribute("href", new RegExp(`ramble=ladder%3A${id}$`));
  } finally {
    await real.cleanUp();
  }
});
