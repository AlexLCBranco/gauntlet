import { expect, test, type Page } from "./test";

/**
 * GT-14: the Football Slate widget (src/slate/sport/): one day of football
 * matches as footykit's own cards, drawn with footykit's Slate kit loaded
 * from /football/slatekit/ (the pinned copy when there is none). Locally
 * /football is footykit's own build (scripts/local-e2e.mjs), which serves
 * its recorded snapshot; the day used is read from it. The live scores'
 * request (/football/api/day) is answered "nothing" here.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1600, height: 1000 } });

type Match = { id: string; t: string; tbd?: boolean };
type Snapshot = { matches: Match[] };

/** The Slate day of an instant: São Paulo's day (UTC-3, no summer time), starting at 05:00. */
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);
const nextDay = (d: string) => new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
/** GT-63 (calendarkit CK-85): the header's weekday of a night, "Wed". */
const weekday = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
/** 12:00 in São Paulo on `date`. */
const noonOn = (date: string) => new Date(`${date}T15:00:00Z`);

/** The served snapshot and its busiest Slate day. */
async function busiest(page: Page) {
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const by: Record<string, number> = {};
  for (const m of snap.matches) if (!m.tbd) by[slateDay(m.t)] = (by[slateDay(m.t)] ?? 0) + 1;
  const date = Object.keys(by).sort((a, b) => by[b]! - by[a]! || a.localeCompare(b))[0]!;
  return { snap, date };
}

async function open(page: Page, time?: Date) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  if (time) await page.clock.install({ time });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

const widget = (page: Page, id = "shape:foot") => page.locator(`[id="${id}"] [data-testid="sport-slate-widget"]`);
/** A Football Slate on `date`, shown. */
async function place(page: Page, date: string, id = "shape:foot", y = 150, sports = "football") {
  await page.evaluate(({ id, date, y, sports }) => void (window as any).editor.createShape({ id, type: "sport-slate", x: 200, y, props: { date, sports } }), { id, date, y, sports });
  await expect(widget(page, id)).not.toHaveAttribute("data-state", /idle|loading/, { timeout: 30_000 });
}
/** The cards, in the order drawn: the match, its start, and the card's own size (CSS px, whatever the zoom). */
const cards = (page: Page, id = "shape:foot") =>
  widget(page, id)
    .locator('[data-testid="sport-slate-cell"]')
    .evaluateAll((els) =>
      els.map((el) => {
        const card = el.querySelector<HTMLElement>('[data-testid="slate-card"]')!;
        return { id: card.getAttribute("data-match-id")!, start: el.getAttribute("data-start")!, w: card.offsetWidth, h: card.offsetHeight, text: card.textContent ?? "" };
      }),
    );
const shape = (page: Page, id = "shape:foot") => page.evaluate((id) => (window as any).editor.getShape(id), id) as Promise<{ type: string; props: Record<string, unknown> }>;

