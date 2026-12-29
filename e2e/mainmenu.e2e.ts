import { openFilesMenu } from "./helpers";
import { expect, test, type Page } from "./test";

/**
 * GT-150: the main menu (☰). "Library" (once "Saved boards") is first, alone and highlighted; then the boards of games
 * and ladders, this page, adding a board or a map, "Files" with what is rarely used, and tldraw's own lines with the
 * language inside Preferences. What the moved lines do is tested where it always was (archive, excalidraw, whiteboard);
 * here Export and the language, which no other test clicks.
 */

const MENU = [
  ["Library"],
  ["Game and ladder boards"],
  ["Keep this page in the whiteboard", "Move to Library", "Clear page"],
  ["Add existing board…", "Add existing map…"],
  ["Files"],
  ["Edit", "View", "Preferences", "Keyboard shortcuts"],
];

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

/** The lines of an open menu, group by group (without their keys). */
const lines = (page: Page, menu: string) =>
  page.locator(menu).evaluate((el) =>
    [...el.querySelectorAll(".tlui-menu__group")].map((g) => [...g.querySelectorAll(".tlui-button__label")].map((l) => (l as HTMLElement).innerText.trim())),
  );

test("Library is first, highlighted, and opens the library; the rest is in its order", async ({ page, context }, info) => {
  await open(page);
  await page.getByTestId("main-menu.button").click();
  await expect(page.getByTestId("main-menu.library")).toBeVisible();
  expect(await lines(page, ".tlui-menu")).toEqual(MENU);
  await page.screenshot({ path: info.outputPath("menu.png") });

  const look = (id: string) =>
    page.getByTestId(id).evaluate((el) => {
      const label = getComputedStyle(el.querySelector(".tlui-button__label")!);
      return { weight: Number(label.fontWeight), color: label.color, icon: !!el.querySelector(".tlui-icon") };
    });
  const library = await look("main-menu.library");
  const other = await look("main-menu.clear-page");
  expect(library.weight).toBeGreaterThanOrEqual(700);
  expect(library.icon).toBe(true);
  expect(library.color).toBe("rgb(168, 165, 255)");
  expect(other.color).not.toBe(library.color);
  expect(other.weight).toBeLessThan(700);

  const [tab] = await Promise.all([context.waitForEvent("page"), page.getByRole("menuitem").first().click()]);
  await expect(tab).toHaveURL(/\/library\/$/);
  await expect(tab).toHaveTitle("Library — Gauntlet");
  await expect(tab.locator("body")).not.toContainText("Saved boards");
  await tab.close();
});

test("Files holds the file lines, the backups and Export, which still saves the page as a picture", async ({ page }, info) => {
  await open(page);
  await page.evaluate(() => void (window as any).editor.createShapes([{ type: "geo", x: 300, y: 300, props: { w: 100, h: 80 } }]));
  await openFilesMenu(page);
  const files = (await lines(page, `[data-testid="main-menu-sub.files-content"]`)).flat();
  expect(files.slice(0, 4)).toEqual(["Save board to file", "Open board file…", "Import Excalidraw file…", "Backups"]);
  expect(files).toHaveLength(5);
  expect(files[4]).toMatch(/^Export/);
  await page.screenshot({ path: info.outputPath("files.png") });
  await page.getByTestId("main-menu-sub.export-all-as-button").click();
  const download = page.waitForEvent("download");
  await page.getByTestId("main-menu.export-all-as-svg").click();
  expect((await download).suggestedFilename()).toMatch(/\.svg$/);
});

test("the language is inside Preferences and still changes", async ({ page }) => {
  await open(page);
  await page.getByTestId("main-menu.button").click();
  await page.getByTestId("main-menu-sub.preferences-button").click();
  await page.getByRole("menuitem", { name: "Language" }).click();
  await page.getByRole("menuitemcheckbox", { name: "Português - Brasil" }).click();
  await expect.poll(() => page.evaluate(() => (window as any).editor.user.getLocale())).toBe("pt-br");
});
