import { expect, test, type BrowserContext, type Locator, type Page } from "./test";

import { box } from "./helpers";

/**
 * GT-16: the "⏱ Countdown" button in the Slate widgets (NBA: calendarkit's
 * own, in its header line; Football and Combined: src/slate/sport/
 * countdown.ts). It opens halftime-timer in a new tab on a timer that ends
 * when the day's first game starts, and a press on it is still the
 * whiteboard's (a drag from it moves the widget). The schedules are what
 * /calendar and /football serve locally; the days used are read from them
 * (days whose games are all still to come), and the page's clock is set to
 * that day. halftime-timer itself is never reached: its address is answered
 * here.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1600, height: 1000 } });

const TIMER = "https://halftime-timer.vercel.app/";
type RawGame = { gameId: string; gameStatus: number; gameStatusText?: string; gameDateEst: string; gameDateTimeUTC: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
type Match = { id: string; t: string; tbd?: number; st: string; h: string; a: string };
type Snapshot = { matches: Match[]; teams: Record<string, { short: string }> };

/** The Slate day of an instant: São Paulo's day (UTC-3, no summer time), starting at 05:00. */
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);
/** 05:00 in São Paulo on `date`: the Slate day's first minute. */
const dayStart = (date: string) => new Date(`${date}T08:00:00Z`);
/** "16:30": an instant on São Paulo's clock. */
const spTime = (ms: number) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: TZ }).format(ms);
const isoZ = (ms: number) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");

async function open(page: Page, context: BrowserContext, time: Date) {
  await context.route(`${TIMER}**`, (r) => r.fulfill({ contentType: "text/html", body: "<title>timer</title>" }));
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

/** A Slate widget of `type` on `date`, drawn and sized. */
async function place(page: Page, type: "calendarkit-slate" | "sport-slate", props: Record<string, unknown>) {
  await page.evaluate(({ type, props }) => void (window as any).editor.createShape({ id: "shape:cd", type, x: 200, y: 150, props }), { type, props });
  const w = page.locator(`[id="shape:cd"] [data-testid="${type === "sport-slate" ? "sport-slate-widget" : "slate-widget"}"]`);
  await expect(w).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(async () => (await at(page)).scale).toBeGreaterThan(0);
  await page.evaluate(() => void (window as any).editor.selectNone());
  return w;
}
const at = (page: Page) => page.evaluate(() => (({ x, y, props }) => ({ x, y, scale: props.scale as number }))((window as any).editor.getShape("shape:cd")));
const link = (l: Locator) => l.evaluate((el) => ({ tag: el.tagName, href: (el as HTMLAnchorElement).href ?? "", title: el.getAttribute("title") ?? "" }));
const parts = (href: string) => {
  const u = new URL(href);
  return { base: u.origin + u.pathname, end: u.searchParams.get("end")!, name: u.searchParams.get("name")!, keys: [...u.searchParams.keys()] };
};

/** A click on the button opens its link in one new tab and leaves the widget where it was; a drag from it moves the widget and opens nothing. */
async function clickThenDrag(page: Page, context: BrowserContext, button: Locator) {
  const { href } = await link(button);
  const before = await at(page);
  const [tab] = await Promise.all([context.waitForEvent("page"), button.click()]);
  await tab.waitForLoadState();
  expect(tab.url()).toBe(href);
  await tab.close();
  await page.waitForTimeout(300);
  expect(context.pages().length, "one new tab, not two").toBe(1);
  expect(page.url()).not.toContain("halftime-timer");
  expect(await at(page)).toEqual(before);

  await page.evaluate(() => void (window as any).editor.selectNone());
  const b = await box(button);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 60, b.y + b.height / 2 + 40, { steps: 8 });
  await page.mouse.up();
  const zoom = await page.evaluate(() => (window as any).editor.getZoomLevel() as number);
  const after = await at(page);
  expect(after.x - before.x).toBeCloseTo(60 / zoom, 0);
  expect(after.y - before.y).toBeCloseTo(40 / zoom, 0);
  await page.waitForTimeout(500);
  expect(context.pages().length, "a drag opens nothing").toBe(1);
}