test("GT-14: a Football Slate draws the day's matches with footykit's current kit: its header, its cards (561 × 96), in start order; only the day and size are stored", async ({ page }) => {
  const manifest = (await (await page.request.get("/football/slatekit/manifest.json")).json()) as { api: number; version: string; js: string; css: string };
  expect(manifest.api).toBe(1);
  const { snap, date } = await busiest(page);
  await open(page);
  await place(page, date);
  await expect(widget(page)).toHaveAttribute("data-state", "ready");
  await expect(widget(page)).toHaveAttribute("data-kit", "live");
  await expect(widget(page)).toHaveAttribute("data-kit-version", manifest.version);
  expect(await page.locator("link[data-footykit]").getAttribute("href")).toBe(manifest.css);

  const [, m, d] = date.split("-");
  await expect(widget(page).getByTestId("sport-slate-header-label")).toHaveText(`SLATE · ${d}-${m} · Football`);

  const got = await cards(page);
  expect(got.length).toBeGreaterThan(1);
  const byId = new Map(snap.matches.map((x) => [x.id, x]));
  for (const c of got) {
    // every card is a match of that Slate day, at footykit's card size
    expect(slateDay(byId.get(c.id)!.t), c.id).toBe(date);
    expect([c.w, c.h], c.id).toEqual([561, 96]);
  }
  expect(got.map((c) => Date.parse(c.start))).toEqual(got.map((c) => Date.parse(c.start)).sort((a, b) => a - b));
  expect(new Set(got.map((c) => c.id)).size).toBe(got.length);
  // footykit's own look (its font), two columns sharing their borders
  expect(await widget(page).locator('[data-testid="slate-card"]').first().evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Inter fk");
  expect(await widget(page).locator(".gs-sport-grid").evaluate((el) => el.offsetWidth)).toBe(2 * 560 + 1);

  // sized and shown; it stores its day and size, never the matches
  await expect.poll(async () => (await shape(page)).props.scale as number).toBeGreaterThan(0);
  expect(Object.keys((await shape(page)).props).sort()).toEqual(["cols", "date", "h", "hideNotes", "hideScores", "lastRow", "scale", "shownScores", "sports", "w"]);
  await expect(widget(page)).toBeVisible();
});

test("GT-14: a match that starts at 04:30 São Paulo time shows on the day before; before 05:00 a new Football Slate is still yesterday's", async ({ page }) => {
  const { snap, date } = await busiest(page);
  // which matches the Slate shows that day (the followed clubs'): read from an unchanged page
  await open(page);
  await place(page, date);
  const first = (await cards(page))[0]!;
  const late = `${nextDay(date)}T07:30:00Z`; // 04:30 in São Paulo on the next calendar day

  const p = await page.context().newPage();
  const moved = { ...snap, matches: snap.matches.map((x) => (x.id === first.id ? { ...x, t: late.replace(":00Z", "Z") } : x)) };
  await p.route("**/football/data/snapshot.json", (r) => r.fulfill({ json: moved }));
  // the page's clock: 04:30 in São Paulo on the next calendar day
  await open(p, new Date(late));
  await place(p, date);
  await place(p, nextDay(date), "shape:next", 700);
  const on = await cards(p);
  // on the day before: there, last (the latest start), its time as São Paulo's
  expect(on.at(-1)!.id).toBe(first.id);
  expect(Date.parse(on.at(-1)!.start)).toBe(Date.parse(late));
  expect(on.at(-1)!.text).toContain("04:30");
  expect((await cards(p, "shape:next")).map((c) => c.id)).not.toContain(first.id);

  // "today" in the widget picker is still that day (it is 04:30)
  await p.evaluate(() => void (window as any).editor.selectNone());
  await p.mouse.move(900, 400, { steps: 2 });
  await p.keyboard.press("e");
  await expect(p.getByTestId("widget-picker")).toBeVisible();
  await expect(p.getByTestId("widget-football")).toHaveCount(3);
  await expect(p.getByTestId("widget-football").nth(1)).toContainText("Football Slate · today");
  expect(await p.getByTestId("widget-football").nth(1).getAttribute("data-id")).toBe(date);
  await p.getByTestId("widget-new-football").click();
  await expect
    .poll(() => p.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).filter((s) => s.type === "sport-slate").map((s) => `${s.props.sports} ${s.props.date}`)))
    .toEqual([`football ${date}`, `football ${nextDay(date)}`, `football ${date}`]);
  await p.close();
});

test("GT-14: with no usable kit the pinned copy draws the same cards; a newer kit is picked up while the whiteboard is open", async ({ page }) => {
  const manifest = (await (await page.request.get("/football/slatekit/manifest.json")).json()) as { api: number; version: string; js: string; css: string };
  const { date } = await busiest(page);
  await open(page);
  await place(page, date);
  const live = await cards(page);

  for (const answer of [{ status: 404, body: "" }, { status: 200, body: JSON.stringify({ ...manifest, api: 2 }) }]) {
    const p = await page.context().newPage();
    await p.route("**/football/slatekit/manifest.json", (r) => r.fulfill(answer));
    await open(p);
    await place(p, date);
    await expect(widget(p)).toHaveAttribute("data-kit", "pinned");
    expect(await p.locator("link[data-footykit]").count()).toBe(0);
    const pinned = await cards(p);
    expect(pinned.map((c) => c.id)).toEqual(live.map((c) => c.id));
    for (const c of pinned) expect([c.w, c.h], c.id).toEqual([561, 96]);
    await p.close();
  }

  // a newer kit deployed: picked up when the tab comes back; the widget keeps its day and size
  const before = (await shape(page)).props;
  await page.route("**/football/slatekit/manifest.json", (r) => r.fulfill({ json: { ...manifest, version: "99.0.0", js: `${manifest.js}?v=99`, css: `${manifest.css}?v=99` } }));
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(widget(page)).toHaveAttribute("data-kit-version", "99.0.0");
  await expect(widget(page)).toHaveAttribute("data-state", "ready");
  expect((await cards(page)).map((c) => c.id)).toEqual(live.map((c) => c.id));
  expect(await page.locator("link[data-footykit]").count()).toBe(1);
  expect((await shape(page)).props).toEqual(before);
});

