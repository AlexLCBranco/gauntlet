import { expect, test, type Page } from "./test";

import { answer, standIn } from "./betsStandIn";
import { box, expectNote } from "./helpers";

/**
 * GT-165 (owner, 2026-12-31): on a Combined Slate the football matches are footykit's small cards, three across under the
 * NBA cards (they were lines: GT-151), each with the owner's bets on it, the eyes and its note in one line. Always the
 * small card, whatever "Show notes" says (the NBA cards'); a first note is started from the right-click menu.
 * `window.editor` places the Slate (setup only); live scores and odds are answered "nothing" unless a test gives them;
 * the notes are this test's own browser's; the bets are betsStandIn.ts's.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

type RawGame = { gameId: string; gameDateTimeUTC: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
type Match = { id: string; t: string; tbd?: boolean; st: string; v?: string };
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);

const widget = (page: Page, id = "shape:mix") => page.locator(`[id="${id}"] [data-testid="sport-slate-widget"]`);
const cards = (page: Page) => widget(page).locator('[data-testid="sport-slate-cell"][data-sport="football"]');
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
  await expect(cards(page)).toHaveCount(3);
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


const sheetProps = (page: Page) => page.evaluate(() => { const s = (window as any).editor.getShape("shape:mix"); return { x: s.x as number, w: s.props.w as number, h: s.props.h as number }; });
const shot = async (page: Page, name: string) => void (process.env.SHOTS && (await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` })));
const rects = (page: Page) => cards(page).evaluateAll((els) => els.map((el) => { const [c, k] = [el.getBoundingClientRect(), el.querySelector(".fk-card")!.getBoundingClientRect()]; return { x: c.x, y: c.y, w: c.width, h: c.height, off: Math.max(...[k.left - c.left, k.right - c.right, k.top - c.top, k.bottom - c.bottom].map(Math.abs)) }; }));
/** The two teams of a match, as footykit writes them. */
const teamsOf = (snap: unknown, id: string) => {
  const s = snap as { teams: Record<string, { name: string; short?: string }>; matches: { id: string; h: string; a: string }[] };
  const m = s.matches.find((x) => x.id === id)!;
  return [m.h, m.a].map((t) => s.teams[t]!.short || s.teams[t]!.name) as [string, string];
};

for (const { cols, hideNotes } of [{ cols: 2, hideNotes: true }, { cols: 3, hideNotes: true }, { cols: 3, hideNotes: false }])
  test(`three matches are three small cards side by side, as wide as the Slate, under "Football · 3" (${cols} columns of NBA cards, notes ${hideNotes ? "hidden" : "on show"})`, async ({ page }) => {
    await open(page, { props: { cols, hideNotes, scale: hideNotes ? 0.9 : 0.6 } });
    await expect(widget(page).getByTestId("sport-slate-heading")).toHaveText([/^NBA · \d+$/, "Football · 3"]);
    await settled(page);
    const [w, r] = [await box(widget(page)), await rects(page)];
    const nba = await box(widget(page).locator('[data-testid="sport-slate-block"][data-sport="nba"]'));
    expect(new Set(r.map((c) => Math.round(c.y))).size, "one row").toBe(1);
    expect(r[0]!.y).toBeGreaterThan(nba.y + nba.height);
    expect(Math.abs(r[0]!.x - w.x)).toBeLessThan(1.5);
    expect(Math.abs(r[2]!.x + r[2]!.w - (w.x + w.width))).toBeLessThan(2.5);
    r.forEach((c, i) => {
      expect(Math.abs(c.w - w.width / 3)).toBeLessThan(2);
      expect(c.off, "the card fills its cell").toBeLessThan(1.5);
      if (i) expect(Math.abs(c.x - (r[i - 1]!.x + r[i - 1]!.w))).toBeLessThan(2);
    });
    // the card itself: last games, stadium, eyes; no note box, no line, no pencil
    for (const sel of [".fk-fgstrip", '[data-testid="card-stadium"]', '[data-testid="card-eyes"]']) await expect(cards(page).first().locator(sel).first()).toBeVisible();
    await expect(widget(page).locator(".fk-gnote, .gs-line, .gs-line-pencil")).toHaveCount(0);
    await shot(page, `cards-${cols}-${hideNotes}`);
  });

