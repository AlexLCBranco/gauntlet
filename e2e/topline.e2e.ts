import { savedDays } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * GT-74: in Saved boards the board fills the window from its very top, as on the whiteboard, and the top line lies
 * over its top row. "Hide" leaves a small tab at the top middle; the tab, or a click at the window's top edge, brings
 * the line back; the choice is remembered. Pages saved to a folder in the browser's private file system (savedDays).
 */

const DAYS = [
  { name: "P10", day: "2026-11-10" },
  { name: "P12", day: "2026-11-12" },
  { name: "P14", day: "2026-11-14" },
];

const line = (page: Page) => page.getByTestId("saved-board-line");
const tab = (page: Page) => page.getByTestId("saved-board-line-show");
const name = (page: Page) => page.getByTestId("saved-board-name");
const box = async (page: Page, testId: string) => (await page.getByTestId(testId).boundingBox())!;
const marks = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "draw").length);

/** The board is the whole window. */
async function fillsWindow(page: Page) {
  const size = await page.evaluate(() => ({ x: 0, y: 0, width: window.innerWidth, height: window.innerHeight }));
  expect(await box(page, "canvas")).toEqual(size);
}

/** What the pointer meets at (x, y): the board ("canvas"), or the top line and its tab ("line"). */
const under = (page: Page, x: number, y: number) =>
  page.evaluate(([x, y]) => (document.elementFromPoint(x!, y!)!.closest(".lib-top") ? "line" : document.elementFromPoint(x!, y!)!.closest('[data-testid="canvas"]') ? "canvas" : "other"), [x, y]);

async function drag(page: Page, x: number, y: number, dx: number, dy: number) {
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 5 });
  await page.mouse.move(x + dx, y + dy, { steps: 5 });
  await page.mouse.up();
}

/** Opens Saved boards on 12 Nov, whose board has words in its two top corners; 14 Nov has a game board. */
async function open(page: Page) {
  await savedDays(page, DAYS);
  const pageId = await page.evaluate(async () => {
    const editor = (window as any).editor;
    const p = editor.getPages().find((x: any) => x.name === "P12");
    const text = (t: string, x: number) => editor.createShape({ type: "text", x, y: 12, parentId: p.id, props: { richText: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] } } });
    text("left corner", 10);
    text("right corner", window.innerWidth - 220);
    editor.selectNone();
    return p.id;
  });
  await expect.poll(() => page.evaluate(async (id) => (await (window as any).gauntletLibrary.saveNow()).written.includes(id), pageId), { timeout: 20_000 }).toBe(true);
  await page.goto("/library/?date=2026-11-12");
  await expect(name(page)).toHaveText("P12");
  await expect(page.getByTestId("canvas").getByText("left corner")).toBeVisible();
}

