import { expect, test, type Locator, type Page } from "./test";

import { box } from "./helpers";

/**
 * GT-66: the wheel over a Slate note that is longer than its 3-line box scrolls the note, smoothly and every time,
 * and the whiteboard stays still: with the note clicked into or not, at the note's ends (the wheel then does nothing,
 * it is not handed to the whiteboard), at any widget scale and page zoom, on an NBA Slate and a Football Slate.
 * Dragging the note's scrollbar scrolls the note and never moves the widget or starts a selection.
 */

const TZ = "America/Sao_Paulo";
// headless Chromium hides scrollbars (Playwright's --hide-scrollbars): the note's scrollbar is dragged here, so show them
test.use({ timezoneId: TZ, viewport: { width: 1600, height: 1000 }, launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

const LONG = Array.from({ length: 14 }, (_, i) => `Line ${i + 1} about this game`).join("\n");
const EMPTY = { x: 1560, y: 970 };

type Kind = "nba" | "football";

/** A day with games of `kind` and its games' ids (each gets the long note). */
async function dayOf(page: Page, kind: Kind) {
  if (kind === "nba") {
    const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as {
      leagueSchedule: { gameDates: { games: { gameId: string; gameDateEst: string; gameDateTimeUTC: string }[] }[] };
    };
    const by: Record<string, { id: string; t: string }[]> = {};
    for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002")) (by[g.gameDateEst.slice(0, 10)] ??= []).push({ id: g.gameId, t: g.gameDateTimeUTC });
    const date = Object.keys(by).sort().find((d) => by[d]!.length >= 4)!;
    return { date, ids: by[date]!.map((g) => g.id) };
  }
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as { matches: { id: string; t: string; tbd?: boolean }[] };
  const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);
  const by: Record<string, { id: string; t: string }[]> = {};
  for (const m of snap.matches) if (!m.tbd) (by[slateDay(m.t)] ??= []).push(m);
  const date = Object.keys(by).sort((a, b) => by[b]!.length - by[a]!.length || a.localeCompare(b))[0]!;
  return { date, ids: by[date]!.map((g) => g.id) };
}

/** A Slate of `kind` at `scale`, notes shown, every game's note 14 lines long; nothing selected. `combined`: an NBA
    day on the sport Slate of those sports ("NBA + Football", "NBA + My Slate"), its NBA cards' notes. */
async function open(page: Page, kind: Kind, scale: number, combined?: "nba+football" | "nba+my-football") {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  const { date, ids } = await dayOf(page, kind);
  const note = JSON.stringify(Object.fromEntries(ids.map((id) => [id, { pre: LONG, live: "", post: "", shown: "pre" }])));
  await page.addInitScript(([k, n]) => localStorage.setItem(k!, n!), [kind === "nba" ? "ck:notes:v1" : "fk:notes:v1", note]);
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await page.evaluate(
    ({ kind, date, combined }) =>
      void (window as any).editor.createShape(
        combined
          ? { id: "shape:s", type: "sport-slate", x: 40, y: 60, props: { date, sports: combined, hideNotes: false }, meta: { corner: true } }
          : kind === "nba"
          ? { id: "shape:s", type: "calendarkit-slate", x: 40, y: 60, props: { date, hideNotes: false } }
          : { id: "shape:s", type: "sport-slate", x: 40, y: 60, props: { date, sports: "football", hideNotes: false }, meta: { corner: true } },
      ),
    { kind, date, scale, combined },
  );
  const w = page.locator(`[id="shape:s"] [data-testid="${kind === "nba" && !combined ? "slate-widget" : "sport-slate-widget"}"]`);
  await expect(w).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
  // its scale as asked, its size with it (as popscale.e2e.ts: the widget sizes itself at first)
  await expect.poll(() => page.evaluate(() => (window as any).editor.getShape("shape:s").props.scale > 0)).toBe(true);
  await page.evaluate((scale) => {
    const e = (window as any).editor;
    const s = e.getShape("shape:s");
    e.updateShape({ id: s.id, type: s.type, props: { scale, w: (s.props.w / s.props.scale) * scale, h: (s.props.h / s.props.scale) * scale } });
    e.selectNone();
  }, scale);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => (window as any).editor.getShape("shape:s").props.scale)).toBeCloseTo(scale, 2);
  // the long note: the one whose box overflows
  const notes = w.getByTestId("note");
  const long = () => notes.evaluateAll((ns) => ns.findIndex((b) => [b, ...b.querySelectorAll<HTMLElement>("*")].some((e) => e.scrollHeight > e.clientHeight + 20)));
  await expect.poll(long, `a long note on the ${kind} Slate (${date})`).toBeGreaterThanOrEqual(0);
  const n = notes.nth(await long());
  await expect(n).toBeVisible();
  return n;
}

const camera = (page: Page) => page.evaluate(() => ({ ...(window as any).editor.getCamera() }));
const position = (page: Page) => page.evaluate(() => { const s = (window as any).editor.getShape("shape:s"); return { x: s.x, y: s.y }; });
/** The note's scrolled part: the box's (or its field's, whichever overflows). */
const scrollTop = (n: Locator) =>
  n.evaluate((b) => {
    const els = [b.querySelector(".ck-gnote-grow, .fk-gnote-grow"), b.querySelector('[data-testid="note-text"]')] as HTMLElement[];
    return Math.max(...els.filter(Boolean).map((e) => e.scrollTop));
  });
