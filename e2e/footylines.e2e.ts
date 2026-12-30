import { expect, test, type Page } from "./test";

import { box, expectNote } from "./helpers";

/**
 * GT-151 (owner, 2026-12-28: "lines"): on a Combined Slate the football matches are one line each across the widget,
 * under the NBA cards, not cards. The columns line up; a match's note is hidden while empty, the pencil opens it, and
 * one with something written shows by itself; resting on a line shows what left it (each side's last games, the
 * stadium); the NBA cards keep their size. `window.editor` places the Slate (setup only); live scores and odds are
 * answered "nothing" unless a test gives them; the notes are this test's own browser's.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

type RawGame = { gameId: string; gameDateTimeUTC: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
type Match = { id: string; t: string; tbd?: boolean; st: string; v?: string };
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);

const widget = (page: Page, id = "shape:mix") => page.locator(`[id="${id}"] [data-testid="sport-slate-widget"]`);
const lines = (page: Page) => widget(page).locator('[data-testid="sport-slate-cell"][data-sport="football"]');
const EMPTY = { x: 1880, y: 1060 };

/** The day with 3 or more NBA games that has the most football matches, played (`st` "post") or to come; the page gets
    only 3 of those matches (footykit's own choice of a Football Slate's), then opens at that day's noon. */
async function open(page: Page, { st = "pre", props = {}, notes }: { st?: "pre" | "post"; props?: object; notes?: (ids: string[]) => object } = {}) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as { matches: Match[] };
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const nba: Record<string, number> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002") && g.gameDateTimeUTC) nba[slateDay(g.gameDateTimeUTC)] = (nba[slateDay(g.gameDateTimeUTC)] ?? 0) + 1;
  const foot: Record<string, Match[]> = {};
  for (const m of snap.matches) if (!m.tbd && m.st === st && m.v) (foot[slateDay(m.t)] ??= []).push(m);
  const days = Object.keys(foot)
    .filter((d) => (nba[d] ?? 0) >= 3 && foot[d]!.length >= 3)
    .sort((a, b) => foot[b]!.length - foot[a]!.length || a.localeCompare(b));
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  const place = (id: string, more: object) => page.evaluate(({ id, more }) => void (window as any).editor.createShape({ id, type: "sport-slate", x: 40, y: 110, props: more, meta: { corner: true } }), { id, more });
  // which matches the Football Slate shows that day: 3 of them stay
  let date = "";
  let ids: string[] = [];
  for (const d of days) {
    date = d;
    await place("shape:probe", { date, sports: "football" });
    await expect(widget(page, "shape:probe")).toHaveAttribute("data-state", /ready|empty/, { timeout: 30_000 });
    ids = (await widget(page, "shape:probe").getByTestId("sport-slate-cell").evaluateAll((els) => els.map((e) => e.getAttribute("data-id")!))).filter((id) => foot[d]!.some((m) => m.id === id)).slice(0, 3);
    await page.evaluate(() => void (window as any).editor.deleteShape("shape:probe"));
    await expect(widget(page, "shape:probe")).toHaveCount(0);
    if (ids.length === 3) break;
  }
  expect(ids, "a day with NBA games and 3 matches").toHaveLength(3);
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.route("**/football/data/snapshot.json", async (r) => {
    const res = await r.fetch();
    const all = (await res.json()) as { matches: Match[] };
    await r.fulfill({ response: res, json: { ...all, matches: all.matches.filter((m) => ids.includes(m.id) || slateDay(m.t) !== date) } });
  });
  await page.evaluate((n) => void localStorage.setItem("fk:notes:v1", JSON.stringify(n)), notes?.(ids) ?? {});
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await place("shape:mix", { date, sports: "nba+football", scale: 0.9, ...props });
  await expect(widget(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect(lines(page)).toHaveCount(3);
  await page.evaluate(() => void (window as any).editor.selectNone());
  return { date, ids, snap };
}
const notesMap = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("fk:notes:v1") ?? "{}"));
/** The widget's box on the page is as big as what is drawn in it. */
const settled = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(() => {
        const s = (window as any).editor.getShape("shape:mix");
        const el = document.querySelector('[id="shape:mix"] [data-testid="sport-slate-widget"]') as HTMLElement;
        return Math.abs(s.props.w - el.offsetWidth * s.props.scale) < 1 && Math.abs(s.props.h - el.offsetHeight * s.props.scale) < 1;
      }),
    )
    .toBe(true);

