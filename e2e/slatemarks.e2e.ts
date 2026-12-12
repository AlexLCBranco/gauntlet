import { expect, test, type BrowserContext, type Locator, type Page } from "./test";

import { expectNote, NOTE_FIELD, showCalendarNotes } from "./helpers";

/**
 * GT-41: the game marks (the eyes, stay away, the one bet: calendarkit CK-55 / CK-67, footykit FK-113 / FK-117) and
 * the notes' styled words (calendarkit CK-56, footykit FK-114) on the whiteboard's Slates: NBA, NBA + Football,
 * Football and My Slate. A mark is set from the faint eyes under a note's ⇄, in the same menu as on the sites, and is
 * the game's: kept in the same storage as its note (ck:notes:v1, fk:notes:v1), so the sites show it and the other way
 * round. A mark is not a whiteboard undo step (owner, 2026-12-12: Ctrl+Z leaves marks alone, like notes). The menu
 * opens next to the eyes at the Slate's size (CK-66's --slate-pop-scale). A note's coloured words show coloured; words
 * styled in the widget are saved as the note's styles, and the note keeps its size.
 */

const TZ = "America/Sao_Paulo";
// a click that can't land fails in 15 s, not at the test's limit
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 }, actionTimeout: 15_000 });

type RawGame = { gameId: string; gameDateEst: string; gameDateTimeUTC: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
type Snapshot = { matches: { id: string; t: string; tbd?: boolean }[] };

/** The Slate day of an instant: São Paulo's day (UTC-3), starting at 05:00. */
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);

/** A day with football matches and 4 or more NBA games, all of that same NBA night, after the NBA Cup. */
async function bothDay(page: Page) {
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const foot: Record<string, string[]> = {};
  for (const m of snap.matches) if (!m.tbd) (foot[slateDay(m.t)] ??= []).push(m.id);
  const nights: Record<string, RawGame[]> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002") && g.gameDateTimeUTC) (nights[g.gameDateEst.slice(0, 10)] ??= []).push(g);
  const date = Object.keys(nights)
    .sort()
    .find((d) => d >= "2027-01-05" && (foot[d]?.length ?? 0) >= 2 && nights[d]!.length >= 4 && nights[d]!.every((g) => slateDay(g.gameDateTimeUTC) === d))!;
  expect(date, "a day with both sports").toBeTruthy();
  return { date, ids: nights[date]!.map((g) => g.gameId), matches: foot[date]! };
}

const nba = (page: Page) => page.locator('[id="shape:nba"] [data-testid="slate-widget"]');
const mix = (page: Page) => page.locator('[id="shape:mix"] [data-testid="sport-slate-widget"]');
const foot = (page: Page) => page.locator('[id="shape:foot"] [data-testid="sport-slate-widget"]');
const mine = (page: Page) => page.locator('[id="shape:mine"] [data-testid="sport-slate-widget"]');
const nbaCard = (w: Locator, id: string) => w.locator(`.ck-slate-card[data-game-id="${id}"]`);
const footCell = (w: Locator, id: string) => w.locator(`[data-testid="sport-slate-cell"][data-sport="football"][data-id="${id}"]`);
const notes = (page: Page, key: "ck" | "fk") => page.evaluate((k) => JSON.parse(localStorage.getItem(`${k}:notes:v1`) ?? "{}"), key);
const marksOf = async (page: Page, key: "ck" | "fk", id: string) => ((await notes(page, key))[id]?.marks ?? []).slice().sort();
const shapesAt = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().map((s: any) => ({ id: s.id, x: s.x, y: s.y })));
const EMPTY = { x: 1880, y: 1040 };

type Seed = { ck?: object; fk?: object; picks?: string[] };

