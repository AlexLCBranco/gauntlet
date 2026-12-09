import { expect, test, type Locator, type Page } from "./test";

import { box } from "./helpers";

/**
 * GT-24, notes: on a Combined Slate (NBA + Football) an NBA card has the NBA
 * Slate's own note box: the same card at the same size (both Slates are put
 * on one page and compared), typed, switched and saved the same way, and the
 * same note. Hidden on a new Slate; the bar's switch shows them. The cells
 * take the NBA card's size; no card is squeezed or cut.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

type RawGame = { gameId: string; gameDateEst: string; gameDateTimeUTC: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
type Snapshot = { matches: { id: string; t: string; tbd?: boolean }[] };

/** The Slate day of an instant: São Paulo's day (UTC-3), starting at 05:00. */
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);

/** A day with football matches and 4 or more NBA games, all of that same NBA night, after the NBA Cup (no Cup
    column: a Cup night's cards are wider). */
async function bothDay(page: Page) {
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const foot = new Set(snap.matches.filter((m) => !m.tbd).map((m) => slateDay(m.t)));
  const nights: Record<string, RawGame[]> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002") && g.gameDateTimeUTC) (nights[g.gameDateEst.slice(0, 10)] ??= []).push(g);
  const dates = Object.keys(nights).sort();
  const date = dates.find((d) => d >= "2027-01-05" && foot.has(d) && nights[d]!.length >= 4 && nights[d]!.every((g) => slateDay(g.gameDateTimeUTC) === d))!;
  expect(date, "a day with both sports").toBeTruthy();
  return { date, ids: nights[date]!.map((g) => g.gameId) };
}

const mix = (page: Page) => page.locator('[id="shape:mix"] [data-testid="sport-slate-widget"]');
const single = (page: Page) => page.locator('[id="shape:nba"] [data-testid="slate-widget"]');
const settled = (page: Page) => expect.poll(() => page.evaluate(() => (window as any).editor.getCurrentPageShapes().every((s: any) => s.props.scale > 0))).toBe(true);

/** A Combined Slate of `date` on the left (as a new one: its notes hidden unless `props` says so); with `withNba`,
    the NBA Slate of the same night, notes on show, under it. */