/** Every piece of a line, in the order it is read, with its left and right edge on screen. */
const PIECES = {
  time: ".fk-card-time",
  home: '[data-side="home"] .fk-card-teamcell',
  away: '[data-side="away"] .fk-card-teamcell',
  round: ".fk-card-chips",
  "home last": '[data-side="home"] .fk-card-streak',
  "away last": '[data-side="away"] .fk-card-streak',
  "home price": '[data-side="home"] .fk-card-odds',
  "away price": '[data-side="away"] .fk-card-odds',
  pencil: ".gs-line-pencil",
};
const edges = (page: Page) =>
  lines(page).evaluateAll(
    (els, pieces) =>
      els.map((el) => ({
        box: ((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height }))(el.getBoundingClientRect()),
        at: Object.entries(pieces).map(([name, sel]) => {
          const r = el.querySelector(sel)!.getBoundingClientRect();
          return { name, left: r.left, right: r.right, mid: (r.top + r.bottom) / 2 };
        }),
      })),
    PIECES,
  );

for (const cols of [1, 2, 3])
  test(`three matches are three lines the widget's full width under "Football · 3", every column at the same place (${cols} column${cols > 1 ? "s" : ""} of NBA cards)`, async ({ page }) => {
    await open(page, { props: { cols, ...(cols === 3 ? { scale: 0.8 } : {}) } });
    await expect(widget(page).getByTestId("sport-slate-heading")).toHaveText([/^NBA · \d+$/, "Football · 3"]);
    const all = await edges(page);
    const w = await box(widget(page));
    all.forEach((l, i) => {
      expect(Math.abs(l.box.x - w.x)).toBeLessThan(1.5);
      expect(Math.abs(l.box.w - w.width)).toBeLessThan(2.5);
      // one line: under the one before, every piece on its middle, in reading order, none over the next
      if (i) expect(l.box.y).toBeGreaterThan(all[i - 1]!.box.y + l.box.h - 2);
      l.at.forEach((p, n) => {
        expect(Math.abs(p.mid - (l.box.y + l.box.h / 2)), `${p.name} on the line`).toBeLessThan(4);
        if (n) expect(p.left, `${p.name} after ${l.at[n - 1]!.name}`).toBeGreaterThanOrEqual(l.at[n - 1]!.right - 0.5);
        expect(Math.abs(p.left - all[0]!.at[n]!.left), `${p.name}: left edge`).toBeLessThan(0.5);
        expect(Math.abs(p.right - all[0]!.at[n]!.right), `${p.name}: right edge`).toBeLessThan(0.5);
      });
    });
    expect(all[0]!.box.h).toBeLessThan(40);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/lines-${cols}.png` });
  });

test("a line has today's prices, each in its team's column", async ({ page }) => {
  await open(page);
  const ids = await lines(page).evaluateAll((els) => els.map((e) => e.getAttribute("data-id")!));
  await page.route("**/football/api/day**", (r) => r.fulfill({ json: { matches: [], odds: Object.fromEntries(ids.map((id, i) => [id, { h: 1.5 + i, d: 3.4, a: 12.25 + i }])) } }));
  // the day is asked for again when the tab comes back
  await page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));
  await expect(lines(page).locator('[data-side="home"] .fk-card-odds')).toHaveText(["1.50", "2.50", "3.50"]);
  await expect(lines(page).locator('[data-side="away"] .fk-card-odds')).toHaveText(["12.25", "13.25", "14.25"]);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/prices.png` });
});