/** The whiteboard on `date` with the given Slates (notes on show), at half size; stored notes and stars seeded first. */
async function open(page: Page, date: string, shapes: { id: string; type: string; x: number; y: number; props: object }[], seed: Seed = {}) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate((s) => {
    if (s.ck) localStorage.setItem("ck:notes:v1", JSON.stringify(s.ck));
    if (s.fk) localStorage.setItem("fk:notes:v1", JSON.stringify(s.fk));
    if (s.picks) localStorage.setItem("fk:picks:v1", JSON.stringify(s.picks));
  }, seed);
  await page.evaluate((shapes) => {
    const e = (window as any).editor;
    e.run(() => {
      for (const s of shapes) e.createShape({ ...s, meta: { corner: true } });
      e.selectNone();
    }, { history: "ignore" });
  }, shapes);
  await ready(page, shapes.map((s) => s.id));
}

async function ready(page: Page, ids: string[]) {
  for (const id of ids) await expect(page.locator(`[id="${id}"] [data-state]`).first()).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => (window as any).editor.getCurrentPageShapes().every((s: any) => s.props.scale > 0))).toBe(true);
}

/** Opens the marks menu of `spot` and checks it sits next to the eyes, inside the window, at the Slate's size. */
async function openMenu(page: Page, spot: Locator, scale: number) {
  await spot.click();
  const menu = page.getByTestId("marks-menu");
  await expect(menu).toBeVisible();
  const [s, m] = [(await spot.boundingBox())!, (await menu.boundingBox())!];
  // right under (or just over) the eyes, its right edge on theirs
  expect(Math.min(Math.abs(m.y - (s.y + s.height)), Math.abs(m.y + m.height - s.y))).toBeLessThan(12 * scale + 2);
  expect(Math.abs(m.x + m.width - (s.x + s.width))).toBeLessThan(3);
  expect(m.x).toBeGreaterThanOrEqual(0);
  expect(m.y + m.height).toBeLessThanOrEqual(1080);
  // 236 px wide on the sites; drawn at the Slate's size (half here)
  expect(m.width).toBeCloseTo(236 * scale, -1);
  return menu;
}