test("GT-14: the selected Football Slate has the day bar (‹ day ›, and since GT-29 the notes button): its arrows and ← / → step the day, one undo step each; a day without matches says so", async ({ page }) => {
  const { snap, date } = await busiest(page);
  await open(page, noonOn(date));
  await place(page, date);
  await expect.poll(async () => (await shape(page)).props.scale as number).toBeGreaterThan(0);
  await page.evaluate(() => void (window as any).editor.select("shape:foot"));
  const bar = page.getByTestId("slate-date-bar");
  await expect(bar).toBeVisible();
  await expect(bar.getByTestId("slate-notes")).toHaveText("Show notes");
  await expect(bar.getByTestId("slate-next")).toHaveAttribute("aria-label", "Next day");
  await bar.getByTestId("slate-next").click();
  await expect(widget(page)).toHaveAttribute("data-date", nextDay(date));
  await page.keyboard.press("ArrowLeft");
  await expect(widget(page)).toHaveAttribute("data-date", date);
  await page.keyboard.press("ArrowRight");
  await expect(widget(page)).toHaveAttribute("data-date", nextDay(date));
  await page.keyboard.press("Control+z");
  await expect(widget(page)).toHaveAttribute("data-date", date);

  // a day with no match at all in the data
  const days = new Set(snap.matches.map((m) => slateDay(m.t)));
  let empty = "2026-07-01";
  while (days.has(empty)) empty = nextDay(empty);
  await page.evaluate((empty) => void (window as any).editor.updateShape({ id: "shape:foot", type: "sport-slate", props: { date: empty } }), empty);
  await expect(widget(page)).toHaveAttribute("data-state", "empty");
  await expect(widget(page).getByTestId("sport-slate-message")).toContainText("No football matches on this day");
});

// ---------------------------------------------------------------- GT-21

type RawGame = { gameId: string; gameStatus: number; gameDateEst: string; gameDateTimeUTC: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };

/** The cells of a Combined Slate, in the order drawn: sport, id, start, the cell's and its card's size (CSS px of the
    widget, whatever the zoom), the space between the card and its cell on each side, the card's own frame, its mark. */
const cells = (page: Page, id = "shape:mix") =>
  widget(page, id).evaluate((root) => {
    const s = root.getBoundingClientRect().width / (root as HTMLElement).offsetWidth;
    const px = (n: number) => Math.round((n / s) * 10) / 10;
    return [...root.querySelectorAll('[data-testid="sport-slate-cell"]')].map((el) => {
      const card = el.querySelector<HTMLElement>('[data-testid="slate-card"], .ck-slate-card, .fk-card');
      const box = card?.getBoundingClientRect();
      const around = el.getBoundingClientRect();
      return {
        sport: el.getAttribute("data-sport")!,
        id: el.getAttribute("data-id")!,
        start: el.getAttribute("data-start")!,
        block: el.parentElement!.getAttribute("data-sport"),
        cell: [px(around.width), px(around.height)],
        card: box ? [px(box.width), px(box.height)] : null,
        // the room between the card and its cell: left, top, right, bottom
        gaps: box ? [px(box.left - around.left), px(box.top - around.top), px(around.right - box.right), px(around.bottom - box.bottom)] : null,
        // the card's own border lines that can be seen
        frame: card ? ["Top", "Right", "Bottom", "Left"].filter((k) => !/, 0\)$|transparent/.test(getComputedStyle(card).getPropertyValue(`border-${k.toLowerCase()}-color`))).length : null,
        mark: el.querySelector('[data-testid="sport-mark"]')?.getAttribute("data-sport") ?? null,
      };
    });
  });

