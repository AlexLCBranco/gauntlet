import { openNewest, savedDays } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * GT-75: Saved boards opens on "Pick a board": one month of big tiles (a picture of each day's board, the night's game
 * boards under it), months to flip, a search, and "‹ All boards" on a board to come back to its month. Pages saved to a
 * folder in the browser's private file system (savedDays). A fresh browser profile per test: nothing is left behind.
 */

const DAYS = [
  { name: "P12", day: "2026-11-12", text: "celtics over" },
  { name: "P14a", day: "2026-11-14" },
  { name: "P14b", day: "2026-11-14", text: "Lakers ML" },
  { name: "P30", day: "2026-11-30" },
  { name: "S20", day: "2026-09-20", text: "Celtics ML" },
];

const pick = (page: Page) => page.getByTestId("pick-board");
const month = (page: Page) => page.getByTestId("pick-month");
const tile = (page: Page, day: string) => page.locator(`[data-testid="pick-tile"][data-day="${day}"]`);
const opens = (page: Page, day: string) => tile(page, day).getByTestId("pick-open");
const name = (page: Page) => page.getByTestId("saved-board-name");
const withBoards = (page: Page) => page.locator('[data-testid="pick-tile"][data-has="board"]').evaluateAll((all) => all.map((e) => e.getAttribute("data-day")));
const search = (page: Page) => page.evaluate(() => location.search);

/** The whole month is on screen: nothing scrolls, and every tile is inside the window. */
async function allOnScreen(page: Page) {
  const r = await page.evaluate(() => {
    const root = document.querySelector('[data-testid="pick-board"]')!;
    const scrolls = [document.documentElement, root, document.querySelector('[data-testid="pick-grid"]')!].filter((e) => e.scrollHeight > e.clientHeight + 1).length;
    const bottoms = [...document.querySelectorAll('[data-testid="pick-tile"], [data-testid="pick-tile"] *')].map((e) => e.getBoundingClientRect().bottom);
    return { scrolls, over: bottoms.filter((b) => b > window.innerHeight).length };
  });
  expect(r).toEqual({ scrolls: 0, over: 0 });
}

const putGames = (page: Page, games: Record<string, { away: string; home: string; day: string }>) =>
  page.evaluate(
    (g) => localStorage.setItem("gauntlet:game-boards", JSON.stringify(Object.fromEntries(Object.entries(g).map(([id, x]) => [id, { ...x, tip: null, openedAt: "2026-11-14T12:00:00.000Z" }])))),
    games,
  );