test("GT-41: a mark set on the whiteboard's NBA and NBA + Football Slates is the game's: on the sites, after a reload, never undone by Ctrl+Z; the menu opens next to the eyes at the Slate's size", async ({ page, context }) => {
  const day = await bothDay(page);
  const [g0, g1] = day.ids as [string, string];
  const m0 = day.matches[0]!;
  await open(page, day.date, [
    { id: "shape:nba", type: "calendarkit-slate", x: 60, y: 110, props: { date: day.date, scale: 0.5 } },
    { id: "shape:mix", type: "sport-slate", x: 960, y: 110, props: { date: day.date, sports: "nba+football", scale: 0.5, hideNotes: false } },
  ]);
  const at = await shapesAt(page);
  // every card of both Slates has the faint eyes (no marks yet)
  await expect(nba(page).getByTestId("marks-spot")).toHaveCount(day.ids.length);
  await expect(mix(page).getByTestId("marks-spot")).toHaveCount(day.ids.length + (await mix(page).locator('[data-testid="sport-slate-cell"][data-sport="football"]').count()));
  const spot = nbaCard(nba(page), g0).getByTestId("marks-spot");
  await expect(spot.locator('[data-mark="eyes"]')).toHaveClass(/ck-mark-faint/);

  // NBA Slate: will watch live + stay away
  const menu = await openMenu(page, spot, 0.5);
  await menu.getByTestId("mark-will-live").click();
  await menu.getByTestId("mark-stay-away").click();
  await expect(menu.getByTestId("mark-will-live")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  expect(await marksOf(page, "ck", g0)).toEqual(["stay-away", "will-live"]);
  await expect(spot).toHaveAttribute("data-marks", /will-live/);
  await expect(spot).toHaveAttribute("data-away", "true");
  // the same game on the Combined Slate shows it at once (the same note)
  await expect(nbaCard(mix(page), g0).getByTestId("marks-spot")).toHaveAttribute("data-marks", /stay-away/);
  // nothing on the whiteboard moved or was made
  expect(await shapesAt(page)).toEqual(at);

  // Combined Slate: the football card's eyes (footykit's menu), the one bet
  const fspot = footCell(mix(page), m0).getByTestId("marks-spot");
  const fmenu = await openMenu(page, fspot, 0.5);
  await fmenu.getByTestId("mark-one-bet").click();
  await page.mouse.click(EMPTY.x, EMPTY.y);
  await expect(fmenu).toHaveCount(0);
  expect(await marksOf(page, "fk", m0)).toEqual(["one-bet"]);
  // and an NBA card there sets the NBA game's mark
  const menu2 = await openMenu(page, nbaCard(mix(page), g1).getByTestId("marks-spot"), 0.5);
  await menu2.getByTestId("mark-watched-rec").click();
  await page.keyboard.press("Escape");
  expect(await marksOf(page, "ck", g1)).toEqual(["watched-rec"]);
  await expect(nbaCard(nba(page), g1).getByTestId("marks-spot")).toHaveAttribute("data-marks", "watched-rec");

  // Ctrl+Z on the whiteboard undoes the whiteboard's last change (a nudge of the NBA Slate) and leaves the marks alone
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.markHistoryStoppingPoint("test move");
    e.updateShape({ id: "shape:nba", type: "calendarkit-slate", x: e.getShape("shape:nba").x + 10 });
  });
  expect((await shapesAt(page))[0].x).toBe(at[0].x + 10);
  await page.mouse.click(EMPTY.x, EMPTY.y);
  await page.keyboard.press("Control+z");
  await expect.poll(shapesAt.bind(null, page)).toEqual(at);
  await page.keyboard.press("Control+z");
  expect(await marksOf(page, "ck", g0)).toEqual(["stay-away", "will-live"]);
  expect(await marksOf(page, "ck", g1)).toEqual(["watched-rec"]);
  expect(await marksOf(page, "fk", m0)).toEqual(["one-bet"]);
  expect(await shapesAt(page)).toEqual(at);

  // after a reload
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await ready(page, ["shape:nba", "shape:mix"]);
  await expect(nbaCard(nba(page), g0).getByTestId("marks-spot")).toHaveAttribute("data-marks", /will-live/);
  await expect(footCell(mix(page), m0).getByTestId("marks-spot")).toHaveAttribute("data-marks", "one-bet");

  // the sites show them
  await expect(await ckSpot(context, day.date, g0)).toHaveAttribute("data-marks", /stay-away/);
  await expect(await fkSpot(context, day.date, m0)).toHaveAttribute("data-marks", "one-bet");
});

test("GT-41: a mark set on CalendarKit's and FootyKit's own Slates shows on the whiteboard at once; the Football Slate and My Slate set them too", async ({ page, context }) => {
  const day = await bothDay(page);
  const [g0] = day.ids as [string];
  const [m0, m1] = day.matches as [string, string];
  await open(
    page,
    day.date,
    [
      { id: "shape:nba", type: "calendarkit-slate", x: 60, y: 110, props: { date: day.date, scale: 0.5 } },
      { id: "shape:foot", type: "sport-slate", x: 960, y: 110, props: { date: day.date, sports: "football", scale: 0.5, hideNotes: false } },
      { id: "shape:mine", type: "sport-slate", x: 960, y: 640, props: { date: day.date, sports: "my-football", scale: 0.5, hideNotes: false } },
    ],
    { picks: [m1] },
  );
  // set on the sites, seen on the whiteboard without a reload
  const ck = await ckSpot(context, day.date, g0);
  await ck.click();
  await ck.page().getByTestId("mark-one-bet").click();
  await expect(nbaCard(nba(page), g0).getByTestId("marks-spot")).toHaveAttribute("data-marks", "one-bet");
  await ck.page().close();
  const fk = await fkSpot(context, day.date, m0);
  await fk.click();
  await fk.page().getByTestId("mark-will-rec").click();
  await expect(footCell(foot(page), m0).getByTestId("marks-spot")).toHaveAttribute("data-marks", "will-rec");
  await fk.page().close();

  // the Football Slate's own menu
  const menu = await openMenu(page, footCell(foot(page), m0).getByTestId("marks-spot"), 0.5);
  await menu.getByTestId("mark-part-2h").click();
  await page.keyboard.press("Escape");
  expect(await marksOf(page, "fk", m0)).toEqual(["part-2h", "will-rec"]);
  // My Slate (its starred match only; notes on show from the start)
  await expect(mine(page).locator('[data-testid="sport-slate-cell"]')).toHaveCount(1);
  const mmenu = await openMenu(page, footCell(mine(page), m1).getByTestId("marks-spot"), 0.5);
  await mmenu.getByTestId("mark-stay-away").click();
  await page.keyboard.press("Escape");
  expect(await marksOf(page, "fk", m1)).toEqual(["stay-away"]);
  await expect(footCell(mine(page), m1).getByTestId("marks-spot")).toHaveAttribute("data-away", "true");
});

