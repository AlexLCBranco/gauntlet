import { expect, test, type Page } from "./test";

/**
 * GT-55 (owner, 2026-12-13): a double-click on a widget never makes a text
 * box; only a double-click on empty page space does
 * (src/whiteboard/noTextOnWidgets.ts). Every widget kind, plus a picture
 * (a Cup table copied from CalendarKit is one), double-clicked near its
 * corner inside, on its edge, and once locked.
 */

test.use({ viewport: { width: 1600, height: 1000 } });

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

const textCount = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "text").length);

/** Puts one `type` on a fresh page at (300, 300) and returns its id. */
const place = (page: Page, type: string, locked = false) =>
  page.evaluate(
    ({ type, locked }) => {
      const e = (window as any).editor;
      e.setEditingShape(null);
      e.setCurrentTool("select");
      e.createPage({ name: `GT-55 ${type}` });
      e.setCurrentPage(e.getPages().at(-1).id);
      let props: Record<string, unknown> = {};
      if (type === "image") {
        const assetId = "asset:gt55";
        if (!e.getAsset(assetId)) {
          e.createAssets([
            { id: assetId, typeName: "asset", type: "image", meta: {}, props: { name: "cup.png", src: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", w: 600, h: 200, mimeType: "image/png", isAnimated: false, fileSize: 70 } },
          ]);
        }
        props = { assetId, w: 600, h: 200 };
      }
      if (type === "calendarkit-slate" || type === "bets-day" || type === "bets-planned" || type === "injuries") props = { date: "2026-12-10" };
      e.createShape({ type, x: 300, y: 300, isLocked: locked, props });
      const s = e.getCurrentPageShapes().find((x: any) => x.type === type);
      e.selectNone();
      return s.id as string;
    },
    { type, locked },
  ) as Promise<string>;

/** The item's box on screen now (a widget may change size once drawn). */
const screenBox = (page: Page, id: string) =>
  page.evaluate((id) => {
    const e = (window as any).editor;
    const b = e.getShapePageBounds(id);
    const a = e.pageToScreen({ x: b.minX, y: b.minY });
    const c = e.pageToScreen({ x: b.maxX, y: b.maxY });
    return { x: a.x, y: a.y, w: c.x - a.x, h: c.y - a.y };
  }, id);

const KINDS = ["calendarkit-slate", "sport-slate", "bets-day", "bets-ladder", "ladder-part", "bets-planned", "injuries", "rosters", "play-check", "angle", "boardkit-board", "boardkit-free-card", "linkkit-map", "player-stats", "rotations", "standings", "web-embed", "image"];

for (const kind of KINDS) {
  test(`GT-55: double-clicking a ${kind} makes no text box`, async ({ page }) => {
    await open(page);
    for (const locked of [false, true]) {
      const id = await place(page, kind, locked);
      await page.waitForTimeout(1500);
      const b = await screenBox(page, id);
      expect(b.w).toBeGreaterThan(20);
      // Its middle, its empty-ish corner inside, then its bottom edge, the
      // pointer resting there first (as a hand does), nothing selected.
      for (const p of [
        { x: b.x + b.w / 2, y: b.y + b.h / 2 },
        { x: b.x + b.w - 6, y: b.y + b.h - 6 },
        { x: b.x + b.w / 2, y: b.y + b.h + 2 },
      ]) {
        await page.evaluate(() => { const e = (window as any).editor; e.setEditingShape(null); e.setCurrentTool("select"); e.selectNone(); });
        await page.mouse.move(p.x, p.y);
        await page.mouse.dblclick(p.x, p.y);
        await page.waitForTimeout(150);
        // Counted before anything else: leaving an empty text box deletes it.
        expect(await textCount(page), `${kind}${locked ? " (locked)" : ""} at ${Math.round(p.x - b.x)},${Math.round(p.y - b.y)}`).toBe(0);
        await page.keyboard.press("Escape");
        await page.keyboard.press("Escape");
      }
    }
  });
}

test("GT-55: double-clicking empty page space still makes one text box", async ({ page }) => {
  await open(page);
  const b = await screenBox(page, await place(page, "calendarkit-slate"));
  await page.mouse.move(b.x + b.w + 120, b.y + 40);
  await page.mouse.dblclick(b.x + b.w + 120, b.y + 40);
  await expect.poll(() => textCount(page)).toBe(1);
});
