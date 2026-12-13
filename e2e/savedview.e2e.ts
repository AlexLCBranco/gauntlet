import { savedDays } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * Saved boards shows a board as the whiteboard does (owner, 2026-12-13): it opens at 100% with the page's
 * top-left corner in the corner, and the view stays on the page: you can't scroll off into empty space.
 * Boards saved to a folder in the browser's private file system (see savedDays). A fresh browser profile.
 */

const camera = (page: Page) => page.evaluate(() => { const c = (window as any).editor.getCamera(); return { x: Math.round(c.x) + 0, y: Math.round(c.y) + 0, z: c.z }; });
const view = (page: Page) => page.evaluate(() => { const b = (window as any).editor.getViewportPageBounds(); return { x: Math.round(b.x) + 0, maxY: b.y + b.h }; });

async function wheel(page: Page, dx: number, dy: number) {
  const box = (await page.getByTestId("canvas").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 6; i++) await page.mouse.wheel(dx, dy);
  await page.waitForTimeout(300);
}

test.describe("Saved boards: the view stays on the page, as on the whiteboard", () => {
  test("a small board opens at 100% in the corner, and the wheel can't move it off the page", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, [{ name: "Small", day: "2026-11-20" }]);
    await page.goto("/library/");
    await expect(page.getByTestId("canvas").getByText("board Small")).toBeVisible();
    await expect.poll(() => camera(page)).toEqual({ x: 0, y: 0, z: 1 });
    await wheel(page, 0, 800);
    await wheel(page, 800, 0);
    await wheel(page, 0, -800);
    await wheel(page, -800, 0);
    expect(await camera(page)).toEqual({ x: 0, y: 0, z: 1 });
  });

  test("a tall board scrolls down only as far as what's on it, never past it", async ({ page }) => {
    test.setTimeout(90_000);
    await savedDays(page, [{ name: "Tall", day: "2026-11-20" }]);
    // A box far down the page, then save again. Added as content from another tab arrives, so the page grows to it;
    // the whiteboard may still slide it in on the next frame after an earlier change, so place it until it stays.
    await expect
      .poll(
        () =>
          page.evaluate(async () => {
            const editor = (window as any).editor;
            const far = editor.getCurrentPageShapes().find((s: any) => s.type === "geo");
            editor.store.mergeRemoteChanges(() => (far ? editor.updateShape({ id: far.id, type: "geo", x: 100, y: 2400 }) : editor.createShape({ type: "geo", x: 100, y: 2400, props: { w: 300, h: 200 } })));
            editor.selectNone();
            for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
            return editor.getCurrentPageBounds().maxY;
          }),
        { timeout: 10_000 },
      )
      .toBe(2600);
    await expect.poll(() => page.evaluate(async () => (await (window as any).gauntletLibrary.saveNow()).written.length), { timeout: 20_000 }).toBeGreaterThan(0);
    expect(await page.evaluate(() => (window as any).editor.getCurrentPageBounds().maxY)).toBe(2600);
    await page.goto("/library/");
    await expect(page.getByTestId("canvas").getByText("board Tall")).toBeVisible();
    await expect.poll(() => camera(page)).toEqual({ x: 0, y: 0, z: 1 });
    // Scroll down until the bottom of the view stops moving: it stops at the box's bottom (2600), not past it.
    await expect.poll(async () => { await wheel(page, 0, 1500); return Math.round((await view(page)).maxY); }, { timeout: 8_000 }).toBe(2600);
    await wheel(page, 0, 1500);
    const v = await view(page);
    expect(Math.round(v.maxY)).toBe(2600);
    expect(v.x + 0).toBe(0);
  });
});
