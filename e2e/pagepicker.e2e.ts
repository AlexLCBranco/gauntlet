import { savedDays } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * The Pages list of Saved boards (owner, 2026-12-13: never cover the board; replaces GT-47's strip along the bottom):
 * the board fills the window (the bar lies over its top row, GT-74), and "Pages" in the bar opens a list down the left side, beside the board
 * (the board gets narrower), with a small picture of every saved board, newest first, the open one outlined. A click
 * opens that board and the list stays; the Pages button, the list's ✕ and Escape close it. Only the pictures near the
 * visible part of the list are read.
 */

const DAYS = [
  { name: "P10", day: "2026-11-10" },
  { name: "P12", day: "2026-11-12" },
  { name: "P14", day: "2026-11-14" },
];

const panel = (page: Page) => page.getByTestId("day-picker");
const item = (page: Page, i: number) => page.getByTestId("pick-day").nth(i);
const outlined = (page: Page) => page.locator('[data-testid="pick-day"][aria-current="true"] .lib-pick-day');
/** The day written under each picture (a picture still loading shows the day on its tile too). */
const days = (page: Page) => page.locator('[data-testid="pick-day"] .lib-pick-day');

/** Nothing of the list over the board: the list ends where the board starts. */
async function besideBoard(page: Page) {
  const list = (await panel(page).boundingBox())!;
  const canvas = (await page.getByTestId("canvas").boundingBox())!;
  expect(Math.round(list.x + list.width)).toBeLessThanOrEqual(Math.round(canvas.x));
  return canvas;
}

test.describe("Saved boards: the Pages list", () => {
  test("the board fills the window, the bar over its top row: nothing along the bottom", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS);
    await page.goto("/library/");
    await expect(page.getByTestId("saved-board-name")).toHaveText("P14");
    const canvas = (await page.getByTestId("canvas").boundingBox())!;
    const bar = (await page.locator(".lib-bar").boundingBox())!;
    const height = await page.evaluate(() => window.innerHeight);
    expect([canvas.y, bar.y]).toEqual([0, 0]);
    expect(Math.round(canvas.y + canvas.height)).toBe(height);
    await expect(panel(page)).toHaveCount(0);
  });

  test("Pages opens the pictures newest first beside the board; a click opens that board and the list stays", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS);
    // The whiteboard writes the pictures after its save: a picture read half written shows the tile (thumbs.e2e.ts).
    await page.evaluate(() => (window as any).gauntletLibrary.picturesDone());
    await page.goto("/library/");
    await expect(page.getByTestId("saved-board-name")).toHaveText("P14");

    const full = (await page.getByTestId("canvas").boundingBox())!;
    await page.getByTestId("day-picker-toggle").click();
    await expect(panel(page)).toBeVisible();
    // Beside the board, never over it: the board is narrower, as tall, and starts where the list ends.
    const narrow = await besideBoard(page);
    expect(narrow.width).toBeLessThan(full.width - 200);
    expect(Math.round(narrow.height)).toBe(Math.round(full.height));
    await expect(days(page)).toHaveText(["14 Nov", "12 Nov", "10 Nov"]);
    await expect(outlined(page)).toHaveText("14 Nov");
    await expect(item(page, 2).getByTestId("saved-board-picture")).toHaveAttribute("data-state", "picture", { timeout: 15_000 });

    await item(page, 2).click();
    await expect(page.getByTestId("saved-board-name")).toHaveText("P10");
    await expect(page.getByTestId("canvas").getByText("board P10")).toBeVisible();
    await expect(panel(page)).toBeVisible();
    await expect(outlined(page)).toHaveText("10 Nov");
    await besideBoard(page);

    // Flipping moves the outline.
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("saved-board-name")).toHaveText("P12");
    await expect(outlined(page)).toHaveText("12 Nov");
    await expect(outlined(page)).toHaveCount(1);

    // Closed: the board has its whole width back.
    await page.getByTestId("day-picker-toggle").click();
    await expect(panel(page)).toHaveCount(0);
    await expect.poll(async () => Math.round((await page.getByTestId("canvas").boundingBox())!.width)).toBe(Math.round(full.width));
  });

  test("Escape, the list's ✕ and the Pages button close it and open nothing; a click on the board leaves it open", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS);
    await page.goto("/library/");
    await expect(page.getByTestId("saved-board-name")).toHaveText("P14");
    const toggle = page.getByTestId("day-picker-toggle");

    await toggle.click();
    await expect(panel(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel(page)).toHaveCount(0);

    await toggle.click();
    await expect(panel(page)).toBeVisible();
    const canvas = (await page.getByTestId("canvas").boundingBox())!;
    await page.mouse.click(canvas.x + canvas.width - 60, canvas.y + canvas.height - 60);
    await expect(panel(page)).toBeVisible();
    await page.getByTestId("day-picker-close").click();
    await expect(panel(page)).toHaveCount(0);

    await toggle.click();
    await expect(panel(page)).toBeVisible();
    await toggle.click();
    await expect(panel(page)).toHaveCount(0);
    await expect(page.getByTestId("saved-board-name")).toHaveText("P14");
  });

  test("with 60 copies, only the pictures near the view are read; the open one is in view", async ({ page }) => {
    test.setTimeout(180_000);
    // The whiteboard holds at most 40 pages (tldraw's own limit): one page is saved, and 59 more copies of it are
    // written beside it, each as another page on another day.
    await savedDays(page, [{ name: "Day 1", day: "2026-09-01" }], "test-pick-60");
    await page.evaluate(async () => {
      const root = await navigator.storage.getDirectory();
      const lib = await (await root.getDirectoryHandle("test-pick-60")).getDirectoryHandle("gauntlet-library");
      let one: any = null;
      for await (const e of (lib as any).values()) if (e.name.endsWith(".json")) one = JSON.parse(await (await e.getFile()).text());
      const start = Date.UTC(2026, 8, 1);
      for (let i = 1; i < 60; i++) {
        const day = new Date(start + i * 86_400_000).toISOString().slice(0, 10);
        const pageId = `page:day${i + 1}`;
        const copy = {
          ...one,
          pageId,
          page: `Day ${i + 1}`,
          day,
          content: { ...one.content, pageRecord: { ...one.content.pageRecord, id: pageId, name: `Day ${i + 1}`, meta: { day } }, shapes: one.content.shapes.map((x: any) => ({ ...x, parentId: pageId })) },
        };
        const w = await (await lib.getFileHandle(`day${i + 1}.json`, { create: true })).createWritable();
        await w.write(JSON.stringify(copy));
        await w.close();
      }
    });
    // Open the oldest (1 Sep) by its link, so the open one is far down the panel.
    await page.goto("/library/?date=2026-09-01");
    await expect(page.getByTestId("saved-board-name")).toHaveText("Day 1");
    await page.getByTestId("day-picker-toggle").click();
    await expect(page.getByTestId("pick-day")).toHaveCount(60);
    await expect(outlined(page)).toHaveText("1 Sep");
    await expect(outlined(page)).toBeInViewport();
    const list = page.getByTestId("day-picker-list");
    const read = list.getByTestId("saved-board-picture");
    await expect.poll(() => read.count()).toBeGreaterThan(3);
    await page.waitForTimeout(1_000);
    expect(await read.count()).toBeLessThan(45);
    // The newest is far from the view: not read.
    await expect(item(page, 0).getByTestId("saved-board-picture")).toHaveCount(0);
    // Scrolled to the top, the wheel reads the pictures there.
    const box = (await list.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    for (let i = 0; i < 30; i++) await page.mouse.wheel(0, -600);
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(0);
    await expect(item(page, 0).getByTestId("saved-board-picture")).toHaveCount(1);
    // Scrolling the panel moved nothing on the board.
    await expect(page.getByTestId("saved-board-name")).toHaveText("Day 1");
  });
});