async function open(page: Page, date: string, { props = {}, withNba = false }: { props?: object; withNba?: boolean } = {}) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate(
    ({ date, props, withNba }) => {
      const e = (window as any).editor;
      e.createShape({ id: "shape:mix", type: "sport-slate", x: 240, y: 110, props: { date, sports: "nba+football", scale: 0.4, ...props }, meta: { corner: true } });
      if (withNba) e.createShape({ id: "shape:nba", type: "calendarkit-slate", x: 1000, y: 110, props: { date, scale: 0.4 }, meta: { corner: true } });
    },
    { date, props, withNba },
  );
  await expect(mix(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  if (withNba) await expect(single(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await settled(page);
  await page.evaluate(() => void (window as any).editor.selectNone());
}

const notesMap = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("ck:notes:v1") ?? "{}"));
const noteOf = (w: Locator, gameId: string) => {
  const card = w.locator(`.ck-slate-card[data-game-id="${gameId}"]`);
  return { card, box: card.getByTestId("note"), text: card.getByTestId("note-text"), slot: card.getByTestId("note-slot"), field: card.locator("textarea") };
};
const sizeOf = (l: Locator) => l.evaluate((el) => [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight]);
const shapeAt = (page: Page, id: string) => page.evaluate((id) => { const s = (window as any).editor.getShape(id); return { x: s.x as number, y: s.y as number }; }, id);

test("GT-24 notes: a new Combined Slate has its notes hidden; the bar's \"Show notes\" gives every NBA card the NBA Slate's own note box, the card as big as on the NBA Slate, no card squeezed or cut; one undo hides them; a Football Slate's bar has no notes switch", async ({ page }) => {
  const { date, ids } = await bothDay(page);
  await open(page, date, { withNba: true });
  await expect(mix(page)).toHaveAttribute("data-notes", "hidden");
  await expect(mix(page).locator(".ck-gnote")).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).editor.getShape("shape:mix").props.hideNotes)).toBe(true);
  const hiddenBox = await page.evaluate(() => (window as any).editor.getShape("shape:mix").props.w as number);

  // the switch, on the selected Slate's bar
  await page.evaluate(() => void (window as any).editor.select("shape:mix"));
  const sw = page.getByTestId("slate-notes");
  await expect(sw).toHaveText("Show notes");
  await sw.click();
  await expect(mix(page)).toHaveAttribute("data-notes", "shown");
  await expect(sw).toHaveText("Hide notes");
  await expect(mix(page).locator(".ck-slate-card .ck-gnote")).toHaveCount(ids.length);
  await expect(mix(page).getByTestId("note-switch")).toHaveCount(ids.length);
  // the copy's own header line is not drawn twice
  await expect(mix(page).locator(".ck-slate-header:visible")).toHaveCount(0);
  await settled(page);

  // each NBA card: the NBA Slate's card of that game, same size, same words
  for (const id of ids) {
    const here = mix(page).locator(`.ck-slate-card[data-game-id="${id}"]`);
    const there = single(page).locator(`.ck-slate-card[data-game-id="${id}"]`);
    expect(await sizeOf(here), `card ${id}`).toEqual(await sizeOf(there));
    expect(await here.innerText(), `card ${id}`).toBe(await there.innerText());
    expect(await sizeOf(here.locator(".ck-gnote")), `note box ${id}`).toEqual(await sizeOf(there.locator(".ck-gnote")));
  }

  // every card inside its cell, every cell inside the widget's box; the football cards keep their size
  const layout = await mix(page).evaluate((root) => {
    const r = (el: Element) => el.getBoundingClientRect();
    const inside = (a: DOMRect, b: DOMRect) => a.left >= b.left - 0.5 && a.top >= b.top - 0.5 && a.right <= b.right + 0.5 && a.bottom <= b.bottom + 0.5;
    const cells = [...root.querySelectorAll('[data-testid="sport-slate-cell"]')];
    const s = r(root).width / (root as HTMLElement).offsetWidth;
    return {
      cut: cells.filter((c) => { const card = c.querySelector(".ck-slate-card, .fk-card"); return !card || !inside(r(card), r(c)) || !inside(r(c), r(root)); }).length,
      widths: [...new Set(cells.map((c) => (c as HTMLElement).offsetWidth))],
      nbaCard: (root.querySelector(".ck-slate-card") as HTMLElement).offsetWidth,
      football: [...new Set([...root.querySelectorAll<HTMLElement>(".fk-card")].map((c) => `${c.offsetWidth}x${c.offsetHeight}`))],
      overlap: cells.some((a, i) => cells.some((b, j) => j > i && r(a).left < r(b).right - 1.5 * s && r(b).left < r(a).right - 1.5 * s && r(a).top < r(b).bottom - 1.5 * s && r(b).top < r(a).bottom - 1.5 * s)),
    };
  });
  expect(layout.cut).toBe(0);
  expect(layout.overlap).toBe(false);
  expect(layout.widths).toHaveLength(1);
  expect(layout.widths[0]).toBeGreaterThanOrEqual(layout.nbaCard);
  expect(layout.football).toEqual(["561x96"]);
  // the widget's box followed its cards
  const shownBox = await page.evaluate(() => { const e = (window as any).editor; const s = e.getShape("shape:mix"); const el = document.querySelector('[id="shape:mix"] [data-testid="sport-slate-widget"]') as HTMLElement; return { w: s.props.w as number, want: el.offsetWidth * s.props.scale }; });
  expect(shownBox.w).toBeCloseTo(shownBox.want, 0);
  expect(shownBox.w).toBeGreaterThan(hiddenBox);

  // one undo: hidden again, the box back
  await page.evaluate(() => void (window as any).editor.undo());
  await expect(mix(page)).toHaveAttribute("data-notes", "hidden");
  await expect(mix(page).locator(".ck-gnote")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => (window as any).editor.getShape("shape:mix").props.w as number)).toBeCloseTo(hiddenBox, 0);

  // a Football Slate has no notes yet (GT-29): no switch on its bar
  await page.evaluate((date) => { const e = (window as any).editor; e.createShape({ id: "shape:foot", type: "sport-slate", x: 40, y: 800, props: { date, sports: "football", scale: 0.3 }, meta: { corner: true } }); }, date);
  await expect(page.locator('[id="shape:foot"] [data-testid="sport-slate-widget"]')).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await page.evaluate(() => void (window as any).editor.select("shape:foot"));
  await expect(page.getByTestId("slate-date-bar")).toBeVisible();
  await expect(page.getByTestId("slate-notes")).toHaveCount(0);
});

