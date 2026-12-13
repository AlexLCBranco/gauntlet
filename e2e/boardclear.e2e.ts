import { savedDays } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * Saved boards never covers the board (owner, 2026-12-13): the arrows to the day before and after sit in the bar,
 * the Pages list and the calendar open down the left side, ⚙ down the right side, and Add changes' pens get a row of
 * their own under the bar. Each of them is checked against the board's box: none overlaps it.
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

test.describe("Saved boards: nothing covers the board", () => {
  test("the arrows, the Pages list, the calendar, the settings and the pens all sit beside the board", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS);
    await page.goto("/library/?date=2026-11-12");
    await expect(page.getByTestId("saved-board-name")).toHaveText("P12");
    const full = await board(page);

    // The arrows: in the bar.
    await clear(page, "flip-older");
    await clear(page, "flip-newer");
    await page.getByTestId("flip-newer").click();
    await expect(page.getByTestId("saved-board-name")).toHaveText("P14");
    // The newest: no arrow to the day after, and the day stays where it was.
    await expect(page.getByTestId("flip-newer")).toHaveCount(0);
    await clear(page, "flip-older");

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

    // Add changes: the pens in their own row, under the bar.
    await page.getByTestId("saved-board-add-changes").click();
    await clear(page, "saved-board-pens");
    await page.getByTestId("saved-board-add-changes").click();
    await expect(page.getByTestId("saved-board-pens")).toHaveCount(0);
  });
});
