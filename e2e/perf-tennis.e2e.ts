import { expect, test, type Page } from "./test";

import { box } from "./helpers";
import { addTennis, BIG_DAY, lines, shape, tennis, w } from "./tennisStandIn";

/**
 * GT-156: a Grand Slam day (117 matches) on the page must not slow dragging, zooming or drawing. Runs alone, with the
 * other speed tests; the limits are the big board's (perf.e2e.ts). The clock is the real one (a faked one also fakes the
 * frames), so the day is put in the widget by hand.
 */
const REFRESH = 1000 / 60;

async function frames(page: Page, act: () => Promise<void>) {
  await page.evaluate(() => {
    const g = window as any;
    g.__frames = [];
    g.__long = [];
    g.__watch = new PerformanceObserver((l) => l.getEntries().forEach((e) => g.__long.push(e.duration)));
    g.__watch.observe({ type: "longtask" });
    let last = performance.now();
    g.__on = true;
    const loop = (t: number) => {
      g.__frames.push(t - last);
      last = t;
      if (g.__on) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  await act();
  return page.evaluate(() => {
    const g = window as any;
    g.__on = false;
    g.__watch.disconnect();
    const f = (g.__frames as number[]).slice(2).sort((a, b) => a - b);
    return { median: f[Math.floor(f.length / 2)]!, p95: f[Math.floor(f.length * 0.95)]!, longest: Math.max(0, ...(g.__long as number[])) };
  });
}

test("a Grand Slam day (117 matches) on the page: dragging it, zooming and drawing stay smooth", async ({ page }) => {
  await tennis(page);
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await addTennis(page);
  await page.evaluate((date) => {
    const ed = (window as any).editor;
    const s = ed.getCurrentPageShapes().find((s: any) => s.type === "tennis-slate");
    ed.updateShape({ id: s.id, type: s.type, props: { date } });
    ed.selectNone();
  }, BIG_DAY);
  await expect(lines(page)).toHaveCount(117, { timeout: 20_000 });
  await expect(w(page)).toHaveAttribute("data-state", "ready");
  await page.waitForTimeout(1000);

  const b = await box(lines(page).nth(2));
  const [x, y] = [b.x + 6, b.y + b.height / 2];
  const from = await shape(page);
  const drag = await frames(page, async () => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let i = 1; i <= 120; i++) await page.mouse.move(x + 80 + Math.sin(i / 15) * 60, y + i);
    await page.mouse.up();
  });
  // it was the widget that moved
  expect((await shape(page)).y).toBeGreaterThan(from.y + 40);

  const zoom = await frames(page, async () => {
    await page.keyboard.down("Control");
    for (let i = 0; i < 20; i++) await page.mouse.wheel(0, i < 10 ? -120 : 120);
    await page.keyboard.up("Control");
  });

  await page.evaluate(() => (window as any).editor.selectNone().setCurrentTool("draw"));
  const draw = await frames(page, async () => {
    await page.mouse.move(400, 300);
    await page.mouse.down();
    for (let i = 1; i <= 120; i++) await page.mouse.move(400 + i * 3, 300 + Math.sin(i / 8) * 120);
    await page.mouse.up();
  });
  expect(await page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "draw").length)).toBe(1);

  console.log(`Grand Slam day: drag ${JSON.stringify(drag)}, zoom ${JSON.stringify(zoom)}, draw ${JSON.stringify(draw)} (ms)`);
  for (const [m, p95] of [[drag, 4.5], [zoom, 6.5], [draw, 4.5]] as const) {
    expect(m.median).toBeLessThan(2.5 * REFRESH);
    expect(m.p95).toBeLessThan(p95 * REFRESH);
    expect(m.longest).toBeLessThan(250);
  }
});
