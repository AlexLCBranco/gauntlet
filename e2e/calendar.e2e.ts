import { savedDays } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * GT-48: a click on the day at the top of Saved boards opens a month
 * calendar: days with a board lit, the others dim; a click on a day opens
 * it; arrows change month; Esc or its ✕ closes (a click on the board leaves
 * it open: it is beside the board, never over it). Its search keeps
 * lit only the days whose boards have the words, with a short list.
 * (The words a board has, Slate teams included, are unit-tested in
 * src/library/words.test.ts.)
 */

const DAYS = [
  { name: "P16", day: "2026-11-16", text: "Celtics ML" },
  { name: "P30", day: "2026-10-30" },
  { name: "P12", day: "2026-11-12", text: "celtics over" },
  { name: "P14a", day: "2026-11-14" },
  { name: "P14b", day: "2026-11-14" },
  { name: "P10", day: "2026-11-10" },
];

const cal = (page: Page) => page.getByTestId("calendar");
const lit = (page: Page) => cal(page).locator('[data-testid="calendar-day"][data-lit="yes"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-day")));
const openCalendar = async (page: Page) => {
  await page.getByTestId("saved-board-day").click();
  await expect(cal(page)).toBeVisible();
};

test.describe("GT-48 calendar and search to jump to any day", () => {
  test("the calendar lights exactly the days with boards; a click opens a day; arrows change month; Esc and its ✕ close it, a click on the board does not", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS);
    await page.goto("/library/");
    await expect(page.getByTestId("saved-board-name")).toHaveText("P16");
    await openCalendar(page);
    await expect(page.getByTestId("calendar-month")).toHaveText("November 2026");
    expect(await lit(page)).toEqual(["2026-11-10", "2026-11-12", "2026-11-14", "2026-11-16"]);
    await expect(cal(page).locator('[data-day="2026-11-11"]')).toBeDisabled();

    await cal(page).locator('[data-day="2026-11-12"]').click();
    await expect(cal(page)).toHaveCount(0);
    await expect(page.getByTestId("saved-board-name")).toHaveText("P12");
    await expect(page.getByTestId("canvas").getByText("board P12 celtics over")).toBeVisible();

    // A day with two pages opens its first.
    await openCalendar(page);
    await cal(page).locator('[data-day="2026-11-14"]').click();
    await expect(page.getByTestId("saved-board-day")).toHaveText("Sat 14 Nov · 1 of 2");

    await openCalendar(page);
    await page.getByTestId("calendar-prev").click();
    await expect(page.getByTestId("calendar-month")).toHaveText("October 2026");
    expect(await lit(page)).toEqual(["2026-10-30"]);
    await page.getByTestId("calendar-next").click();
    await page.getByTestId("calendar-next").click();
    await expect(page.getByTestId("calendar-month")).toHaveText("December 2026");
    expect(await lit(page)).toEqual([]);

    await page.keyboard.press("Escape");
    await expect(cal(page)).toHaveCount(0);
    await openCalendar(page);
    const box = (await page.getByTestId("canvas").boundingBox())!;
    await page.mouse.click(box.x + 200, box.y + box.height - 60);
    await expect(cal(page)).toBeVisible();
    await page.getByTestId("calendar-close").click();
    await expect(cal(page)).toHaveCount(0);
    await expect(page.getByTestId("saved-board-day")).toHaveText("Sat 14 Nov · 1 of 2");
  });

  test("a search keeps lit only the days whose boards have the words, and its list opens the board", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS);
    const site = new URL(page.url()).origin;
    await page.goto("/library/");
    await expect(page.getByTestId("saved-board-name")).toHaveText("P16");
    await page.waitForLoadState("networkidle");
    const asked: string[] = [];
    page.on("request", (r) => r.url().startsWith(site) && asked.push(r.url()));
    await openCalendar(page);
    const search = page.getByTestId("calendar-search");
    await expect(search).toBeFocused();
    await search.fill("celtics");
    expect(await lit(page)).toEqual(["2026-11-12", "2026-11-16"]);
    await expect(page.getByTestId("calendar-hit")).toHaveText(["16 Nov · P16", "12 Nov · P12"]);
    // Typing in the search never flips.
    await search.press("ArrowLeft");
    await expect(page.getByTestId("saved-board-name")).toHaveText("P16");

    // The day written another way.
    await search.fill("14/11");
    expect(await lit(page)).toEqual(["2026-11-14"]);
    await expect(page.getByTestId("calendar-hit")).toHaveText(["14 Nov · P14b", "14 Nov · P14a"]);
    await search.fill("football");
    expect(await lit(page)).toEqual([]);
    await expect(page.getByTestId("calendar-hits")).toContainText('No board has "football"');

    await search.fill("Celtics over");
    await page.getByTestId("calendar-hit").click();
    await expect(cal(page)).toHaveCount(0);
    await expect(page.getByTestId("saved-board-name")).toHaveText("P12");
    // Read from the folder: nothing asked of the site.
    expect(asked).toEqual([]);
  });
});