test("GT-41: a note's coloured words show coloured on the whiteboard; words styled there are saved as the note's styles; the note keeps its size", async ({ page, context }) => {
  const day = await bothDay(page);
  const [g0] = day.ids as [string];
  const [m0] = day.matches as [string];
  const styled = (text: string) => ({ pre: `${text} stays plain`, live: "", post: "", shown: "pre", fmt: { pre: [[text, { c: "red", b: 1 }], " stays plain"] } });
  await open(
    page,
    day.date,
    [
      // in the middle of the window: the whiteboard's own panels (top corners) stay clear of the style bar
      { id: "shape:nba", type: "calendarkit-slate", x: 300, y: 260, props: { date: day.date, scale: 0.6 } },
      { id: "shape:foot", type: "sport-slate", x: 1100, y: 260, props: { date: day.date, sports: "football", scale: 0.6, hideNotes: false } },
    ],
    { ck: { [g0]: styled("Red bold") }, fk: { [m0]: styled("Red bold") } },
  );
  const cases = [
    { key: "ck" as const, id: g0, card: nbaCard(nba(page), g0) },
    { key: "fk" as const, id: m0, card: footCell(foot(page), m0) },
  ];
  for (const { key, id, card } of cases) {
    await test.step(`${key}: coloured words, styled in the widget`, async () => {
      // shown coloured and bold before any click
      const red = card.getByTestId("note-text").locator("span", { hasText: "Red bold" }).first();
      await expect(red).toHaveCSS("color", "rgb(255, 107, 107)");
      await expect(red).toHaveCSS("font-weight", "700");
      const before = (await card.getByTestId("note").boundingBox())!;
      // opened for typing: still styled; select the last word and colour it green
      await card.getByTestId("note").click();
      const field = card.locator(NOTE_FIELD);
      await expect(field).toBeFocused();
      await page.keyboard.press("End");
      for (let i = 0; i < "plain".length; i++) await page.keyboard.press("Shift+ArrowLeft");
      const bar = page.getByTestId("style-bar");
      await expect(bar).toBeVisible();
      // (the bar opens away from the words on the whiteboard: the last test; its button is pressed where it is)
      await bar.getByTestId("style-color-green").dispatchEvent("click");
      await expect(field).toBeFocused();
      await page.mouse.click(EMPTY.x, EMPTY.y);
      await expect(card.locator(NOTE_FIELD)).toHaveCount(key === "ck" ? 0 : 1);
      await expectNote(card.getByTestId("note-text"), "Red bold stays plain");
      await expect(card.getByTestId("note-text").locator("span", { hasText: /^plain$/ })).toHaveCSS("color", "rgb(76, 217, 138)");
      const segs = (await notes(page, key))[id].fmt.pre as unknown[];
      expect(segs).toContainEqual(["plain", { c: "green" }]);
      expect(segs).toContainEqual(["Red bold", { c: "red", b: 1 }]);
      // the box kept its size
      const after = (await card.getByTestId("note").boundingBox())!;
      expect(Math.abs(after.height - before.height)).toBeLessThan(1);
      expect(Math.abs(after.width - before.width)).toBeLessThan(1);
    });
  }
  // CalendarKit's Slate shows the green word
  const ck = await ckSpot(context, day.date, g0);
  await expect(ck.page().locator(`[data-testid="slate"] [data-game-id="${g0}"] [data-testid="note-text"] span`, { hasText: /^plain$/ })).toHaveCSS("color", "rgb(76, 217, 138)");
  await ck.page().close();
});

