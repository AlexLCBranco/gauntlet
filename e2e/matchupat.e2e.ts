import { expect, test } from "./test";

import { box } from "./helpers";

/**
 * GT-69: a click on the "@" between a card's two teams opens calendarkit's "Both schedules" page for that game in a new
 * tab, on the NBA and the NBA + Football Slate, at page zoom 100% and 60%; the Slate is not picked or moved.
 */

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1920, height: 1080 } });

const DATE = "2026-12-18";

for (const kind of ["nba", "nba+football"] as const)
  for (const zoom of [1, 0.6])
    test(`GT-69: ${kind} Slate at ${zoom * 100}%: the "@" opens both schedules in a new tab`, async ({ page }) => {
      await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
      await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
      await page.goto("/");
      await page.waitForFunction(() => "editor" in window);
      await expect(page.getByTestId("sheet")).toBeVisible();
      await page.evaluate(
        ({ kind, DATE }) =>
          void (window as any).editor.createShape(
            kind === "nba" ? { id: "shape:s", type: "calendarkit-slate", x: 40, y: 40, props: { date: DATE } } : { id: "shape:s", type: "sport-slate", x: 40, y: 40, props: { date: DATE, sports: kind } },
          ),
        { kind, DATE },
      );
      await expect(page.locator(".gs-slate")).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
      await page.evaluate((z) => {
        const e = (window as any).editor;
        e.setCamera({ x: 0, y: 0, z });
        e.selectNone();
      }, zoom);
      await page.waitForTimeout(500);
      const card = page.locator(".ck-slate-card[data-game-id]").nth(1);
      const id = await card.getAttribute("data-game-id");
      const at = card.locator(".ck-slate-at", { hasText: /^\s*[@N]\s*$/ });
      await expect(at).toHaveCount(1);
      const state = () =>
        page.evaluate(() => {
          const e = (window as any).editor;
          return { x: e.getShape("shape:s").x, y: e.getShape("shape:s").y, picked: e.getSelectedShapeIds() };
        });
      const before = await state();
      const b = await box(at);
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
      await expect(at).toHaveCSS("cursor", "pointer");
      await expect(at).toHaveAttribute("title", "Both schedules");
      const [tab] = await Promise.all([page.context().waitForEvent("page"), page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)]);
      await tab.waitForURL((u) => u.searchParams.get("view") === "matchup");
      expect(new URL(tab.url()).pathname).toBe("/calendar/");
      expect(new URL(tab.url()).searchParams.get("game")).toBe(id);
      // calendarkit really opens that page from this address
      await expect(tab.locator(".ck-matchup-title").first()).toBeVisible({ timeout: 20_000 });
      await tab.close();
      expect(await state()).toEqual({ ...before, picked: [] });
    });
