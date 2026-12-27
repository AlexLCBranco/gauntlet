import { bet, realBets } from "./betsReal";
import { boardLadder, standIn, type StandIn } from "./betsStandIn";
import { whiteboardSaved } from "./helpers";
import { expect, test, type Page } from "./test";

/**
 * GT-138: a ladder board's first page comes filled with the ladder and what comes next, and every rung has a page of its
 * own (src/games/rungPages.ts, src/bets/LadderPartWidget.tsx). bettracker is a stand-in, but for the last test.
 */
test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1600, height: 1000 } });

const DB = "TLDRAW_DOCUMENT_v2gauntlet-ladder-l1";
const bar = (page: Page) => page.getByTestId("ladder-bar");
const names = (page: Page) => page.evaluate(() => (window as any).editor.getPages().map((p: any) => p.name) as string[]);
const go = (page: Page, name: string) => page.evaluate((name) => { const e = (window as any).editor; e.setCurrentPage(e.getPages().find((p: any) => p.name === name).id); }, name);
const onPage = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().map((s: any) => s.type as string).sort() as string[]);
const rung = (page: Page) => page.getByTestId("ladder-rung-widget");
const next = (page: Page) => page.getByTestId("ladder-next-widget");
const FIRST = ["Page 1", "Rung 1 · To 20k rung 1", "Rung 2 · To 20k rung 2", "Rung 3 · To 20k rung 3"];

async function ready(page: Page) {
  await page.waitForFunction(() => "editor" in window);
  await expect(bar(page).getByTestId("ladder-bar-pill")).toBeVisible({ timeout: 20_000 });
}
async function make(page: Page, id = "l1") {
  await page.goto(`/?ladder=${id}`);
  await page.getByTestId("new-ladder-board-make").click();
  await page.waitForURL(`**/?ladder=${id}`);
  await ready(page);
}
const three = (s: StandIn, more: Record<string, unknown> = {}) => (s.ladders.l1 = boardLadder("l1", "To 20k", ["won", "won", "pending"], more));
const rungsIn = (s: StandIn) => (s.ladders.l1 as any).ladder.rungs as any[];
/** The ladder's answer with these rungs. */
const withRungs = (s: StandIn, rungs: any[]) => (s.ladders.l1 = boardLadder("l1", "To 20k", ["won", "won", "pending"], { rungs }));

test("three rungs: page 1 with the ladder and what comes next, and three pages in order; a fourth after ⟳ adds one; a deleted page stays deleted, a name typed by hand stays", async ({ page }, info) => {
  await page.clock.install({ time: new Date("2026-12-22T15:00:00Z") });
  const s = await standIn(page);
  three(s, {
    planned: [{ id: "p1", text: "Grizzlies ML", game: "Grizzlies @ Jazz", gameIds: ["0022600500"], odds: "1.75", day: "2026-12-24" }],
    skipped: [{ id: "s1", text: "Lakers ML", why: "Too many injuries", result: "won", label: "Woulda won", day: "2026-12-21", odds: "1.60", stake: "", after: 1, legs: [] }],
  });
  await make(page);
  await expect.poll(() => names(page)).toEqual(FIRST);
  // still on page 1: nothing took the owner to another page
  expect(await page.evaluate(() => (window as any).editor.getCurrentPage().name)).toBe("Page 1");
  expect(await onPage(page)).toEqual(["bets-ladder", "ladder-part"]);
  await expect(page.getByTestId("ladder-row")).toHaveCount(3);
  await expect(next(page).getByTestId("next-games")).toContainText("Games of rung 3");
  await expect(next(page).getByTestId("rung-game")).toHaveText(/Knicks @ Cavaliers.*Make its board/);
  await expect(next(page).getByTestId("next-pick")).toContainText("Grizzlies ML");
  await expect(next(page).getByTestId("next-skip")).toContainText("Woulda won");
  await expect(next(page).getByTestId("next-skip")).toContainText("Why: Too many injuries");
  const [a, b] = [(await page.getByTestId("ladder-widget").boundingBox())!, (await next(page).boundingBox())!];
  expect(b.x - a.x - a.width, "right beside the ladder, however wide it is").toBeCloseTo(24, 0);
  expect(b.x + b.width).toBeLessThanOrEqual(1600);
  await page.screenshot({ path: info.outputPath("page1.png") });

  // none of it is an undo step
  await page.evaluate(() => void (window as any).editor.undo());
  expect(await names(page)).toEqual(FIRST);

  // the page of rung 1 is deleted, rung 2's gets a name of its own
  await page.evaluate(() => {
    const e = (window as any).editor;
    const [, one, two] = e.getPages();
    e.deletePage(one.id);
    e.renamePage(two.id, "My rung");
  });
  s.ladders.l1 = boardLadder("l1", "To 20k", ["won", "won", "won", "pending"]);
  await page.clock.fastForward(31_000);
  await bar(page).getByTestId("ladder-bar-refresh").click();
  const after = ["Page 1", "My rung", FIRST[3]!, "Rung 4 · To 20k rung 4"];
  await expect.poll(() => names(page)).toEqual(after);
  await page.clock.fastForward(5_000);
  await whiteboardSaved(page, DB);
  await page.reload();
  await ready(page);
  await page.clock.fastForward(1_000);
  expect(await names(page)).toEqual(after);
  // page 1's widgets were made once: deleted, they stay deleted
  await page.evaluate(() => { const e = (window as any).editor; e.deleteShapes([...e.getCurrentPageShapeIds()]); });
  await page.clock.fastForward(5_000);
  await whiteboardSaved(page, DB);
  await page.reload();
  await ready(page);
  expect(await onPage(page)).toEqual([]);
});