const scroller = (n: Locator) =>
  n.evaluate((b) => {
    const els = [b.querySelector(".ck-gnote-grow, .fk-gnote-grow"), b.querySelector('[data-testid="note-text"]')] as HTMLElement[];
    const e = els.find((x) => x && x.scrollHeight > x.clientHeight + 1)!;
    return { max: e.scrollHeight - e.clientHeight };
  });
const toTop = (n: Locator) => n.evaluate((b) => b.querySelectorAll<HTMLElement>(".ck-gnote-grow, .fk-gnote-grow, [data-testid='note-text']").forEach((e) => (e.scrollTop = 0)));

/** Wheel down 3 steps then up 3 steps over the note: it scrolls down then back to 0, the camera never moves. */
async function wheelDownUp(page: Page, n: Locator, step = 60) {
  const b = await box(n);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  const cam = await camera(page);
  const tops: number[] = [];
  for (let i = 0; i < 3; i++) {
    await page.mouse.wheel(0, step);
    await page.waitForTimeout(60);
    tops.push(await scrollTop(n));
    expect.soft(await camera(page), `camera after wheel down ${i + 1}`).toEqual(cam);
  }
  expect.soft(tops[0], `scrolled by the first wheel step (${tops.join(", ")})`).toBeGreaterThan(0);
  expect.soft(tops[2]!, `moved further by each step (${tops.join(", ")})`).toBeGreaterThan(tops[0]!);
  for (let i = 0; i < 3; i++) {
    await page.mouse.wheel(0, -step);
    await page.waitForTimeout(60);
    expect.soft(await camera(page), `camera after wheel up ${i + 1}`).toEqual(cam);
  }
  await expect.poll(() => scrollTop(n), "back at the top").toBe(0);
}

for (const kind of ["nba", "football"] as const)
  for (const scale of [0.6, 1, 1.6])
    test(`GT-66: ${kind} Slate at scale ${scale}: the wheel scrolls a long note (clicked into or not), stops at its ends, never moves the whiteboard; its scrollbar scrolls it`, async ({ page }) => {
      const n = await open(page, kind, scale);
      expect((await scroller(n)).max).toBeGreaterThan(20);

      // not clicked into
      await wheelDownUp(page, n);
      // a trackpad's fine scrolling
      await wheelDownUp(page, n, 8);

      // at the bottom, more wheel does nothing: the note stays at its end, the camera stays
      const b = await box(n);
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      const cam = await camera(page);
      for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 120);
      await page.waitForTimeout(100);
      const { max } = await scroller(n);
      expect.soft(Math.abs((await scrollTop(n)) - max), "at the bottom").toBeLessThanOrEqual(1);
      expect.soft(await camera(page), "camera after wheeling past the bottom").toEqual(cam);
      await page.mouse.wheel(0, -120);
      await page.waitForTimeout(60);
      expect.soft(await scrollTop(n), "the wheel up turns it back at once").toBeLessThan(max);
      await toTop(n);

      // clicked into (opened for typing)
      await n.click();
      await expect(n.locator('[data-testid="note-text"][contenteditable="true"], textarea')).toBeFocused();
      await toTop(n);
      await wheelDownUp(page, n);
      await page.mouse.click(EMPTY.x, EMPTY.y);
      await toTop(n);
      await page.evaluate(() => void (window as any).editor.selectNone());

      // the scrollbar: drag its thumb down (at the top, under the scrollbar's up arrow)
      const at = await position(page);
      const g = await box(n.locator(".ck-gnote-grow, .fk-gnote-grow"));
      const barX = g.x + g.width - 3 * Math.min(1, scale);
      await page.mouse.move(barX, g.y + g.height * 0.3);
      await page.mouse.down();
      await page.mouse.move(barX, g.y + g.height * 0.8, { steps: 6 });
      await page.mouse.up();
      expect.soft(await scrollTop(n), "the scrollbar drag scrolled the note").toBeGreaterThan(0);
      expect.soft(await position(page), "the widget did not move").toEqual(at);
      expect.soft(await page.evaluate(() => (window as any).editor.getSelectedShapeIds()), "nothing selected").toEqual([]);
    });

test("GT-66: page zoomed to 150%: the wheel over a long note scrolls it and leaves the camera", async ({ page }) => {
  const n = await open(page, "nba", 1);
  await page.evaluate(() => void (window as any).editor.setCamera({ x: 0, y: 0, z: 1.5 }));
  await page.waitForTimeout(100);
  await wheelDownUp(page, n);
});

for (const combined of ["nba+football", "nba+my-football"] as const)
  test(`GT-66: the ${combined} Slate: the wheel over a long NBA note scrolls it and leaves the camera`, async ({ page }) => {
    const n = await open(page, "nba", 1, combined);
    await wheelDownUp(page, n);
  });
