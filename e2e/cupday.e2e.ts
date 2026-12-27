import { expect, test, type Page } from "./test";

/**
 * GT-56: an NBA Cup table pasted from CalendarKit's "Copy as image" carries its day (CK-76: a
 * `web application/x-gauntlet-day` entry beside the PNG). The picture keeps it, and a page with only that
 * picture gets the table's day; a Slate on the page still wins. A page made right after it starts with
 * that day. The clipboard here is written the way CalendarKit writes it.
 */

const GAUNTLET_DAY_TYPE = "web application/x-gauntlet-day";

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

/** A new empty page, shown. */
const newPage = (page: Page, name: string) =>
  page.evaluate((name) => {
    const e = (window as any).editor;
    e.createPage({ name });
    const id = e.getPages().at(-1).id;
    e.setCurrentPage(id);
    return id as string;
  }, name);

/** Puts a small PNG on the clipboard, with CalendarKit's day entry when `day` is given. */
const copyPicture = (page: Page, day?: string) =>
  page.evaluate(
    async ({ day, type }) => {
      const c = document.createElement("canvas");
      c.width = 120;
      c.height = 80;
      const g = c.getContext("2d")!;
      g.fillStyle = "#1d428a";
      g.fillRect(0, 0, 120, 80);
      const png = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));
      const items: Record<string, Blob> = { "image/png": png };
      if (day) items[type] = new Blob([JSON.stringify({ gauntlet: "day", v: 1, day, what: "cup" })], { type: "application/x-gauntlet-day" });
      await navigator.clipboard.write([new ClipboardItem(items)]);
    },
    { day, type: GAUNTLET_DAY_TYPE },
  );

/** Ctrl+V over the page; waits for the picture. Returns its meta. */
async function paste(page: Page) {
  const count = () => page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "image").length);
  const before = await count();
  await page.mouse.move(700, 450);
  await page.keyboard.press("Control+v");
  await expect.poll(count).toBe(before + 1);
}

const pictureDays = (page: Page) =>
  page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "image").map((s: any) => s.meta.day ?? null));

test.describe("GT-56 the NBA Cup table counts for the page's day", () => {
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  });

  test("a page with only the Cup table shows the table's day, after a reload too; the next page starts with it", async ({ page }) => {
    await open(page);
    // the first page is of an older day, so the Cup page is the last (pages go by day, GT-139)
    await page.evaluate(() => {
      const e = (window as any).editor;
      e.updatePage({ id: e.getPages()[0].id, meta: { day: "2026-11-01" } });
    });
    await newPage(page, "Cup page");
    await copyPicture(page, "2026-11-25");
    await paste(page);
    await expect.poll(() => pictureDays(page)).toEqual(["2026-11-25"]);
    await expect(page.getByTestId("page-day")).toHaveText("Day: Wed 25 Nov 2026");
    await expect(page.getByTestId("page-day")).toHaveAttribute("data-from", "widget");

    // Copy / paste of the picture on the whiteboard keeps its day.
    await page.evaluate(() => {
      const e = (window as any).editor;
      e.select(e.getCurrentPageShapes().find((s: any) => s.type === "image").id);
    });
    await page.keyboard.press("Control+d");
    await expect.poll(() => pictureDays(page)).toEqual(["2026-11-25", "2026-11-25"]);

    await page.waitForTimeout(1_000);
    await page.reload();
    await page.waitForFunction(() => "editor" in window);
    await expect(page.getByTestId("page-day")).toHaveAttribute("data-day", "2026-11-25");

    // The › button on the last page makes a new one: a second page for the same day.
    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.getByTestId("page-day")).toHaveAttribute("data-day", "2026-11-25");
    expect(await page.evaluate(() => (window as any).editor.getCurrentPage().meta.made)).toBe("2026-11-25");
  });

  test("a Slate wins over the Cup table; a picture copied from anywhere else has no day", async ({ page }) => {
    await open(page);
    const id = await newPage(page, "Slate page");
    await page.evaluate((id) => void (window as any).editor.createShape({ type: "calendarkit-slate", parentId: id, x: 900, y: 100, props: { date: "2026-11-27" } }), id);
    await copyPicture(page, "2026-11-25");
    await paste(page);
    await expect.poll(() => pictureDays(page)).toEqual(["2026-11-25"]);
    await expect(page.getByTestId("page-day")).toHaveAttribute("data-day", "2026-11-27");

    await newPage(page, "Plain picture");
    await copyPicture(page);
    await paste(page);
    // Give a late day the time it would need: none comes.
    await page.waitForTimeout(500);
    expect(await pictureDays(page)).toEqual([null]);
    await expect(page.getByTestId("page-day")).toHaveAttribute("data-from", "made");
  });
});
