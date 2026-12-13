import { savedDays } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * GT-47: the strip of days along the bottom of Saved boards: a small picture
 * per board, the day under it, the open one outlined. A click opens a board;
 * "Hide days" and ↓ / ↑ hide and show the row, remembered. Only the pictures
 * near the visible part of the row are read.
 */

const DAYS = [
  { name: "P10", day: "2026-11-10" },
  { name: "P12", day: "2026-11-12" },
  { name: "P14", day: "2026-11-14" },
];

const item = (page: Page, i: number) => page.getByTestId("strip-day").nth(i);
const outlined = (page: Page) => page.locator('[data-testid="strip-day"][aria-current="true"]');

test.describe("GT-47 a strip of days along the bottom", () => {
  test("clicking a picture opens that board and outlines it; flipping moves the outline", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS);
    await page.goto("/library/");
    await expect(page.getByTestId("strip-day")).toHaveCount(3);
    await expect(page.getByTestId("strip-day")).toHaveText(["10 Nov", "12 Nov", "14 Nov"]);
    await expect(outlined(page)).toHaveText("14 Nov");
    // Each shows its picture.
    await expect(item(page, 0).getByTestId("saved-board-picture")).toHaveAttribute("data-state", "picture", { timeout: 15_000 });

    await item(page, 0).click();
    await expect(page.getByTestId("saved-board-name")).toHaveText("P10");
    await expect(page.getByTestId("canvas").getByText("board P10")).toBeVisible();
    await expect(outlined(page)).toHaveText("10 Nov");
    await expect(outlined(page)).toHaveCount(1);

    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("saved-board-name")).toHaveText("P12");
    await expect(outlined(page)).toHaveText("12 Nov");
  });

  test("a picture that can't be drawn (damaged, or read half written) shows the plain tile with the day", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS, "test-strip-bad");
    // The whiteboard writes the pictures after its save: then one is spoilt.
    await page.evaluate(() => (window as any).gauntletLibrary.picturesDone());
    await page.evaluate(async () => {
      const root = await navigator.storage.getDirectory();
      const lib = await (await root.getDirectoryHandle("test-strip-bad")).getDirectoryHandle("gauntlet-library");
      const id = (window as any).editor.getPages()[0].id.replace(/^page:/, "");
      const w = await (await lib.getFileHandle(`${id}.webp`, { create: true })).createWritable();
      await w.write(new Uint8Array([1, 2, 3, 4]));
      await w.close();
    });
    await page.goto("/library/");
    await expect(item(page, 0).getByTestId("saved-board-picture")).toHaveAttribute("data-state", "tile");
    await expect(item(page, 0).getByTestId("saved-board-picture")).toHaveText("10 Nov");
    await expect(item(page, 1).getByTestId("saved-board-picture")).toHaveAttribute("data-state", "picture", { timeout: 15_000 });
  });

  test("Hide days and Show days, by button and by key, survive a reload", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS);
    await page.goto("/library/");
    const strip = page.getByTestId("day-strip");
    await expect(strip).toBeVisible();
    const canvasHeight = async () => (await page.getByTestId("canvas").boundingBox())!.height;
    const withStrip = await canvasHeight();

    await page.getByTestId("strip-toggle").click();
    await expect(strip).toHaveCount(0);
    await expect.poll(canvasHeight).toBeGreaterThan(withStrip + 40);
    await page.reload();
    await expect(page.getByTestId("saved-board-name")).toHaveText("P14");
    await expect(strip).toHaveCount(0);
    await page.getByTestId("strip-toggle").click();
    await expect(strip).toBeVisible();

    await page.keyboard.press("ArrowDown");
    await expect(strip).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId("saved-board-name")).toHaveText("P14");
    await expect(strip).toHaveCount(0);
    await page.keyboard.press("ArrowUp");
    await expect(strip).toBeVisible();
    await page.reload();
    await expect(strip).toBeVisible();
  });

  test("with 60 copies, only the pictures near the view are read", async ({ page }) => {
    test.setTimeout(180_000);
    // The whiteboard holds at most 40 pages (tldraw's own limit): one page is saved, and 59 more copies of it are
    // written beside it, each as another page on another day.
    await savedDays(page, [{ name: "Day 1", day: "2026-09-01" }], "test-strip-60");
    await page.evaluate(async () => {
      const root = await navigator.storage.getDirectory();
      const lib = await (await root.getDirectoryHandle("test-strip-60")).getDirectoryHandle("gauntlet-library");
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
    await page.goto("/library/");
    await expect(page.getByTestId("strip-day")).toHaveCount(60);
    await expect(outlined(page)).toHaveText("30 Oct");
    const read = page.getByTestId("day-strip").getByTestId("saved-board-picture");
    await expect.poll(() => read.count()).toBeGreaterThan(3);
    await page.waitForTimeout(1_000);
    const first = await read.count();
    expect(first).toBeLessThan(40);
    // The oldest is far from the view: not read.
    await expect(item(page, 0).getByTestId("saved-board-picture")).toHaveCount(0);
    // Scrolled to the start, the wheel reads the pictures there.
    const row = page.getByTestId("day-strip-row");
    const box = (await row.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    for (let i = 0; i < 40; i++) await page.mouse.wheel(0, -600);
    await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBe(0);
    await expect(item(page, 0).getByTestId("saved-board-picture")).toHaveCount(1);
    // Dragging the row scrolls it too, and opens nothing.
    await page.mouse.move(box.x + box.width - 40, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 40, box.y + box.height / 2, { steps: 10 });
    await page.mouse.up();
    await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(200);
    await expect(page.getByTestId("saved-board-name")).toHaveText("Day 60");
  });
});