test("the pencil opens an empty note under its line; typed text is saved as the match's note; left empty it goes away again", async ({ page }) => {
  const { ids } = await open(page);
  const line = lines(page).nth(1);
  const field = line.getByTestId("note-text");
  await expect(widget(page).locator(".fk-gnote")).toHaveCount(0);
  await settled(page);
  const h = () => page.evaluate(() => (window as any).editor.getShape("shape:mix").props.h as number);
  const h0 = await h();
  // opened and left with nothing in it: gone, the widget its old height
  await line.getByTestId("line-pencil").click();
  await expect(field).toBeFocused();
  await settled(page);
  expect(await h()).toBeGreaterThan(h0);
  await page.mouse.click(EMPTY.x, EMPTY.y);
  await expect(widget(page).locator(".fk-gnote")).toHaveCount(0);
  await expect.poll(h).toBeCloseTo(h0, 0);
  // typed in, tool letters too: saved, and it stays open
  await line.getByTestId("line-pencil").click();
  await expect(field).toBeFocused();
  await page.keyboard.type("dvx press high");
  await expectNote(field, "dvx press high");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/note.png` });
  await page.mouse.click(EMPTY.x, EMPTY.y);
  await expect(field).not.toBeFocused();
  expect((await notesMap(page))[ids[1]!].pre).toBe("dvx press high");
  await page.waitForTimeout(500);
  await expect(widget(page).locator(".fk-gnote")).toHaveCount(1);
  // emptied: it stays while it is typed in, and goes when left
  await line.getByTestId("line-pencil").click();
  await expect(field).toBeFocused();
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Backspace");
  await expect(field).toBeFocused();
  await page.mouse.click(EMPTY.x, EMPTY.y);
  await expect(widget(page).locator(".fk-gnote")).toHaveCount(0);
  // nothing got picked on the way
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds())).toEqual([]);
  // a drag that starts on the pencil moves the Slate and opens nothing
  const p = await box(line.getByTestId("line-pencil"));
  const x0 = await page.evaluate(() => (window as any).editor.getShape("shape:mix").x as number);
  await page.mouse.move(p.x + 5, p.y + 5);
  await page.mouse.down();
  await page.mouse.move(p.x + 65, p.y + 25, { steps: 6 });
  await page.mouse.up();
  expect(await page.evaluate(() => (window as any).editor.getShape("shape:mix").x as number)).toBeGreaterThan(x0 + 30);
  await expect(widget(page).locator(".fk-gnote")).toHaveCount(0);
});

test("a match with a note, or a mark, shows it by itself, whatever the Slate's “Show notes” says", async ({ page }) => {
  const { ids } = await open(page, { notes: ([a, , c]) => ({ [a!]: { pre: "", live: "Low block", post: "", shown: "live" }, [c!]: { pre: "", live: "", post: "", shown: "pre", marks: ["away"] } }) });
  await expect(widget(page)).toHaveAttribute("data-notes", "hidden");
  await expect(widget(page).locator(".fk-gnote")).toHaveCount(2);
  const first = lines(page).and(page.locator(`[data-id="${ids[0]}"]`));
  await expectNote(first.getByTestId("note-text"), "Low block");
  await expect(first.getByTestId("note-slot")).toHaveText("LIVE");
  // the note is under its line, inside the widget
  const [row, note, w] = [await box(first.locator(".fk-card-time")), await box(first.getByTestId("note")), await box(widget(page))];
  expect(note.y).toBeGreaterThanOrEqual(row.y + row.height - 1);
  expect(note.x + note.width).toBeLessThanOrEqual(w.x + w.width);
  await page.evaluate(() => void (window as any).editor.updateShape({ id: "shape:mix", type: "sport-slate", props: { hideNotes: false } }));
  await expect(widget(page)).toHaveAttribute("data-notes", "shown");
  await expect(widget(page).locator(".fk-gnote")).toHaveCount(2);
});

test("resting on a line shows each side's last games as squares and the stadium; its chips keep their own windows", async ({ page }) => {
  const { ids, snap } = await open(page);
  const line = lines(page).first();
  await expect(line.locator(".fk-fgstrip:visible, .fk-card-venue:visible")).toHaveCount(0);
  const v = await box(line.locator('[data-side="home"] .fk-card-teamcell'));
  const rest = () => page.mouse.move(v.x + v.width - 3, v.y + v.height / 2, { steps: 4 });
  await rest();
  const pop = page.getByTestId("line-popup");
  await expect(pop).toBeVisible();
  await expect(pop.getByTestId("strip")).toHaveCount(2);
  expect(await pop.getByTestId("strip-slot").count()).toBeGreaterThanOrEqual(10);
  await expect(pop.getByTestId("card-stadium")).toContainText(snap.matches.find((m) => m.id === ids[0])!.v!);
  await expect(pop.getByTestId("card-stadium")).toBeVisible();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/hover.png` });
  // the pointer can go into it; it closes when the pointer leaves
  const b = await box(pop);
  expect(b.y).toBeGreaterThanOrEqual(v.y + v.height - 1);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
  await page.waitForTimeout(300);
  await expect(pop).toBeVisible();
  await page.mouse.move(EMPTY.x, EMPTY.y, { steps: 2 });
  await expect(pop).toHaveCount(0);
  // a chip with a window of its own opens that one, in the line window's place
  await rest();
  await expect(pop).toBeVisible();
  const s = await box(line.locator("[data-streak]").first());
  await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2, { steps: 4 });
  await expect(page.getByTestId("streak-popup")).toBeVisible();
  await expect(pop).toHaveCount(0);
  // a pan closes it at once
  await page.mouse.move(EMPTY.x, EMPTY.y, { steps: 2 });
  await rest();
  await expect(pop).toBeVisible();
  await page.evaluate(() => void (window as any).editor.setCamera({ x: -3000, y: 0, z: 1 }, { force: true }));
  await expect(pop).toHaveCount(0);
});

