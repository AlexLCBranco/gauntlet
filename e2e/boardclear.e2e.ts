import { savedDays } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * In Saved boards only the top line lies over the board (GT-74): the arrows to the day before and after sit in it, and
 * Add changes' pens right under it. The Pages list and the calendar open down the left side, ⚙ down the right side:
 * each of them is checked against the board's box, and none overlaps it (owner, 2026-12-13).
 */

const DAYS = [
  { name: "P10", day: "2026-11-10" },
  { name: "P12", day: "2026-11-12" },
  { name: "P14", day: "2026-11-14" },
];

type Box = { x: number; y: number; width: number; height: number };
const overlaps = (a: Box, b: Box) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;
const board = async (page: Page) => (await page.getByTestId("canvas").boundingBox())!;

/** `testId` is on screen and nothing of it is over the board. */
async function clear(page: Page, testId: string) {
  const el = page.getByTestId(testId);
  await expect(el).toBeVisible();
  const box = (await el.boundingBox())!;
  const b = await board(page);
  expect(overlaps(box, b), `${testId} ${JSON.stringify(box)} is over the board ${JSON.stringify(b)}`).toBe(false);
}

/** `testId` is inside the top line. */
async function inLine(page: Page, testId: string) {
  await expect(page.getByTestId("saved-board-line").getByTestId(testId)).toBeVisible();
}

test.describe("Saved boards: no side panel covers the board", () => {
  test("the arrows are in the line; the Pages list, the calendar and the settings sit beside the board; the pens under the line", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS);
    await page.goto("/library/?date=2026-11-12");
    await expect(page.getByTestId("saved-board-name")).toHaveText("P12");
    const full = await board(page);

    // The arrows: in the bar.
    await inLine(page, "flip-older");
    await inLine(page, "flip-newer");
    await page.getByTestId("flip-newer").click();
    await expect(page.getByTestId("saved-board-name")).toHaveText("P14");
    // The newest: no arrow to the day after, and the day stays where it was.
    await expect(page.getByTestId("flip-newer")).toHaveCount(0);
    await inLine(page, "flip-older");

    // Each side panel: beside the board, which gets narrower and has its width back once the panel closes.
    for (const [open, panel, close] of [
      ["day-picker-toggle", "day-picker", "day-picker-close"],
      ["saved-board-day", "calendar", "calendar-close"],
      ["saved-boards-settings", "saved-boards-settings-panel", "saved-boards-settings-close"],
    ] as const) {
      await page.getByTestId(open).click();
      await clear(page, panel);
      expect((await board(page)).width).toBeLessThan(full.width - 200);
      await page.getByTestId(close).click();
      await expect(page.getByTestId(panel)).toHaveCount(0);
      await expect.poll(async () => Math.round((await board(page)).width)).toBe(Math.round(full.width));
    }

    // Pages and the calendar share the left side: opening one closes the other.
    await page.getByTestId("day-picker-toggle").click();
    await page.getByTestId("saved-board-day").click();
    await expect(page.getByTestId("calendar")).toBeVisible();
    await expect(page.getByTestId("day-picker")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("calendar")).toHaveCount(0);

    // Add changes: the pens in a small row right under the line; the board stays where it is.
    await page.getByTestId("saved-board-add-changes").click();
    const pens = (await page.getByTestId("saved-board-pens").boundingBox())!;
    const line = (await page.getByTestId("saved-board-line").boundingBox())!;
    expect(pens.y).toBeGreaterThanOrEqual(line.y + line.height);
    expect(pens.y).toBeLessThan(line.y + line.height + 12);
    expect(await board(page)).toEqual(full);
    await page.getByTestId("saved-board-add-changes").click();
    await expect(page.getByTestId("saved-board-pens")).toHaveCount(0);
  });
});