test.describe("GT-74 Saved boards: the top line lies over the board and hides", () => {
  test("the board starts at the window's top, shown or hidden; hidden, the top corners can be read; remembered", async ({ page }) => {
    test.setTimeout(120_000);
    await open(page);
    await fillsWindow(page);
    const bar = await box(page, "saved-board-line");
    expect([bar.x, bar.y, bar.width]).toEqual([0, 0, await page.evaluate(() => window.innerWidth)]);
    const corners = async () => {
      const at = [];
      for (const words of ["left corner", "right corner"]) {
        const b = (await page.getByTestId("canvas").getByText(words).boundingBox())!;
        for (const [x, y] of [[b.x + 2, b.y + 2], [b.x + b.width - 2, b.y + b.height - 2]]) at.push(await under(page, x!, y!));
      }
      return at;
    };
    expect(await corners()).toEqual(["line", "line", "line", "line"]);

    await page.getByTestId("saved-board-line-hide").click();
    await expect(line(page)).toBeHidden();
    await expect(tab(page)).toBeVisible();
    await fillsWindow(page);
    expect(await corners()).toEqual(["canvas", "canvas", "canvas", "canvas"]);
    // Only the small tab stays, at the top middle.
    const t = await box(page, "saved-board-line-show");
    expect(t.y).toBe(0);
    expect(t.width).toBeLessThan(100);
    expect(t.height).toBeLessThan(30);
    expect(Math.abs(t.x + t.width / 2 - (await page.evaluate(() => window.innerWidth)) / 2)).toBeLessThan(2);

    // ← → still flip.
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("canvas").getByText("board P14")).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByTestId("canvas").getByText("board P12")).toBeVisible();

    // Remembered after a reload; the tab brings the line back, and that is remembered too.
    await page.reload();
    await expect(page.getByTestId("canvas").getByText("board P12")).toBeVisible();
    await expect(line(page)).toBeHidden();
    await tab(page).click();
    await expect(line(page)).toBeVisible();
    await expect(tab(page)).toHaveCount(0);
    await page.reload();
    await expect(name(page)).toHaveText("P12");
    await expect(line(page)).toBeVisible();

    // The window's top edge brings it back as well.
    await page.getByTestId("saved-board-line-hide").click();
    await expect(line(page)).toBeHidden();
    await page.mouse.click(300, 1);
    await expect(line(page)).toBeVisible();
  });

  test("Pages, the calendar and Game boards open under the line, and at the top once it is hidden", async ({ page }) => {
    test.setTimeout(120_000);
    await savedDays(page, DAYS);
    await page.evaluate(() =>
      localStorage.setItem(
        "gauntlet:game-boards",
        JSON.stringify({ "e2e-t1": { away: "Knicks", home: "Rockets", day: "2026-11-14", tip: null, openedAt: "2026-11-14T12:00:00.000Z" } }),
      ),
    );
    await page.goto("/library/");
    await expect(name(page)).toHaveText("P14");
    // "Game boards this day": inside the line, right after "Game boards ›".
    const day = line(page).getByTestId("day-game-boards");
    await expect(day.getByTestId("day-game-board")).toHaveText(["Knicks @ Rockets"]);
    const button = await box(page, "game-boards-toggle");
    const games = (await day.boundingBox())!;
    expect(games.x).toBeGreaterThanOrEqual(button.x + button.width);
    expect(games.x).toBeLessThan(button.x + button.width + 30);
    await fillsWindow(page);

    const bar = await box(page, "saved-board-line");
    for (const [open, panel, close] of [
      ["day-picker-toggle", "day-picker", "day-picker-close"],
      ["saved-board-day", "calendar", "calendar-close"],
      ["game-boards-toggle", "game-boards-side", "game-boards-close"],
      ["saved-boards-settings", "saved-boards-settings-panel", "saved-boards-settings-close"],
    ] as const) {
      await page.getByTestId(open).click();
      await expect(page.getByTestId(panel)).toBeVisible();
      expect(Math.round((await box(page, panel)).y)).toBe(Math.round(bar.height));
      expect((await box(page, "canvas")).y).toBe(0);
      await page.getByTestId(close).click();
      await expect(page.getByTestId(panel)).toHaveCount(0);
    }
    await page.getByTestId("day-picker-toggle").click();
    await page.getByTestId("saved-board-line-hide").click();
    await expect.poll(async () => (await box(page, "day-picker")).y).toBe(0);
    await page.getByTestId("pick-day").nth(2).click();
    await expect(page.getByTestId("canvas").getByText("board P10")).toBeVisible();
  });

  test("Add changes: a press on the line draws nothing under it; hidden, you draw in the top row", async ({ page }) => {
    test.setTimeout(120_000);
    await open(page);
    await page.getByTestId("saved-board-add-changes").click();
    await expect(page.getByTestId("saved-board-pens")).toBeVisible();
    const bar = await box(page, "saved-board-line");
    // A drag that starts on the line's own ground, down onto the board.
    await drag(page, 4, bar.height - 3, 60, 200);
    await drag(page, bar.width - 4, bar.height - 3, -60, 0);
    await page.waitForTimeout(300);
    expect(await marks(page)).toBe(0);
    await drag(page, 500, 500, 100, 40);
    await expect.poll(() => marks(page)).toBe(1);

    // Hidden while adding: the pens stay, and the top row can be drawn on.
    await page.getByTestId("saved-board-line-hide").click();
    await expect(line(page)).toBeHidden();
    await expect(page.getByTestId("saved-board-pens")).toBeVisible();
    await drag(page, 200, 20, 100, 10);
    await expect.poll(() => marks(page)).toBe(2);
    await page.getByTestId("saved-board-pens-done").click();
    await expect(page.getByTestId("saved-board-pens")).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).editor.getIsReadonly())).toBe(true);
    await page.evaluate(() => (window as any).gauntletMarksSaved());
    await page.reload();
    await expect(page.getByTestId("canvas").getByText("board P12")).toBeVisible();
    await expect.poll(() => marks(page)).toBe(2);
  });

  test("a night with 12 game boards: every one is inside the line, none cut off", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS.slice(2));
    await page.evaluate(() => {
      const games: any = {};
      for (let i = 0; i < 12; i++) games[`e2e-n${i}`] = { away: "Trail Blazers", home: "Timberwolves", day: "2026-11-14", tip: null, openedAt: "2026-11-14T12:00:00.000Z" };
      localStorage.setItem("gauntlet:game-boards", JSON.stringify(games));
    });
    await page.goto("/library/");
    const links = line(page).getByTestId("day-game-board");
    await expect(links).toHaveCount(12);
    const cut = await links.evaluateAll((all) =>
      all.filter((a) => {
        const r = a.getBoundingClientRect();
        return ![[r.left + 2, r.top + 2], [r.right - 2, r.bottom - 2]].every(([x, y]) => document.elementFromPoint(x!, y!) === a);
      }).length,
    );
    expect(cut).toBe(0);
    await fillsWindow(page);
  });
});
