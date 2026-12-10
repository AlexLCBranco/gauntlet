import { answer, openBoard, place, shapeOf, standIn, titles, widget } from "./betsStandIn";
import { whiteboardSaved } from "./helpers";
import { expect, test, type Page } from "./test";

/**
 * GT-38: the Bets widget's day changes like a Slate's: the Slate's ‹ date › bar above its corner while it alone is
 * selected, and ← / →. One undo step, saved with the widget, and a day with no bets keeps the arrows.
 * bettracker is the stand-in (e2e/betsStandIn.ts).
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1600, height: 1000 } });

const NOON = new Date("2026-12-08T15:00:00Z");
const select = (page: Page) => page.evaluate(() => void (window as any).editor.select("shape:bets"));
const dateOf = async (page: Page) => (await shapeOf(page))!.props.date;

test("‹ › and ← / → change the day and its cards; one undo brings the old day back; a reload keeps the new one; an empty day keeps both arrows", async ({ page }) => {
  await page.clock.install({ time: NOON });
  const s = await standIn(page, { "2026-12-07": answer("2026-12-07", 2, "Mon"), "2026-12-08": answer("2026-12-08", 3, "Tue") });
  await openBoard(page);
  await place(page, "2026-12-07", "shape:bets", { x: 400, y: 300 });
  await expect(widget(page)).toHaveAttribute("data-state", "ready");

  // not selected: no bar; selected alone: the Slate's bar, with only the arrows and the day
  const bar = page.getByTestId("slate-date-bar");
  await expect(bar).toHaveCount(0);
  await select(page);
  await expect(bar).toBeVisible();
  await expect(bar.getByTestId("slate-date")).toHaveText("Mon, Dec 7, 2026");
  await expect(bar.getByTestId("slate-prev")).toHaveAttribute("title", "Previous day (←)");
  await expect(bar.getByTestId("slate-next")).toHaveAttribute("title", "Next day (→)");
  await expect(bar.getByTestId("slate-scores")).toHaveCount(0);
  await expect(bar.getByTestId("slate-notes")).toHaveCount(0);
  // above the widget's top-left corner, as a Slate's
  const wb = (await page.locator('[id="shape:bets"]').boundingBox())!;
  const bb = (await bar.boundingBox())!;
  expect(bb.y + bb.height).toBeLessThanOrEqual(wb.y + 1);
  expect(Math.abs(bb.x - wb.x)).toBeLessThan(12);

  // › : the next day, its cards and title
  await bar.getByTestId("slate-next").click();
  await expect.poll(() => dateOf(page)).toBe("2026-12-08");
  await expect(widget(page).getByTestId("bets-title")).toHaveText("Bets · 08/12/2026");
  await expect.poll(() => titles(page)).toEqual(["Tue 1", "Tue 2", "Tue 3"]);
  await expect(bar.getByTestId("slate-date")).toHaveText("Tue, Dec 8, 2026");

  // one undo step brings the old day back (and its cards, kept in this browser: at once)
  s.hold = new Promise(() => {}); // bettracker now never answers
  await page.keyboard.press("Control+z");
  await expect.poll(() => dateOf(page)).toBe("2026-12-07");
  await expect.poll(() => titles(page)).toEqual(["Mon 1", "Mon 2"]);
  s.hold = null;
  await page.keyboard.press("Control+Shift+z");
  await expect.poll(() => dateOf(page)).toBe("2026-12-08");

  // → : a day with no bets says so and keeps both arrows; ← goes back
  await select(page);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => dateOf(page)).toBe("2026-12-09");
  await expect(widget(page)).toHaveAttribute("data-state", "empty");
  await expect(widget(page).getByTestId("bets-message")).toHaveText("No bets on 09/12");
  await expect(bar.getByTestId("slate-prev")).toBeVisible();
  await expect(bar.getByTestId("slate-next")).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => dateOf(page)).toBe("2026-12-08");
  // Shift+← still nudges the widget (as on a Slate), the day stays
  const x = (await shapeOf(page))!.x;
  await page.keyboard.press("Shift+ArrowLeft");
  await expect.poll(async () => (await shapeOf(page))!.x).toBeLessThan(x);
  expect(await dateOf(page)).toBe("2026-12-08");

  // a reload keeps the new day
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(widget(page)).toHaveAttribute("data-date", "2026-12-08");
  await expect.poll(() => titles(page)).toEqual(["Tue 1", "Tue 2", "Tue 3"]);
});