/** The page's clock moves to `ms`; the button reads the time again when the pointer comes back to it. */
async function laterAt(page: Page, button: Locator, ms: number) {
  await page.mouse.move(5, 500);
  await page.clock.setSystemTime(new Date(ms));
  await button.hover();
}

test("GT-16: the NBA Slate widget has calendarkit's Countdown button: its link opens halftime-timer on the night's first tip-off, in a new tab; a drag from it moves the widget; after the last tip-off it says there are no more games", async ({ page, context }) => {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  // a regular-season night whose games (3 or more) are all still to come, each with a set time
  const night = raw.leagueSchedule.gameDates
    .map((d) => d.games.filter((g) => g.gameId.startsWith("002")))
    .find((gs) => gs.length >= 3 && gs.every((g) => g.gameStatus === 1 && g.gameDateTimeUTC && !/tbd/i.test(g.gameStatusText ?? "")))!;
  expect(night, "a night still to come in the schedule").toBeTruthy();
  const date = night[0]!.gameDateEst.slice(0, 10);
  const starts = night.map((g) => Date.parse(g.gameDateTimeUTC)).sort((a, b) => a - b);

  await open(page, context, new Date(`${date}T15:00:00Z`));
  const w = await place(page, "calendarkit-slate", { date });
  const button = w.getByTestId("slate-countdown");
  await expect(button).toHaveCount(1);
  await expect(button).toBeVisible();
  await expect(button).toHaveText("⏱ Countdown");

  const got = parts((await link(button)).href);
  expect(got.base).toBe(TIMER);
  expect(got.keys).toEqual(["end", "name"]);
  expect(Date.parse(got.end), "the timer ends at the first tip-off").toBe(starts[0]);
  expect(got.end, "written on São Paulo's clock").toMatch(/-03:00$/);
  expect(got.name).toMatch(new RegExp(`^First game · [A-Z]{2,3} @ [A-Z]{2,3} ${spTime(starts[0]!)}$`));

  await clickThenDrag(page, context, button);

  // the last game has started: nothing left to count down to, and no link
  await laterAt(page, button, starts.at(-1)! + 60_000);
  await expect(button).toHaveAttribute("aria-disabled", "true");
  await expect(button).toHaveAttribute("title", "No more games today");
  expect((await link(button)).tag).toBe("SPAN");
});

/** The cells of a sport Slate in the order drawn (start order): sport, id, start. */
const cells = (w: Locator) =>
  w.locator('[data-testid="sport-slate-cell"]').evaluateAll((els) => els.map((el) => ({ sport: el.getAttribute("data-sport")!, id: el.getAttribute("data-id")!, start: Date.parse(el.getAttribute("data-start")!) })));

/** The football days whose matches are all still to come (each with a set time), busiest first. */
async function footballDays(page: Page) {
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const by: Record<string, Match[]> = {};
  for (const m of snap.matches) (by[slateDay(m.t)] ??= []).push(m);
  const days = Object.keys(by)
    .filter((d) => by[d]!.every((m) => m.st === "pre" && !m.tbd))
    .sort((a, b) => by[b]!.length - by[a]!.length || a.localeCompare(b));
  return { snap, days };
}

