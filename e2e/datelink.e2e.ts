import { savedDays } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * GT-49: a link for each day. "/library/?date=2026-11-14" opens that day's
 * board; the address follows the flips (Back and bookmarks work); a day
 * with no board opens the closest day with a note; the whiteboard's own
 * "/?date=" (GT-23) opens Saved boards for a day whose page has left the
 * whiteboard. A fresh browser profile per test: nothing is left behind.
 */

const DAYS = [
  { name: "P16", day: "2026-11-16" },
  { name: "P10", day: "2026-11-10" },
  { name: "P13a", day: "2026-11-13" },
  { name: "P13b", day: "2026-11-13" },
];

const name = (page: Page) => page.getByTestId("saved-board-name");
const search = (page: Page) => page.evaluate(() => location.search);

test.describe("GT-49 a link for each day", () => {
  test("?date= opens that day; flipping changes the address; Back returns to the board before", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS);
    await page.goto("/library/?date=2026-11-10");
    await expect(name(page)).toHaveText("P10");
    await expect(page.getByTestId("canvas").getByText("board P10")).toBeVisible();
    await expect(page.getByTestId("saved-board-day-note")).toHaveCount(0);

    await page.keyboard.press("ArrowRight");
    await expect(name(page)).toHaveText("P13a");
    expect(await search(page)).toBe("?date=2026-11-13");
    await page.getByTestId("flip-newer").click();
    await expect(name(page)).toHaveText("P13b");
    expect(await search(page)).toBe("?date=2026-11-13&page=2");
    await page.getByTestId("day-picker-toggle").click();
    await page.getByTestId("pick-day").first().click();
    await expect(name(page)).toHaveText("P16");
    expect(await search(page)).toBe("?date=2026-11-16");

    await page.goBack();
    await expect(name(page)).toHaveText("P13b");
    await page.goBack();
    await expect(name(page)).toHaveText("P13a");
    await page.goForward();
    await expect(name(page)).toHaveText("P13b");

    // A bookmark of a day's second page opens it.
    await page.goto("/library/?date=2026-11-13&page=2");
    await expect(name(page)).toHaveText("P13b");
    // Plain /library/ opens the page where you pick a board (GT-75); the board picked gets its day in the address.
    await page.goto("/library/");
    await expect(page.getByTestId("pick-board")).toBeVisible();
    await expect(name(page)).toHaveCount(0);
    await page.getByTestId("pick-open").last().click();
    await expect(name(page)).toHaveText("P16");
    await expect.poll(() => search(page)).toBe("?date=2026-11-16");
    await page.goBack();
    await expect(page.getByTestId("pick-board")).toBeVisible();
  });

  test("a day with no board shows the closest day with a note", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS);
    await page.goto("/library/?date=2026-11-14");
    await expect(name(page)).toHaveText("P13a");
    await expect(page.getByTestId("saved-board-day-note")).toHaveText("No board on 14 Nov. Showing 13 Nov.");
    // The note goes once you flip.
    await page.keyboard.press("ArrowRight");
    await expect(name(page)).toHaveText("P13b");
    await expect(page.getByTestId("saved-board-day-note")).toHaveCount(0);

    await page.goto("/library/?date=2026-11-15");
    await expect(name(page)).toHaveText("P16");
    await expect(page.getByTestId("saved-board-day-note")).toHaveText("No board on 15 Nov. Showing 16 Nov.");
  });

  test("the whiteboard's /?date= for a day whose page has left it lands on that day in Saved boards", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS);
    // P10 leaves the whiteboard (as a page past the newest ones does); its copy stays.
    const p10 = await page.evaluate(() => {
      const editor = (window as any).editor;
      const p = editor.getPages().find((x: any) => x.name === "P10");
      editor.deletePage(p.id);
      return p.id as string;
    });
    await page.waitForTimeout(700);
    expect((await page.evaluate(() => JSON.parse(localStorage.getItem("gauntlet:library")!))).pages[p10].day).toBe("2026-11-10");

    await page.goto("/?date=2026-11-10");
    await page.waitForURL(/\/library\/\?date=2026-11-10$/);
    await expect(name(page)).toHaveText("P10");

    // A day still in the whiteboard stays in the whiteboard.
    await page.goto("/?date=2026-11-16");
    await page.waitForFunction(() => "editor" in window);
    await expect.poll(() => page.evaluate(() => (window as any).editor.getCurrentPage().name)).toBe("P16");
    expect(new URL(page.url()).pathname).toBe("/");

    // A day no page ever had: the whiteboard's note, as before.
    await page.goto("/?date=2026-11-25");
    await expect(page.getByTestId("day-link-note")).toContainText("No board for 25/11/2026");
    expect(new URL(page.url()).pathname).toBe("/");

    // A page that left before the note kept days: found from its copy in the folder.
    await page.evaluate((id) => {
      const note = JSON.parse(localStorage.getItem("gauntlet:library")!);
      delete note.pages[id].day;
      localStorage.setItem("gauntlet:library", JSON.stringify(note));
    }, p10);
    await page.goto("/?date=2026-11-10");
    await page.waitForURL(/\/library\/\?date=2026-11-10$/);
    await expect(name(page)).toHaveText("P10");
  });
});
