import { expect, test, type Page } from "./test";

/**
 * GT-42: the owner's apps are written with a capital K ("BoardKit",
 * "LinkKit", "CalendarKit", "FootyKit", ...) in every text he reads: the
 * whiteboard, its menus, each widget picker, the backup page and Saved
 * boards. Addresses (/boardkit/) are not text he reads and stay as they are.
 * Fresh, empty browser profile.
 */

test.use({ viewport: { width: 1600, height: 1000 } });

const OLD = /\b(Boardkit|Linkkit|Calendarkit|Footykit|Backlogkit|Rotationkit|Vennkit|boardkit|linkkit|calendarkit|footykit|backlogkit|rotationkit|vennkit)\b/;

/** Every text on show: the page's own text and the hover texts and names of what is on it. */
const shownText = (page: Page) =>
  page.evaluate(() => {
    const own = [...document.querySelectorAll("[title], [aria-label], [placeholder]")].flatMap((el) => ["title", "aria-label", "placeholder"].map((a) => el.getAttribute(a) ?? ""));
    return [document.body.innerText, ...own, document.title].join("\n");
  });

async function noOldNames(page: Page, where: string) {
  const text = await shownText(page);
  const found = text.split("\n").filter((l) => OLD.test(l));
  expect(found, `old spelling on ${where}`).toEqual([]);
  return text;
}

/** The main menu's "Add existing board…" / "Add existing map…": the list of them. */
async function openList(page: Page, item: string, list: string) {
  await page.getByTestId("main-menu.button").click();
  await page.getByRole("menuitem", { name: item }).click();
  await expect(page.getByTestId(list)).toBeVisible();
}

test("the whiteboard, its menus and every widget picker write the apps with a capital K", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await noOldNames(page, "the whiteboard");

  await openList(page, "Add existing board…", "board-picker");
  expect(await noOldNames(page, "the Board picker")).toContain("BoardKit boards");
  await page.keyboard.press("Escape");

  await openList(page, "Add existing map…", "map-picker");
  expect(await noOldNames(page, "the Map picker")).toContain("LinkKit maps");
  await page.keyboard.press("Escape");

  await page.getByTestId("tools.slate").click();
  await expect(page.getByTestId("slate-kinds")).toBeVisible();
  await noOldNames(page, "the Slate picker");
  await page.keyboard.press("Escape");

  await page.getByTestId("tools.stats").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await noOldNames(page, "the Stats picker");
  await page.keyboard.press("Escape");

  await page.getByTestId("tools.more-button").click();
  await noOldNames(page, "the toolbar's More menu");
  await page.keyboard.press("Escape");

  await page.getByTestId("main-menu.button").click();
  await expect(page.locator(".tlui-menu").first()).toBeVisible();
  await noOldNames(page, "the main menu");
  await page.keyboard.press("Escape");
});

test("the backup page and Saved boards write the apps with a capital K", async ({ page }) => {
  await page.goto("/backup/");
  await expect(page.locator("body")).toContainText("BoardKit");
  await noOldNames(page, "the backup page");

  await page.goto("/library/");
  await expect(page.locator("body")).not.toBeEmpty();
  await page.waitForLoadState("networkidle");
  await noOldNames(page, "Saved boards");
});
