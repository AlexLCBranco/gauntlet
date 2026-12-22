import { whiteboardSaved } from "./helpers";
import { GAME_DB, openGameBoard } from "./rostersStandIn";
import { expect, test, type Page } from "./test";

/** GT-88: the Lines widget (src/lines/): lines typed by hand on a game's board, each with its time and a "why". */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const w = (page: Page) => page.getByTestId("lines-widget");
const line = (page: Page, i: number) => w(page).getByTestId("lines-line").nth(i);
const kept = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().find((s: any) => s.type === "lines")?.props) as Promise<{ lines: { text: string; why: string; at: number }[]; w: number; h: number; scale: number }>;
const words = async (page: Page) => (await kept(page)).lines.map((l) => [l.text, l.why]);
const away = (page: Page) => page.mouse.click(150, 800);

/** Nothing in the widget is cut or scrolls, and its box on the page is as tall as what it draws. */
async function whole(page: Page) {
  const r = await w(page).evaluate((el) => ({
    cut: [el, ...el.querySelectorAll("*")].filter((x) => x.scrollHeight > x.clientHeight + 1 && x.clientHeight > 0 && getComputedStyle(x).display !== "inline").map((x) => x.className),
    h: (el as HTMLElement).offsetHeight,
  }));
  expect(r.cut).toEqual([]);
  await expect.poll(async () => Math.abs((await kept(page)).h - r.h * (await kept(page)).scale)).toBeLessThan(1);
}

test("GT-88: type three lines, with and without a why; a click away saves; the time stays on an edit; delete; a reload keeps all", async ({ page }) => {
  // 21 Dec 2026, the game's day, 15:09 in São Paulo
  await openGameBoard(page, new Date("2026-12-21T18:09:00Z"));
  await page.keyboard.press("d");
  await expect(w(page)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("tools.lines")).toHaveAttribute("title", "Lines — D");
  await away(page);

  await w(page).getByTestId("lines-add").click();
  await expect(page.getByTestId("lines-type-text")).toBeFocused();
  // the whiteboard's own keys (r, v, b, Delete) are the text's
  await page.keyboard.type("Cavs ML 1.80 rvb");
  for (let i = 0; i < 4; i++) await page.keyboard.press("Backspace");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("lines-type-text")).toBeFocused();
  await page.keyboard.type("Brunson over 6.5 assists");
  await away(page);
  await expect(page.getByTestId("lines-type-text")).toHaveCount(0);
  expect(await words(page)).toEqual([["Cavs ML 1.80", ""], ["Brunson over 6.5 assists", ""]]);
  await expect(line(page, 0).getByTestId("lines-at")).toHaveText("15:09");
  expect(await page.evaluate(() => (window as any).editor.getCurrentPageShapes().map((s: any) => s.type))).toEqual(["lines"]);

  // a long why, always open
  const why = "Knicks without Brunson can not make 2s, and the Cavs are at home after two days off, so I like them to win it by a lot. ".repeat(2).trim();
  await line(page, 0).getByTestId("lines-why").click();
  await page.keyboard.type(why);
  await whole(page);
  await away(page);
  await expect(line(page, 0).getByTestId("lines-why")).toHaveText(why);
  await whole(page);

  await page.clock.setSystemTime(new Date("2026-12-21T19:30:00Z"));
  await w(page).getByTestId("lines-add").click();
  await page.keyboard.type("Total 221.5");
  await page.keyboard.press("Escape");
  await expect(line(page, 2).getByTestId("lines-at")).toHaveText("16:30");
  // an edit keeps the first time, and is one undo step
  await line(page, 0).getByTestId("lines-text").click();
  await page.keyboard.type(" now 1.75");
  await away(page);
  await expect(line(page, 0).getByTestId("lines-text")).toHaveText("Cavs ML 1.80 now 1.75");
  await expect(line(page, 0).getByTestId("lines-at")).toHaveText("15:09");
  await page.keyboard.press("Control+z");
  await expect(line(page, 0).getByTestId("lines-text")).toHaveText("Cavs ML 1.80");
  // an emptied line gets its words back; "+ line" with nothing typed leaves nothing
  await line(page, 1).getByTestId("lines-text").click();
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Delete");
  await away(page);
  await expect(line(page, 1).getByTestId("lines-text")).toHaveText("Brunson over 6.5 assists");
  await w(page).getByTestId("lines-add").click();
  await page.keyboard.press("Enter");
  await expect(w(page).getByTestId("lines-line")).toHaveCount(3);

  await line(page, 1).getByTestId("lines-delete").click();
  await expect(w(page).getByTestId("lines-line")).toHaveCount(2);
  const all = [["Cavs ML 1.80", why], ["Total 221.5", ""]];
  expect(await words(page)).toEqual(all);
  await whole(page);

  // the next day the lines say which day they are from only when it is not the game's
  await whiteboardSaved(page, GAME_DB);
  await page.reload();
  await expect(line(page, 1)).toBeVisible({ timeout: 20_000 });
  expect(await words(page)).toEqual(all);
  await expect(w(page).getByTestId("lines-at")).toHaveText(["15:09", "16:30"]);
  await page.clock.setSystemTime(new Date("2026-12-22T18:00:00Z"));
  await w(page).getByTestId("lines-add").click();
  await page.keyboard.type("Too late");
  await away(page);
  await expect(w(page).getByTestId("lines-at")).toHaveText(["15:09", "16:30", "22 Dec 15:00"]);
});

test("GT-88: a drag that starts on a line moves the widget and opens nothing; a corner scales it, words and all", async ({ page }) => {
  await openGameBoard(page, new Date("2026-12-21T18:09:00Z"));
  await page.getByTestId("tools.lines").click();
  await expect(w(page)).toBeVisible({ timeout: 20_000 });
  await away(page);
  await w(page).getByTestId("lines-add").click();
  await page.keyboard.type("Cavs ML 1.80");
  await away(page);
  const b = (await w(page).boundingBox())!;
  const t = (await line(page, 0).getByTestId("lines-text").boundingBox())!;
  await page.mouse.move(t.x + 20, t.y + 8);
  await page.mouse.down();
  await page.mouse.move(t.x + 80, t.y + 48, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByTestId("lines-type-text")).toHaveCount(0);
  await expect.poll(async () => Math.round((await w(page).boundingBox())!.x - b.x)).toBe(60);
  const n = (await w(page).boundingBox())!;
  await page.mouse.move(n.x + n.width, n.y + n.height);
  await page.mouse.down();
  await page.mouse.move(n.x + n.width * 1.5, n.y + n.height * 1.5, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await w(page).boundingBox())!.width / n.width).toBeGreaterThan(1.4);
  await whole(page);
});