test("a played match with its score hidden: “Show score” covers no name, and the line's hover window gives nothing away", async ({ page }) => {
  await open(page, { st: "post", props: { hideScores: true } });
  const line = lines(page).first();
  const id = await line.getAttribute("data-id");
  const show = widget(page).locator(`[data-testid="show-score"][data-game="football:${id}"]`);
  await expect(show).toBeVisible();
  const [b, away] = [await box(show), await box(line.locator('[data-side="away"] .fk-card-teamcell'))];
  expect(b.x).toBeGreaterThanOrEqual(away.x + away.width);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/hidden.png` });
  const h = await box(line.locator('[data-side="home"] .fk-card-teamcell'));
  await page.mouse.move(h.x + h.width - 3, h.y + h.height / 2, { steps: 4 });
  const pop = page.getByTestId("line-popup");
  await expect(pop).toBeVisible();
  await expect(pop.locator(`.fk-fg-sq[data-match="${id}"]:visible`)).toHaveCount(0);
  await expect(pop.locator(".fk-form[title], .fk-fg[title]")).toHaveCount(0);
  await page.mouse.move(EMPTY.x, EMPTY.y, { steps: 2 });
  await show.click();
  await expect(line.getByTestId("card-score").first()).toBeVisible();
  await expect(show).toHaveCount(0);
});

test("the NBA cards measure the same as on the NBA Slate, and a line's Board button stands clear of its pencil", async ({ page }) => {
  const { date, ids } = await open(page);
  await page.evaluate((date) => void (window as any).editor.createShape({ id: "shape:nba", type: "calendarkit-slate", x: 980, y: 110, props: { date, scale: 0.9 }, meta: { corner: true } }), date);
  const single = page.locator('[id="shape:nba"] [data-testid="slate-widget"]');
  await expect(single).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await page.evaluate(() => void (window as any).editor.updateShape({ id: "shape:nba", type: "calendarkit-slate", props: { hideNotes: true } }));
  const sizes = (l: ReturnType<typeof widget>) => l.locator(".ck-slate-card").evaluateAll((els) => [...new Set(els.map((e) => `${(e as HTMLElement).offsetWidth} × ${(e as HTMLElement).offsetHeight}`))]);
  await expect.poll(() => sizes(single)).toEqual(["509 × 78"]);
  expect(await sizes(widget(page))).toEqual(["509 × 78"]);
  const line = lines(page).first();
  const t = await box(line.locator(".fk-card-time"));
  await page.mouse.move(t.x + 4, t.y + t.height / 2, { steps: 3 });
  const board = widget(page).locator(`[data-testid="game-board-button"][data-board-game="m-${ids[0]}"]`);
  await expect(board).toBeVisible();
  const [b, p, o, l] = [await box(board), await box(line.getByTestId("line-pencil")), await box(line.locator('[data-side="away"] .fk-card-odds')), await box(line)];
  expect(b.x + b.width).toBeLessThanOrEqual(p.x + 0.5);
  expect(b.x).toBeGreaterThanOrEqual(o.x + o.width - 0.5);
  expect(Math.abs(b.y + b.height / 2 - (l.y + l.height / 2))).toBeLessThan(4);
  // it is still there when the pointer reaches it
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
  await expect(board).toBeVisible();
});