// Before calendarkit CK-68 / footykit FK-118 the bar opened ~160 px (CalendarKit) and ~630 px (FootyKit) from the
// selected words. With them it is right on NBA cards, but FootyKit places it from where the last selection put it, so
// on a football card it is 5-40 px off after the selection grows (footykit FK-119). The selection grows one letter at
// a time and the bar is checked after each, so that bug fails this every run. When FK-119 is pinned, drop test.fail.
test("GT-41: the bar that styles a note's selected words opens right over (or under) them on the whiteboard", async ({ page }) => {
  test.fail(true, "FootyKit places the style bar from its last place, not its box's corner (footykit FK-119, GT-41 Blocked)");
  const day = await bothDay(page);
  const [g0] = day.ids as [string];
  const [m0] = day.matches as [string];
  const note = { [g0]: { pre: "Two words", live: "", post: "", shown: "pre" } };
  await open(
    page,
    day.date,
    [
      { id: "shape:nba", type: "calendarkit-slate", x: 300, y: 260, props: { date: day.date, scale: 0.6 } },
      { id: "shape:foot", type: "sport-slate", x: 1100, y: 260, props: { date: day.date, sports: "football", scale: 0.6, hideNotes: false } },
    ],
    { ck: note, fk: { [m0]: note[g0] } },
  );
  const bar = page.getByTestId("style-bar");
  /** how far the bar is from the selection */
  const gap = async () => {
    const b = (await bar.boundingBox())!;
    const sel = await page.evaluate(() => { const r = document.getSelection()!.getRangeAt(0).getBoundingClientRect(); return { x: r.x, y: r.y, h: r.height }; });
    return { right: b.x + b.width, x: Math.abs(b.x - sel.x), y: Math.min(Math.abs(b.y + b.height - sel.y), Math.abs(b.y - (sel.y + sel.h))) };
  };
  for (const card of [nbaCard(nba(page), g0), footCell(foot(page), m0)]) {
    await card.getByTestId("note").click();
    await expect(card.locator(NOTE_FIELD)).toBeFocused();
    await page.keyboard.press("End");
    for (let i = 1; i <= "words".length; i++) {
      await page.keyboard.press("Shift+ArrowLeft");
      await expect(bar).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.getSelection()!.toString().length)).toBe(i);
      await page.waitForTimeout(150); // the kits move the bar on selectionchange, a moment after the key press
      const g = await gap();
      expect(g.x, `${i} letters: bar beside the words`).toBeLessThan(20);
      expect(g.y, `${i} letters: bar over or under the words`).toBeLessThan(20);
      expect(g.right).toBeLessThanOrEqual(1920);
    }
    await page.mouse.click(EMPTY.x, EMPTY.y);
  }
});

/** CalendarKit's own Slate page on `date`, notes on show: the marks spot of game `id`. */
async function ckSpot(context: BrowserContext, date: string, id: string) {
  const ck = await context.newPage();
  await ck.addInitScript((d) => ((window as unknown as { __ckOpenDate?: string }).__ckOpenDate = d), date);
  await ck.goto("/calendar/?view=league&layout=slate");
  await showCalendarNotes(ck);
  const spot = ck.locator(`[data-testid="slate"] [data-game-id="${id}"] [data-testid="marks-spot"]`);
  await expect(spot).toBeVisible();
  return spot;
}

/** FootyKit's own Slate page on `date`, notes on show: the marks spot of match `id`. */
async function fkSpot(context: BrowserContext, date: string, id: string) {
  const fk = await context.newPage();
  await fk.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await fk.goto(`/football/?view=slate&on=${date}`);
  await showCalendarNotes(fk);
  const spot = fk.locator(`[data-testid="slate-card"][data-match-id="${id}"] [data-testid="marks-spot"]`).first();
  await expect(spot).toBeVisible();
  return spot;
}
