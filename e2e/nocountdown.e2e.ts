import { expect, test, type Page } from "./test";

/**
 * GT-70: no "⏱ Countdown" button on any Slate on the whiteboard (owner, 2026-12-18; kept as IDEAS.md I-13). The header
 * line keeps its other things (the day and kind, "Underdog ↗" on a Slate with NBA games) with no gap where it was.
 */

test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1920, height: 1080 } });

/** The latest NBA night with at least 4 games that is also a football day of the served snapshot. */
async function day(page: Page) {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as { leagueSchedule: { gameDates: { games: { gameId: string; gameDateEst: string }[] }[] } };
  const nba = new Map<string, number>();
  for (const g of raw.leagueSchedule.gameDates.flatMap((d) => d.games)) if (g.gameId.startsWith("002")) nba.set(g.gameDateEst.slice(0, 10), (nba.get(g.gameDateEst.slice(0, 10)) ?? 0) + 1);
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as { matches: { t: string; tbd?: boolean }[] };
  const footy = new Set(snap.matches.filter((m) => !m.tbd).map((m) => new Date(Date.parse(m.t) - 8 * 3_600_000).toISOString().slice(0, 10)));
  return [...nba.keys()].sort().reverse().find((d) => nba.get(d)! >= 4 && footy.has(d))!;
}

const KINDS = [undefined, "football", "nba+football", "nba+my-football"] as const;

test("GT-70: no Slate kind shows a Countdown button, and the header has no empty gap", async ({ page }) => {
  await page.context().route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }));
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  const date = await day(page);
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  for (const [i, sports] of KINDS.entries()) {
    const id = `shape:k${i}`;
    await page.evaluate(
      ({ id, date, sports, i }) =>
        void (window as any).editor.createShape(
          sports ? { id, type: "sport-slate", x: 40, y: 40 + i * 2000, props: { date, sports }, meta: { corner: true } } : { id, type: "calendarkit-slate", x: 40, y: 40 + i * 2000, props: { date } },
        ),
      { id, date, sports, i },
    );
    const w = page.locator(`[id="${id}"] [data-testid="${sports ? "sport-slate-widget" : "slate-widget"}"]`);
    await expect(w, `${sports ?? "nba"}: drawn`).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
    const head = w.locator('[data-testid="slate-header"], [data-testid="sport-slate-header"]').first();
    await expect(head, `${sports ?? "nba"}: its header`).toBeVisible();
    await expect(w.getByText("Countdown"), `${sports ?? "nba"}: no Countdown`).toHaveCount(0);
    await expect(w.locator('[data-testid="sport-slate-countdown"], [data-testid="slate-countdown"], .ck-slate-countdown-link, .gs-sport-countdown')).toHaveCount(0);
    // the header's things sit side by side: no gap wider than one pill's margin
    const gaps = await head.evaluate((el) => {
      const kids = [...el.children].map((c) => c.getBoundingClientRect()).filter((r) => r.width > 0);
      const s = el.getBoundingClientRect().width / (el as HTMLElement).offsetWidth || 1;
      return kids.slice(1).map((r, k) => (r.left - kids[k]!.right) / s);
    });
    for (const g of gaps) expect(g, `${sports ?? "nba"}: gap between the header's things`).toBeLessThanOrEqual(12);
    if (sports !== "football") await expect(w.getByTestId("underdog-link"), `${sports ?? "nba"}: Underdog stays`).toBeVisible();
  }
});