test("a dutch is one page with both splits and their notes; a note is written there and saved in bettracker; a long name is whole on hover", async ({ page }, info) => {
  const s = await standIn(page);
  three(s);
  const [one] = rungsIn(s);
  const split = (n: number, text: string) => ({ ...one.bets[0], id: `d${n}`, text, notes: { of: { kind: "bet", id: `d${n}` }, pre: { text: n === 1 ? "They rest well" : "", stamp: `s${n}` }, post: { text: "", stamp: "s-" } } });
  const long = "Portland Trail Blazers ML or Memphis Grizzlies ML by a lot of points";
  withRungs(s, [{ ...one, text: long, bets: [split(1, "Blazers ML"), split(2, "Grizzlies ML")], notes: { of: { kind: "dutch", id: "dd" }, pre: { text: "", stamp: "s-" }, post: { text: "", stamp: "s-" } } }]);
  const saves: any[] = [];
  await page.context().route("**/bets/api/card-notes", (route) => {
    const body = route.request().postDataJSON();
    saves.push(body);
    return route.fulfill({ json: { note: { text: body.text, stamp: "new" } } });
  });
  await make(page);
  await expect.poll(() => names(page)).toEqual(["Page 1", `Rung 1 · ${long}`]);
  await page.getByTestId("page-position").click();
  const item = page.locator(".tlui-page-menu__item[data-pageid]").nth(1);
  await item.hover();
  const button = item.locator(".tlui-page-menu__item__button");
  await expect(button).toHaveAttribute("title", `Rung 1 · ${long}`);
  const cut = await item.evaluate((el) => [...el.querySelectorAll<HTMLElement>("*")].some((x) => x.scrollWidth > x.clientWidth && getComputedStyle(x).textOverflow === "ellipsis"));
  expect(cut).toBe(true);
  await page.screenshot({ path: info.outputPath("list.png") });
  await page.keyboard.press("Escape");

  await go(page, `Rung 1 · ${long}`);
  await expect(rung(page).getByTestId("rung-bet")).toHaveCount(2);
  await expect(rung(page).getByTestId("bet-notes")).toHaveCount(3);
  const first = rung(page).locator('[data-bet="d1"]');
  await expect(first).toContainText("They rest well");
  await page.screenshot({ path: info.outputPath("dutch.png") });
  await first.getByTestId("bet-post-write").click();
  await page.getByTestId("bet-post-field").fill("Easy win");
  await page.mouse.click(1400, 900);
  await expect.poll(() => saves.length).toBeGreaterThan(0);
  expect(saves.at(-1)).toMatchObject({ slot: "post", text: "Easy win" });
  await expect(first.getByTestId("bet-post")).toContainText("Easy win");
  await expect(page.getByTestId("bet-post-field")).toHaveCount(0);
});