test.describe("GT-75 Saved boards opens on a page to pick a board", () => {
  test("opens on the newest month; a tile opens its board; ‹ All boards comes back to the month with that board marked", async ({ page }) => {
    test.setTimeout(120_000);
    await savedDays(page, DAYS);
    await page.evaluate(() => (window as any).gauntletLibrary.picturesDone());
    await page.goto("/library/");
    await expect(pick(page)).toBeVisible();
    await expect(page.getByTestId("saved-board-view")).toHaveCount(0);
    await expect(month(page)).toHaveValue("2026-11");
    await expect(month(page).locator("option:checked")).toHaveText("November 2026");
    await expect(page.getByTestId("pick-tile")).toHaveCount(30);
    expect(await withBoards(page)).toEqual(["2026-11-12", "2026-11-14", "2026-11-30"]);
    await expect(tile(page, "2026-11-13")).toHaveText("13");
    await expect(tile(page, "2026-11-13").getByRole("button")).toHaveCount(0);
    // Every board has its picture; none is marked yet.
    await expect(page.locator('[data-testid="saved-board-picture"][data-state="picture"]')).toHaveCount(4);
    await expect(page.locator('[data-testid="pick-open"][aria-current]')).toHaveCount(0);

    // November 2026 takes six weeks: all of it on screen, also in a small window.
    await allOnScreen(page);
    const big = (await opens(page, "2026-11-12").boundingBox())!;
    expect(big.width).toBeGreaterThan(130);
    expect(big.height).toBeGreaterThan(80);
    const size = page.viewportSize()!;
    await page.setViewportSize({ width: 1100, height: 600 });
    await allOnScreen(page);
    await page.setViewportSize(size);

    // Two pages on one day: side by side, each opens its own board.
    await expect(opens(page, "2026-11-14")).toHaveCount(2);
    const [a, b] = [(await opens(page, "2026-11-14").nth(0).boundingBox())!, (await opens(page, "2026-11-14").nth(1).boundingBox())!];
    expect(a.y).toBe(b.y);
    expect(b.x).toBeGreaterThanOrEqual(a.x + a.width);
    await opens(page, "2026-11-14").nth(1).click();
    await expect(name(page)).toHaveText("P14b");
    await expect(page.getByTestId("canvas").getByText("board P14b")).toBeVisible();
    expect(await search(page)).toBe("?date=2026-11-14&page=2");
    // As before: look only, and ← flips.
    expect(await page.evaluate(() => (window as any).editor.getIsReadonly())).toBe(true);
    await page.keyboard.press("ArrowLeft");
    await expect(name(page)).toHaveText("P14a");
    await page.keyboard.press("ArrowLeft");
    await expect(name(page)).toHaveText("P12");

    await page.getByTestId("all-boards").click();
    await expect(pick(page)).toBeVisible();
    await expect(month(page)).toHaveValue("2026-11");
    const marked = page.locator('[data-testid="pick-open"][aria-current="true"]');
    await expect(marked).toHaveCount(1);
    await expect(marked).toHaveAttribute("aria-label", "Thu 12 Nov 2026: P12");
    await expect(marked).toContainText("You were here");
    await allOnScreen(page);

    // The browser's Back goes to the board, and once more to the month.
    await page.goBack();
    await expect(name(page)).toHaveText("P12");
  });

  test("months: ‹ ›, the month's name and Today; a month with no boards says so; ‹ All boards comes back to an older month", async ({ page }) => {
    test.setTimeout(120_000);
    await savedDays(page, DAYS);
    await page.goto("/library/");
    await expect(month(page)).toHaveValue("2026-11");
    await page.getByTestId("pick-month-older").click();
    await expect(month(page)).toHaveValue("2026-10");
    expect(await withBoards(page)).toEqual([]);
    await expect(page.getByTestId("pick-empty")).toHaveText("Nothing saved in October 2026.");
    await expect(page.getByTestId("pick-tile")).toHaveCount(31);
    await page.getByTestId("pick-month-older").click();
    expect(await withBoards(page)).toEqual(["2026-09-20"]);
    await expect(page.getByTestId("pick-empty")).toHaveCount(0);
    // The oldest month with a board: nothing before it.
    await expect(page.getByTestId("pick-month-older")).toBeDisabled();

    await opens(page, "2026-09-20").click();
    await expect(name(page)).toHaveText("S20");
    await page.getByTestId("all-boards").click();
    await expect(month(page)).toHaveValue("2026-09");
    await expect(opens(page, "2026-09-20")).toHaveAttribute("aria-current", "true");

    // Its address keeps the month.
    await page.reload();
    await expect(month(page)).toHaveValue("2026-09");

    await page.getByTestId("pick-today").click();
    const today = await page.evaluate(() => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date()));
    await expect(month(page)).toHaveValue(today.slice(0, 7));
    await expect(tile(page, today)).toHaveAttribute("data-today", "true");
    await expect(page.getByTestId("pick-month-newer")).toBeDisabled();
    await month(page).selectOption({ label: "November 2026" });
    expect(await withBoards(page)).toEqual(["2026-11-12", "2026-11-14", "2026-11-30"]);
  });

  test("a day's game boards are links under its picture; a busy night opens its whole list", async ({ page }) => {
    test.setTimeout(120_000);
    await savedDays(page, DAYS);
    const busy = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`e2e-n${i}`, { away: `Away${i}`, home: "Timberwolves", day: "2026-11-30" }]));
    await putGames(page, { "e2e-g1": { away: "Knicks", home: "Rockets", day: "2026-11-14" }, ...busy });
    await page.goto("/library/");
    const links = (day: string) => tile(page, day).getByTestId("day-game-board");
    await expect(links("2026-11-14")).toHaveText(["Knicks @ Rockets"]);
    await expect(links("2026-11-12")).toHaveCount(0);
    const picture = (await opens(page, "2026-11-14").first().boundingBox())!;
    expect((await links("2026-11-14").boundingBox())!.y).toBeGreaterThanOrEqual(picture.y + picture.height);

    await expect(links("2026-11-30")).toHaveCount(1);
    await allOnScreen(page);
    const more = page.getByTestId("pick-more-games");
    await expect(more).toHaveText("+11 more");
    const list = page.getByTestId("pick-all-games");
    await more.click();
    await expect(list.getByTestId("day-game-board")).toHaveCount(12);
    const box = (await list.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height);
    await page.keyboard.press("Escape");
    await expect(list).toHaveCount(0);

    await Promise.all([page.waitForURL("**/?game=e2e-g1"), links("2026-11-14").click()]);
    await expect(page.getByTestId("game-strip-title")).toHaveText("Knicks @ Rockets");
  });

  test("the search keeps lit the boards with the words, lists those of other months, and asks the site for nothing", async ({ page }) => {
    test.setTimeout(120_000);
    await savedDays(page, DAYS);
    const site = new URL(page.url()).origin;
    await page.goto("/library/");
    await expect(pick(page)).toBeVisible();
    await page.waitForLoadState("networkidle");
    const asked: string[] = [];
    page.on("request", (r) => r.url().startsWith(site) && asked.push(r.url()));
    const box = page.getByTestId("pick-search");
    const hits = page.getByTestId("pick-hit");
    await expect(hits).toHaveCount(0);
    await box.fill("celtics");
    await expect(hits).toHaveText(["12 Nov · P12", "20 Sep · S20"]);
    await expect(opens(page, "2026-11-12")).toBeEnabled();
    await expect(opens(page, "2026-11-14").nth(0)).toBeDisabled();
    await expect(opens(page, "2026-11-14").nth(1)).toBeDisabled();
    await allOnScreen(page);
    await box.fill("lakers");
    await expect(opens(page, "2026-11-14").nth(0)).toBeDisabled();
    await expect(opens(page, "2026-11-14").nth(1)).toBeEnabled();
    await box.fill("football");
    await expect(page.getByTestId("pick-hits")).toHaveText('No board has "football".');
    await box.fill("");
    await expect(opens(page, "2026-11-30")).toBeEnabled();
    for (let i = 0; i < 2; i++) await page.getByTestId("pick-month-older").click();
    await expect(month(page)).toHaveValue("2026-09");
    await box.fill("celtics over");
    await hits.click();
    await expect(name(page)).toHaveText("P12");
    expect(asked).toEqual([]);
  });

  test("a mark made just before ‹ All boards is saved with its board", async ({ page }) => {
    test.setTimeout(120_000);
    await savedDays(page, DAYS.slice(0, 2));
    await openNewest(page);
    await expect(name(page)).toHaveText("P14a");
    await page.getByTestId("saved-board-add-changes").click();
    await page.mouse.move(400, 400);
    await page.mouse.down();
    await page.mouse.move(520, 460, { steps: 6 });
    await page.mouse.up();
    const marks = () => page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "draw").length);
    await expect.poll(marks).toBe(1);
    await page.getByTestId("all-boards").click();
    await opens(page, "2026-11-14").click();
    await expect(page.getByTestId("canvas").getByText("board P14a")).toBeVisible();
    await expect.poll(marks).toBe(1);
  });
});