/** A Slate day with football matches shown and at least 2 NBA games not on a Cup night's wider cards: the busiest football day that has them. */
async function bothDay(page: Page) {
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const nba: Record<string, RawGame[]> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002") && g.gameDateTimeUTC) (nba[slateDay(g.gameDateTimeUTC)] ??= []).push(g);
  const foot: Record<string, number> = {};
  for (const m of snap.matches) if (!m.tbd) foot[slateDay(m.t)] = (foot[slateDay(m.t)] ?? 0) + 1;
  const date = Object.keys(foot)
    .filter((d) => (nba[d]?.length ?? 0) >= 2)
    .sort((a, b) => foot[b]! - foot[a]! || a.localeCompare(b))[0]!;
  return { raw, date, games: nba[date]! };
}

test("GT-25, GT-165: a Combined Slate has the NBA games first, then the football, each in start-time order under its own heading; an NBA card is 509 × 78 and fills its cell with no frame of its own; the football cards are three across the widget", async ({ page }) => {
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  const { date, games } = await bothDay(page);
  await open(page);
  await place(page, date, "shape:mix", 150, "nba+football");
  const w = widget(page, "shape:mix");
  await expect(w).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  // (how the day is written is calendarkit's: "Sat, Nov 14" since its v1.188.1)
  await expect(w.getByTestId("sport-slate-header-label")).toHaveText(new RegExp(`^SLATE · ${weekday(date)}\\b.*\\b${Number(date.slice(8))}\\b.* · NBA \\+ Football$`));

  const got = await cells(page);
  const nba = got.filter((c) => c.sport === "nba");
  const foot = got.filter((c) => c.sport === "football");
  expect(foot.length).toBeGreaterThan(0);
  // every NBA game of that Slate day, and only those
  expect(nba.map((c) => c.id).sort()).toEqual(games.map((g) => g.gameId).sort());
  // football together and NBA together, the NBA first, in start order
  expect(got.map((c) => c.sport)).toEqual([...nba.map(() => "nba"), ...foot.map(() => "football")]);
  for (const list of [nba, foot]) {
    const starts = list.map((c) => Date.parse(c.start));
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
  }
  await expect(w.getByTestId("sport-slate-heading")).toHaveText([`NBA · ${nba.length}`, `Football · ${foot.length}`]);
  for (const c of got) {
    expect(c.block, c.id).toBe(c.sport);
    expect(c.frame, c.id).toBe(0);
    if (c.sport === "nba") {
      expect(c.mark, c.id).toBe("nba");
      // no box inside a box: the card fills its cell, and the cell's line is its only border
      expect(c.gaps, c.id).toEqual([0, 0, 0, 0]);
      expect(c.card![0], c.id).toBeCloseTo(509, 0);
      expect(c.card![1], c.id).toBeCloseTo(78, 0);
    } else {
      // a football match: its small card, a third of the two columns
      expect(Math.abs(c.cell[0]! - (1016 / 3 + 1)), c.id).toBeLessThan(1);
    }
  }
  // two columns of 509 px cells sharing their borders: one clean rectangle
  const widths = await w.getByTestId("sport-slate-block").evaluateAll((els) => els.map((el) => [el.getAttribute("data-sport"), (el as HTMLElement).offsetWidth, (el as HTMLElement).offsetLeft]));
  const full = await w.locator(".gs-sport-grid").evaluate((el) => el.offsetWidth);
  expect(full).toBe(2 * 508 + 1);
  expect(widths).toEqual([["nba", full - 1, 0], ["football", full - 1, 0]]);
  // the widget's box ends where the last block ends
  const end = await w.evaluate((root) => {
    const last = [...root.querySelectorAll('[data-testid="sport-slate-cell"]')].pop()!.getBoundingClientRect();
    return Math.abs(root.getBoundingClientRect().bottom - last.bottom);
  });
  expect(end).toBeLessThan(1);
  // the football-only Slate of the same day has the same matches, in the same order, at footykit's own size
  await place(page, date, "shape:foot", 900);
  const own = await cards(page);
  expect(own.map((c) => c.id)).toEqual(foot.map((c) => c.id));
  for (const c of own) expect([c.w, c.h], c.id).toEqual([561, 96]);
});