test("one column of NBA cards: the football cards stand under each other, as wide as they are", async ({ page }) => {
  await open(page, { props: { cols: 1 } });
  const [w, r] = [await box(widget(page)), await rects(page)];
  expect(new Set(r.map((c) => Math.round(c.x))).size).toBe(1);
  for (const c of r) expect(Math.abs(c.w - w.width)).toBeLessThan(2.5);
});

test("a Slate saved while the football was lines changes to the cards by itself: its width stays, its height follows", async ({ page }) => {
  await open(page);
  await settled(page);
  const own = await sheetProps(page);
  // as it was saved: three lines of 32 px under the NBA cards
  await page.evaluate((h) => void (window as any).editor.updateShape({ id: "shape:mix", type: "sport-slate", props: { h } }), own.h - 40);
  await page.waitForTimeout(1500);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(cards(page)).toHaveCount(3, { timeout: 30_000 });
  await settled(page);
  const after = await sheetProps(page);
  expect(after.w).toBeCloseTo(own.w, 0);
  expect(after.h).toBeCloseTo(own.h, 0);
});

test("a card has your bets on that match and how they came out; the same bet twice is one line; a hidden score hides the results", async ({ page }) => {
  const days: Parameters<typeof standIn>[1] = {};
  await standIn(page, days);
  const { date, ids, snap } = await open(page, { st: "post" });
  const [[h0, a0], [h1, a1]] = [teamsOf(snap, ids[0]!), teamsOf(snap, ids[1]!)];
  const bet = (title: string, game: string, label: string, more: object = {}) => ({ title, game, settled: label !== "Pending", pill: { label, tone: label === "Won" ? "win" : label === "Lost" ? "loss" : "pending" }, stake: "R$ 10,00", odds: "1.90", kind: "bet", ...more });
  const list = [bet(`${h0} G`, `${h0} x ${a0}`, "Won", { twice: true }), bet(`${h0} G`, `${h0} x ${a0}`, "Won", { twice: true }), bet(`${h0} 2h G`, `${a0} vs ${h0}`, "Lost"), bet("Over 2.5", `${h1} x ${a1}`, "Pending"), bet("Knicks ML", "Knicks @ Cavaliers", "Won")];
  const base = answer(date, list.length);
  days[date] = { ...base, cards: base.cards.map((c, i) => ({ ...c, ...list[i]! })) };
  await page.reload();
  await expect(cards(page)).toHaveCount(3, { timeout: 30_000 });
  const on = (i: number) => page.locator(`[id="shape:mix"] [data-testid="sport-slate-cell"][data-id="${ids[i]}"] .fk-card-bet-text`);
  await expect(on(0)).toHaveText([`${h0} G ×2 · won`, `${h0} 2h G · lost`], { timeout: 15_000 });
  await expect(on(1)).toHaveText(["Over 2.5"]);
  await expect(on(2)).toHaveCount(0);
  for (const i of [0, 1]) await expect(on(0).nth(i)).toBeVisible();
  await shot(page, "bets");
  await page.evaluate(() => void (window as any).editor.updateShape({ id: "shape:mix", type: "sport-slate", props: { hideScores: true } }));
  await expect(on(0)).toHaveText([`${h0} G ×2`, `${h0} 2h G`]);
  const show = widget(page).locator(`[data-testid="show-score"][data-game="football:${ids[0]}"]`);
  await expect(show).toBeVisible();
  // over the score's place, not the names
  const [s, name] = [await box(show), await box(cards(page).and(page.locator(`[data-id="${ids[0]}"]`)).locator('[data-side="home"] .fk-card-team'))];
  expect(s.x).toBeGreaterThanOrEqual(name.x + name.width - 1);
  await shot(page, "bets-hidden");
  await show.click();
  await expect(on(0)).toHaveText([`${h0} G ×2 · won`, `${h0} 2h G · lost`]);
});