test("GT-16: the Football Slate widget has the Countdown button: its link opens halftime-timer on the day's first match, named as footykit names it; once that has started it counts to the next; after the last it says there are no more matches", async ({ page, context }) => {
  const { snap, days } = await footballDays(page);
  const date = days[0]!;
  expect(date, "a football day still to come in the snapshot").toBeTruthy();
  await open(page, context, dayStart(date));
  const w = await place(page, "sport-slate", { date, sports: "football" });
  const shown = await cells(w);
  expect(shown.length).toBeGreaterThan(1);
  const button = w.getByTestId("sport-slate-countdown");
  await expect(button).toHaveCount(1);
  await expect(button).toHaveText("⏱ Countdown");
  // the header line is as tall as it was without the button
  expect(await w.getByTestId("sport-slate-header").evaluate((el) => (el as HTMLElement).offsetHeight)).toBeLessThanOrEqual(28);

  const first = shown[0]!;
  const m = snap.matches.find((x) => x.id === first.id)!;
  const teams = `${snap.teams[m.h]!.short}–${snap.teams[m.a]!.short} ${spTime(first.start)}`;
  const l = await link(button);
  expect(l.href).toBe(`${TIMER}?end=${encodeURIComponent(isoZ(first.start))}&name=${encodeURIComponent(`First match · ${teams}`)}`);
  expect(l.title).toBe(`Open a timer that counts down to the first match: ${teams}`);

  await clickThenDrag(page, context, button);

  // the first match has started: the next one that hasn't
  const next = shown.find((c) => c.start > first.start);
  if (next) {
    await laterAt(page, button, first.start + 60_000);
    const later = parts((await link(button)).href);
    expect(later.end).toBe(isoZ(next.start));
    expect(later.name).toMatch(/^Next match · /);
    expect((await link(button)).title).toMatch(/^The first match has started\. Open a timer that counts down to the next match: /);
  }
  await laterAt(page, button, shown.at(-1)!.start + 60_000);
  await expect(button).toHaveAttribute("aria-disabled", "true");
  await expect(button).toHaveAttribute("title", "No more matches today");
  expect((await link(button)).tag).toBe("SPAN");
});

test("GT-16: the Combined Slate's Countdown button counts to the first game of either sport, then to the next, whichever sport it is", async ({ page, context }) => {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const nba: Record<string, RawGame[]> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002") && g.gameDateTimeUTC) (nba[slateDay(g.gameDateTimeUTC)] ??= []).push(g);
  const { days } = await footballDays(page);
  const date = days.find((d) => (nba[d]?.length ?? 0) >= 2 && nba[d]!.every((g) => g.gameStatus === 1 && !/tbd/i.test(g.gameStatusText ?? "")))!;
  expect(date, "a day still to come with football and NBA").toBeTruthy();

  await open(page, context, dayStart(date));
  const w = await place(page, "sport-slate", { date, sports: "nba+football" });
  // in start order, whichever block each is drawn in (GT-25: a block per sport)
  const shown = (await cells(w)).sort((a, b) => a.start - b.start);
  expect(new Set(shown.map((c) => c.sport)).size).toBe(2);
  const button = w.getByTestId("sport-slate-countdown");
  const noun = (sport: string) => (sport === "nba" ? "game" : "match");

  // the earliest start of the day, football or NBA
  const first = shown[0]!;
  const got = parts((await link(button)).href);
  expect(got.base).toBe(TIMER);
  expect(got.end).toBe(isoZ(first.start));
  expect(got.name).toMatch(new RegExp(`^First ${noun(first.sport)} · .+ ${spTime(first.start)}$`));
  expect((await link(button)).title).toMatch(/^Open a timer that counts down to the first game: /);

  // the first card of the other sport that starts later than the card before it: once that one has started, it is next
  const k = shown.findIndex((c, i) => i > 0 && c.sport !== first.sport && c.start > shown[i - 1]!.start);
  expect(k, "the other sport starts later that day").toBeGreaterThan(0);
  await laterAt(page, button, shown[k - 1]!.start + 60_000);
  const later = parts((await link(button)).href);
  expect(later.end).toBe(isoZ(shown[k]!.start));
  expect(later.name).toMatch(new RegExp(`^Next ${noun(shown[k]!.sport)} · .+ ${spTime(shown[k]!.start)}$`));

  await clickThenDrag(page, context, button);
  // GT-24: one tab, not two (the NBA cards' link handling leaves the Countdown to the widget)
  const tabs = context.pages().length;
  const [tab] = await Promise.all([context.waitForEvent("page"), button.click()]);
  await page.waitForTimeout(500);
  expect(context.pages().length).toBe(tabs + 1);
  await tab.close();

  await laterAt(page, button, shown.at(-1)!.start + 60_000);
  await expect(button).toHaveAttribute("aria-disabled", "true");
  await expect(button).toHaveAttribute("title", "No more games today");
});