test("GT-25: a Combined Slate on a day with football only has one block, \"Football\", and no NBA heading", async ({ page }) => {
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const nbaDays = new Set<string>();
  for (const gd of raw.leagueSchedule.gameDates) for (const g of gd.games) if (g.gameDateTimeUTC) for (const n of [-1, 0, 1]) nbaDays.add(new Date(Date.parse(g.gameDateTimeUTC) - 8 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10));
  const date = snap.matches.filter((x) => !x.tbd).map((x) => slateDay(x.t)).find((day) => !nbaDays.has(day));
  test.skip(!date, "the recorded data has no football day without NBA games near it");
  await open(page);
  await place(page, date!, "shape:mix", 150, "nba+football");
  const w = widget(page, "shape:mix");
  await expect(w).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  const got = await cells(page);
  expect(got.length).toBeGreaterThan(0);
  expect(new Set(got.map((c) => c.sport))).toEqual(new Set(["football"]));
  await expect(w.getByTestId("sport-slate-heading")).toHaveText([`Football · ${got.length}`]);
  // GT-165: three across the Slate's width, or as many as there are
  const full = Math.min(2, got.length) * 508;
  for (const c of got) expect(Math.abs(c.cell[0]! - (full / Math.min(3, got.length) + 1)), c.id).toBeLessThan(1);
});

test("GT-21: an NBA game that starts at 01:00 São Paulo time on the 19th is under the 18th's Combined Slate; the widget picker places one for today", async ({ page }) => {
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  const { raw, date, games } = await bothDay(page);
  const g = games[0]!;
  const late = `${nextDay(date)}T04:00:00Z`; // 01:00 in São Paulo on the next calendar day
  const moved = structuredClone(raw);
  for (const day of moved.leagueSchedule.gameDates) for (const x of day.games) if (x.gameId === g.gameId) x.gameDateTimeUTC = late;
  await page.route("**/calendar/data/schedule.json", (r) => r.fulfill({ json: moved }));
  // the page's clock: that same 01:00
  await open(page, new Date(late));
  await place(page, date, "shape:mix", 150, "nba+football");
  await place(page, nextDay(date), "shape:next", 900, "nba+football");
  await expect(widget(page, "shape:mix")).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  const on = await cells(page);
  const mine = on.find((c) => c.id === g.gameId)!;
  expect(mine.sport).toBe("nba");
  expect(Date.parse(mine.start)).toBe(Date.parse(late));
  // the latest start of that day: the last card of the NBA block (GT-25: the NBA block is above the football one)
  expect(on.filter((c) => c.sport === "nba").at(-1)!.id).toBe(g.gameId);
  await expect(widget(page, "shape:next")).not.toHaveAttribute("data-state", /idle|loading/, { timeout: 30_000 });
  expect((await cells(page, "shape:next")).map((c) => c.id)).not.toContain(g.gameId);

  // "today" in the widget picker is still that day (it is 01:00)
  await page.evaluate(() => void (window as any).editor.selectNone());
  await page.mouse.move(900, 300, { steps: 2 });
  await page.keyboard.press("e");
  await expect(page.getByTestId("widget-picker")).toBeVisible();
  await expect(page.getByTestId("widget-combined")).toHaveCount(3);
  await expect(page.getByTestId("widget-combined").nth(1)).toContainText("NBA + Football Slate · today");
  await page.getByTestId("widget-new-combined").click();
  await expect
    .poll(() => page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).filter((s) => s.type === "sport-slate").map((s) => `${s.props.sports} ${s.props.date}`).sort()))
    .toEqual([`nba+football ${date}`, `nba+football ${date}`, `nba+football ${nextDay(date)}`].sort());
});
