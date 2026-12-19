import { openNewest, savedDays } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * GT-46: in Saved boards a board fills the screen (here the newest, picked on the page before it, GT-75), and
 * flips day by day: ← → keys and the big arrows. The boards are pages of
 * this test's whiteboard, each with a day set by hand (GT-43), saved to a
 * folder in the browser's private file system (OPFS: the folder picker
 * can't be clicked by a test). A fresh browser profile: nothing is left.
 */

const DAYS = [
  { name: "P20", day: "2026-11-20" },
  { name: "P10", day: "2026-11-10" },
  { name: "P14a", day: "2026-11-14" },
  { name: "P14b", day: "2026-11-14" },
  { name: "P12", day: "2026-11-12" },
  { name: "P16", day: "2026-11-16" },
];

const title = (page: Page) => page.getByTestId("saved-board-day");
/** The board shown is this page's (its text is on the canvas, and the day on top). */
async function showing(page: Page, name: string, day: string) {
  await expect(page.getByTestId("saved-board-name")).toHaveText(name);
  await expect(title(page)).toHaveText(day);
  await expect(page.getByTestId("canvas").getByText(`board ${name}`)).toBeVisible();
}

test.describe("GT-46 Saved boards flips day by day", () => {
  test("the newest board, filling the screen; keys and arrows flip in day order, two pages on one day 1 of 2 then 2 of 2", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS);
    await openNewest(page);
    await showing(page, "P20", "Fri 20 Nov 2026");
    await expect(page).toHaveTitle("Fri 20 Nov 2026 — Saved boards");
    // The newest: no arrow to the right.
    await expect(page.getByTestId("flip-newer")).toHaveCount(0);
    await expect(page.getByTestId("flip-older")).toBeVisible();

    await page.keyboard.press("ArrowLeft");
    await showing(page, "P16", "Mon 16 Nov 2026");
    await page.getByTestId("flip-older").click();
    await showing(page, "P14b", "Sat 14 Nov · 2 of 2");
    await page.keyboard.press("ArrowLeft");
    await showing(page, "P14a", "Sat 14 Nov · 1 of 2");
    await page.keyboard.press("ArrowRight");
    await showing(page, "P14b", "Sat 14 Nov · 2 of 2");
    await page.getByTestId("flip-newer").click();
    await showing(page, "P16", "Mon 16 Nov 2026");
    for (const [name, day] of [
      ["P14b", "Sat 14 Nov · 2 of 2"],
      ["P14a", "Sat 14 Nov · 1 of 2"],
      ["P12", "Thu 12 Nov 2026"],
      ["P10", "Tue 10 Nov 2026"],
    ]) {
      await page.keyboard.press("ArrowLeft");
      await showing(page, name!, day!);
    }
    // The oldest: no arrow to the left, and ← does nothing.
    await expect(page.getByTestId("flip-older")).toHaveCount(0);
    await page.keyboard.press("ArrowLeft");
    await showing(page, "P10", "Tue 10 Nov 2026");
    // Still look-only after the flips.
    expect(await page.evaluate(() => (window as any).editor.getIsReadonly())).toBe(true);
    expect(await page.evaluate(() => (window as any).editor.getCurrentPageShapes().length)).toBe(1);
  });

  test("← → move the cursor in a text being typed in Add changes, and don't flip", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS.slice(0, 2));
    await openNewest(page);
    await showing(page, "P20", "Fri 20 Nov 2026");
    await page.getByTestId("saved-board-add-changes").click();
    await page.getByTestId("saved-board-pen-text").click();
    const box = (await page.getByTestId("canvas").boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height - 120);
    await expect.poll(() => page.evaluate(() => !!(window as any).editor.getEditingShapeId())).toBe(true);
    await page.keyboard.type("ac");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.type("b");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await showing(page, "P20", "Fri 20 Nov 2026");
    await page.keyboard.press("Escape");
    await expect.poll(() => page.evaluate(() => (window as any).editor.getCurrentPageShapes().some((s: any) => JSON.stringify(s.props.richText ?? "").includes("abc")))).toBe(true);
    // Not typing any more: ← flips (marking turns off).
    await page.evaluate(() => void (window as any).editor.selectNone());
    await page.keyboard.press("ArrowLeft");
    await showing(page, "P10", "Tue 10 Nov 2026");
    await expect(page.getByTestId("saved-board-pens")).toHaveCount(0);
  });

  test("flipping 5 boards asks the site for nothing more than one open board", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, DAYS);
    await openNewest(page);
    await showing(page, "P20", "Fri 20 Nov 2026");
    await page.waitForLoadState("networkidle");
    const site = new URL(page.url()).origin;
    const asked: string[] = [];
    page.on("request", (r) => r.url().startsWith(site) && asked.push(r.url()));
    for (const [name, day] of [
      ["P16", "Mon 16 Nov 2026"],
      ["P14b", "Sat 14 Nov · 2 of 2"],
      ["P14a", "Sat 14 Nov · 1 of 2"],
      ["P12", "Thu 12 Nov 2026"],
      ["P10", "Tue 10 Nov 2026"],
    ]) {
      await page.keyboard.press("ArrowLeft");
      await showing(page, name!, day!);
    }
    await page.waitForTimeout(500);
    expect(asked).toEqual([]);
  });
});