test("GT-24 notes: on a Combined Slate a click on an NBA card's note opens it; typed, switched with ⇄, saved as the game's note on a click away; the NBA Slate shows the same note at once; a drag from a note moves the Slate and opens nothing", async ({ page }) => {
  const { date, ids } = await bothDay(page);
  await open(page, date, { props: { hideNotes: false }, withNba: true });
  await expect(mix(page)).toHaveAttribute("data-notes", "shown");
  const n = noteOf(mix(page), ids[0]!);
  const other = noteOf(single(page), ids[0]!);
  await expect(n.slot).toHaveText("PRE");
  await expect(n.field).toHaveCount(0);
  const at = await shapeAt(page, "shape:mix");

  await n.box.click();
  await expect(n.field).toBeFocused();
  // letters that are the whiteboard's tool keys, Backspace, Enter: all the note's
  await page.keyboard.type("Rotate the bigs");
  await page.keyboard.press("Backspace");
  await page.keyboard.type("s");
  await page.keyboard.press("Enter");
  await page.keyboard.type("dvx e");
  await expect(n.field).toHaveValue("Rotate the bigs\ndvx e");
  expect(await page.evaluate(() => (window as any).editor.getCurrentToolId())).toBe("select");
  // ⇄ while typing: the LIVE space, the field still open
  await n.card.getByTestId("note-switch").click();
  await expect(n.slot).toHaveText("LIVE");
  await expect(n.field).toBeFocused();
  await page.keyboard.type("Zone in the 4th");
  // a click on the empty page: saved at once, closed
  await page.mouse.click(1800, 1040);
  await expect(n.field).toHaveCount(0);
  await expect(n.text).toHaveText("Zone in the 4th");
  expect((await notesMap(page))[ids[0]!]).toEqual({ pre: "Rotate the bigs\ndvx e", live: "Zone in the 4th", post: "", shown: "live" });
  expect(await shapeAt(page, "shape:mix")).toEqual(at);
  // the same note on the NBA Slate, with no reload
  await expect(other.slot).toHaveText("LIVE");
  await expect(other.text).toHaveText("Zone in the 4th");
  // …and typed there, it shows here
  await other.box.click();
  await expect(other.field).toBeFocused();
  await page.keyboard.type(" late");
  await page.mouse.click(1800, 1040);
  await expect(n.text).toHaveText("Zone in the 4th late");

  // a note that is 3 lines high whatever its length: the card keeps its height
  const h = (await sizeOf(n.card))[1];
  await n.box.click();
  await page.keyboard.type("\n1\n2\n3\n4\n5\n6");
  await page.mouse.click(1800, 1040);
  await expect(n.field).toHaveCount(0);
  expect((await sizeOf(n.card))[1]).toBe(h);

  // a drag from the note moves the Slate and opens nothing
  await page.evaluate(() => void (window as any).editor.selectNone());
  const b = await box(n.box);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 50, b.y + b.height / 2 + 30, { steps: 8 });
  await page.mouse.up();
  const zoom = await page.evaluate(() => (window as any).editor.getZoomLevel() as number);
  const after = await shapeAt(page, "shape:mix");
  expect(after.x - at.x).toBeCloseTo(50 / zoom, 0);
  expect(after.y - at.y).toBeCloseTo(30 / zoom, 0);
  await expect(n.field).toHaveCount(0);
});