test("a rung changed in bettracker: its page's name follows; a removed rung's page stays and says so; a finished ladder's board still gets its pages", async ({ page }) => {
  const s = await standIn(page);
  three(s);
  await make(page);
  await expect.poll(() => names(page)).toEqual(FIRST);
  await go(page, FIRST[1]!);
  await expect(rung(page).getByTestId("rung-head")).toContainText("Rung 1 · To 20k rung 1");
  await page.evaluate(() => void (window as any).editor.createShape({ id: "shape:mine", type: "geo", x: 700, y: 700, props: { w: 50, h: 50 } }));
  await whiteboardSaved(page, DB);
  // rung 1 is taken away: 2 and 3 move up
  const [, two, three_] = rungsIn(s);
  withRungs(s, [{ ...two, number: 1 }, { ...three_, number: 2, text: "Other bet" }]);
  await page.reload();
  await ready(page);
  await expect.poll(() => names(page)).toEqual(["Page 1", FIRST[1], "Rung 1 · To 20k rung 2", "Rung 2 · Other bet"]);
  await go(page, FIRST[1]!);
  await expect(page.getByTestId("rung-removed")).toContainText("This rung was removed in bettracker.");
  expect(await page.evaluate(() => !!(window as any).editor.getShape("shape:mine"))).toBe(true);

  // over before its board was ever made: only to look at, its pages are there
  s.ladders.l2 = boardLadder("l2", "Small", ["won", "lost"]);
  await make(page, "l2");
  await expect.poll(() => names(page)).toEqual(["Page 1", "Rung 1 · Small rung 1", "Rung 2 · Small rung 2"]);
  await expect(bar(page).getByTestId("ladder-bar-looking")).toBeVisible();
  expect(await page.evaluate(() => (window as any).editor.getIsReadonly())).toBe(true);
  await expect(next(page)).toContainText("There is no next rung.");
  const [a, b] = [(await page.getByTestId("ladder-widget").boundingBox())!, (await next(page).boundingBox())!];
  expect(b.x - a.x - a.width).toBeCloseTo(24, 0);
  await go(page, "Rung 2 · Small rung 2");
  await expect(rung(page)).toBeVisible();
  await expect(rung(page).getByTestId("rung-head")).toContainText("Lost");
});

test("in a narrow window what comes next stands under the ladder", async ({ page }, info) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  const s = await standIn(page);
  three(s);
  await make(page);
  await expect(next(page).getByTestId("rung-game")).toBeVisible();
  await expect(page.getByTestId("ladder-row")).toHaveCount(3);
  await expect
    .poll(async () => {
      const [a, b] = [(await page.getByTestId("ladder-widget").boundingBox())!, (await next(page).boundingBox())!];
      return [Math.round(b.x - a.x), Math.round(b.y - a.y - a.height)];
    })
    .toEqual([0, 16]);
  await page.screenshot({ path: info.outputPath("narrow.png") });
});

test("a game's button makes its board and opens it; then it says the board is there", async ({ page }) => {
  const s = await standIn(page);
  three(s);
  await make(page);
  await expect.poll(() => names(page)).toEqual(FIRST);
  await next(page).getByTestId("rung-game").click();
  await page.waitForURL("**/?game=0022600430");
  await page.waitForFunction(() => "editor" in window);
  const made = await page.evaluate(() => JSON.parse(localStorage.getItem("gauntlet:game-boards") ?? "{}"));
  expect(Object.keys(made)).toEqual(["0022600430"]);
  await page.goto("/?ladder=l1");
  await ready(page);
  await expect(next(page).getByTestId("rung-game")).toContainText("Open its board");
});

test("with the real bettracker: a throwaway ladder's rungs have their pages, a note written there is in bettracker", async ({ page }, info) => {
  test.skip(!process.env.BETS_PASSWORD, "needs the local bettracker's test password (npm run e2e)");
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  const real = await realBets(page);
  const id = `gt138-${Date.now()}`;
  const more = { rolloverId: id, money: "hypothetical", ladder: { goalRungs: null, goalAmount: 20000, taken: false } };
  try {
    await real.make([bet("2000-01-05", "GT138 first", { ...more, stake: 2800, odds: 1.9, result: "won" }), bet("2000-01-06", "GT138 second", { ...more, stake: 5320, odds: 2.03 })]);
    await make(page, id);
    await expect.poll(() => names(page)).toEqual(["Page 1", expect.stringContaining("Rung 1 · "), expect.stringContaining("GT138 second")]);
    await page.screenshot({ path: info.outputPath("real1.png") });
    await go(page, (await names(page))[2]!);
    await rung(page).getByTestId("bet-pre-write").click();
    await page.getByTestId("bet-pre-field").fill("GT138 note");
    const saved = page.waitForResponse((r) => r.url().includes("/bets/api/card-notes") && r.ok());
    await page.mouse.click(1400, 900);
    await saved;
    await page.screenshot({ path: info.outputPath("real2.png") });
    await page.reload();
    await ready(page);
    await expect(rung(page).getByTestId("bet-pre")).toContainText("GT138 note");
  } finally {
    await real.cleanUp();
  }
});