test("the eyes save the match's mark, and the Board button leaves them free", async ({ page }) => {
  const { ids } = await open(page);
  const card = cards(page).and(page.locator(`[data-id="${ids[0]}"]`));
  const eyes = card.getByTestId("marks-spot");
  const t = await box(card.locator(".fk-card-time"));
  await page.mouse.move(t.x + 4, t.y + t.height / 2, { steps: 3 });
  const board = widget(page).locator(`[data-testid="game-board-button"][data-board-game="m-${ids[0]}"]`);
  await expect(board).toBeVisible();
  await shot(page, "board");
  const [b, e] = [await box(board), await box(eyes)];
  expect(b.x + b.width <= e.x + 0.5 || b.y >= e.y + e.height - 0.5 || b.y + b.height <= e.y + 0.5, "the button is not over the eyes").toBe(true);
  // it is still there when the pointer reaches it
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
  await expect(board).toBeVisible();
  await eyes.click();
  const menu = page.getByTestId("marks-menu");
  await menu.getByTestId("mark-will-live").click();
  await expect.poll(async () => (await notesMap(page))[ids[0]!]?.marks).toEqual(["will-live"]);
  await shot(page, "eyes");
  await page.mouse.click(EMPTY.x, EMPTY.y);
  await expect(menu).toHaveCount(0);
  await expect(eyes).toHaveAttribute("data-marks", "will-live");
});

test("a note is one line on the card: a click on it opens the box to change it, and it closes when left", async ({ page }) => {
  const { ids } = await open(page, { notes: ([a]) => ({ [a!]: { pre: "", live: "Low block", post: "", shown: "live" } }) });
  const card = cards(page).and(page.locator(`[data-id="${ids[0]}"]`));
  const line = card.getByTestId("note-line-text");
  await expect(line).toHaveText("Low block");
  await expect(widget(page).getByTestId("note-line")).toHaveCount(1);
  await shot(page, "note-line");
  await settled(page);
  const h0 = (await sheetProps(page)).h;
  await line.click();
  const field = card.getByTestId("note-text");
  await expect(field).toBeFocused();
  // letters that are the whiteboard's tool keys too
  await page.keyboard.type(" dvx");
  await expectNote(field, "Low block dvx");
  await settled(page);
  await shot(page, "note-open");
  await page.mouse.click(EMPTY.x, EMPTY.y);
  await expect(field).toHaveCount(0);
  await expect(line).toHaveText("Low block dvx");
  expect((await notesMap(page))[ids[0]!].live).toBe("Low block dvx");
  await expect.poll(async () => (await sheetProps(page)).h).toBeCloseTo(h0, 0);
});

test("a match with no note: “Write a note” in its right-click menu opens the box; left empty, nothing stays", async ({ page }) => {
  const { ids } = await open(page);
  const card = cards(page).and(page.locator(`[data-id="${ids[1]}"]`));
  const field = card.getByTestId("note-text");
  const ask = async () => {
    const t = await box(card.locator(".fk-card-time"));
    await page.mouse.click(t.x + 4, t.y + t.height / 2, { button: "right" });
    await page.getByTestId("thing-write-note").click();
    await expect(field).toBeFocused();
  };
  await settled(page);
  const h0 = (await sheetProps(page)).h;
  await ask();
  await page.mouse.click(EMPTY.x, EMPTY.y);
  await expect(field).toHaveCount(0);
  await expect.poll(async () => (await sheetProps(page)).h).toBeCloseTo(h0, 0);
  await expect(card.getByTestId("note-line")).toHaveCount(0);
  await ask();
  await page.keyboard.type("Press high");
  await page.mouse.click(EMPTY.x, EMPTY.y);
  await expect(field).toHaveCount(0);
  await expect(card.getByTestId("note-line-text")).toHaveText("Press high");
  expect((await notesMap(page))[ids[1]!].pre).toBe("Press high");
});
