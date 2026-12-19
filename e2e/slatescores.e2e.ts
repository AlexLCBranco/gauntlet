import { expect, test, type Locator, type Page } from "./test";

/**
 * GT-24, "Hide scores / Show score": every Slate widget (NBA, Football, NBA + Football) has a "Hide scores" switch on
 * its little bar. Scores are on show on a new Slate. Hidden: no score can be read on any card, nothing else on the
 * card gives the result away (the loser's greyed name), no card changes size, and each game that has a score has a
 * "Show score" button on its card that shows that one game's score. "Show scores" brings them all back.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

type RawGame = { gameId: string; gameStatus: number; gameDateEst: string; gameDateTimeUTC: string };
type Raw = { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
type Snapshot = { matches: { id: string; t: string; st: string; hs?: number; as?: number; tbd?: boolean }[] };

/** The Slate day of an instant: São Paulo's day (UTC-3), starting at 05:00. */
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);
const dayAfter = (d: string) => new Date(Date.parse(`${d}T15:00:00Z`) + 86_400_000);

/** Days from the recorded data: `nba` a night with every game final, `football` the days with the most played
    matches (the Slate itself says which of them it shows scores for: `withScores`), `both` a day that is both (else
    the NBA night), `toCome` a night none of whose games has been played. */
async function days(page: Page) {
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as Raw;
  const played: Record<string, number> = {};
  for (const m of snap.matches) if (m.st === "post" && m.hs !== undefined && m.as !== undefined) played[slateDay(m.t)] = (played[slateDay(m.t)] ?? 0) + 1;
  const nights: Record<string, RawGame[]> = {};
  for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId.startsWith("002") && g.gameDateTimeUTC) (nights[g.gameDateEst.slice(0, 10)] ??= []).push(g);
  const dates = Object.keys(nights).sort();
  const whole = (d: string) => nights[d]!.every((g) => slateDay(g.gameDateTimeUTC) === d);
  const finals = dates.filter((d) => nights[d]!.length >= 3 && nights[d]!.length <= 8 && nights[d]!.every((g) => g.gameStatus === 3) && whole(d)).reverse();
  const nba = finals[0]!;
  const football = Object.keys(played).sort((a, b) => played[b]! - played[a]! || b.localeCompare(a)).slice(0, 8);
  const toCome = dates.find((d) => d >= "2027-01-05" && nights[d]!.length >= 2 && nights[d]!.every((g) => g.gameStatus === 1))!;
  expect(nba, "a night with every game final").toBeTruthy();
  expect(football.length, "days with played football matches").toBeGreaterThan(0);
  expect(toCome, "a night still to come").toBeTruthy();
  return { nba, football, both: finals.find((d) => played[d]) ?? nba, toCome };
}

const widget = (page: Page) => page.locator('[id="shape:s"] .gs-slate');
const props = (page: Page) => page.evaluate(() => (window as any).editor.getShape("shape:s").props as { w: number; h: number; hideScores: boolean; shownScores: string[] });
const place = (page: Page) => page.evaluate(() => { const s = (window as any).editor.getShape("shape:s"); return { x: s.x as number, y: s.y as number }; });

/** One Slate of `date` on the page (right of the style panel, which would cover its first card), as a new one,
    selected (its bar on show). `now`: the test's clock. */
async function open(page: Page, date: string, now: Date, kind: "nba" | "football" | "nba+football", more: object = {}) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: now });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate(
    ({ date, kind, more }) => {
      const e = (window as any).editor;
      const p = { date, scale: 0.6, ...more };
      if (kind === "nba") e.createShape({ id: "shape:s", type: "calendarkit-slate", x: 260, y: 110, props: p, meta: { corner: true } });
      else e.createShape({ id: "shape:s", type: "sport-slate", x: 260, y: 110, props: { ...p, sports: kind }, meta: { corner: true } });
    },
    { date, kind, more },
  );
  await expect(widget(page)).toHaveAttribute("data-state", /ready|empty/, { timeout: 30_000 });
  await page.evaluate(() => void (window as any).editor.select("shape:s"));
  await expect(page.getByTestId("slate-date-bar")).toBeVisible();
}

/** Move the open Slate to the first of `dates` on which it shows a score. */
async function withScores(page: Page, dates: string[]) {
  for (const date of dates) {
    await page.evaluate((date) => { const e = (window as any).editor; e.updateShape({ id: "shape:s", type: e.getShape("shape:s").type, props: { date } }); }, date);
    await expect(widget(page)).toHaveAttribute("data-date", date);
    await expect(widget(page)).toHaveAttribute("data-state", /ready|empty/);
    if (await widget(page).locator(".ck-slate-score:not(:empty), .fk-card-score").count()) return date;
  }
  throw new Error("no day with a score on show");
}

/** Every card of the Slate: its game, its scores as written, whether they can be seen, and the colours of its two
    team names (one colour: nothing says who lost). */
const cards = (w: Locator) =>
  w.evaluate((el) =>
    [...el.querySelectorAll(".ck-slate-card[data-game-id], .fk-card[data-game-id]")].map((c) => {
      const scores = [...c.querySelectorAll<HTMLElement>(".ck-slate-score, .fk-card-score")].filter((s) => s.textContent!.trim());
      const names = [...c.querySelectorAll<HTMLElement>(".ck-slate-name, .fk-card-team .fk-team-name")];
      const r = c.getBoundingClientRect();
      return {
        key: `${c.matches(".fk-card") ? "football" : "nba"}:${c.getAttribute("data-game-id")}`,
        scores: scores.map((s) => s.textContent!.trim()),
        seen: scores.length > 0 && scores.every((s) => getComputedStyle(s).visibility === "visible"),
        hidden: scores.every((s) => getComputedStyle(s).visibility === "hidden"),
        nameColours: new Set(names.map((n) => getComputedStyle(n).color)).size,
        // each team's record and streak on show (they count the game once it is over)
        tells: [...c.querySelectorAll<HTMLElement>(".ck-slate-rec, .ck-slate-streak, .fk-card-streak")].filter((t) => t.textContent!.trim() && getComputedStyle(t).visibility === "visible").length,
        box: { x: r.x, y: r.y, r: r.right, b: r.bottom },
      };
    }),
  );
const buttons = (page: Page) => page.getByTestId("show-score");
const centre = async (l: Locator) => {
  const b = (await l.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

/** The whole behaviour, on the Slate that is open. Returns the cards with a score. */
async function hideAndShow(page: Page) {
  const w = widget(page);
  const bar = page.getByTestId("slate-date-bar");
  const sw = bar.getByTestId("slate-scores");

  // a new Slate: scores on show, no "Show score" button
  await expect(w).toHaveAttribute("data-scores", "shown");
  await expect(sw).toHaveText("Hide scores");
  const before = await cards(w);
  const played = before.filter((c) => c.scores.length);
  expect(played.length, "games with a score").toBeGreaterThan(0);
  expect(played.every((c) => c.seen)).toBe(true);
  await expect(buttons(page)).toHaveCount(0);
  const size = await props(page);
  expect(size.hideScores).toBe(false);

  // hidden: no score to be seen, no loser's grey name, one "Show score" per game with a score, on its own card
  await sw.click();
  await expect(w).toHaveAttribute("data-scores", "hidden");
  await expect(sw).toHaveText("Show scores");
  await expect(buttons(page)).toHaveCount(played.length);
  const hid = await cards(w);
  expect(hid.filter((c) => c.scores.length).every((c) => c.hidden && !c.seen)).toBe(true);
  expect(hid.every((c) => c.nameColours === 1), "no name greyed").toBe(true);
  expect(hid.filter((c) => c.scores.length).every((c) => c.tells === 0), "no record or streak on a game with a score").toBe(true);
  expect(hid.filter((c) => !c.scores.length).map((c) => c.tells), "a game with no score keeps them").toEqual(before.filter((c) => !c.scores.length).map((c) => c.tells));
  expect(hid.map((c) => c.scores), "the scores are still there, only not on show").toEqual(before.map((c) => c.scores));
  const now = await props(page);
  expect([now.w, now.h], "the Slate keeps its size").toEqual([size.w, size.h]);
  for (const c of hid.filter((c) => c.scores.length)) {
    const b = buttons(page).and(page.locator(`[data-game="${c.key}"]`));
    await expect(b).toHaveText("Show score");
    const p = await centre(b);
    expect(p.x > c.box.x && p.x < c.box.r && p.y > c.box.y && p.y < c.box.b, `${c.key}: its button is on its card`).toBe(true);
  }

  // a drag that starts on a button moves the Slate and shows nothing
  const first = played[0]!.key;
  const at = await place(page);
  const from = await centre(buttons(page).and(page.locator(`[data-game="${first}"]`)));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y + 20, { steps: 4 });
  await page.mouse.up();
  const moved = await place(page);
  expect(Math.hypot(moved.x - at.x, moved.y - at.y)).toBeGreaterThan(10);
  expect((await props(page)).shownScores).toEqual([]);
  await expect(buttons(page)).toHaveCount(played.length);

  // "Show score": that game's score only
  const press = await centre(buttons(page).and(page.locator(`[data-game="${first}"]`)));
  await page.mouse.click(press.x, press.y);
  await expect(buttons(page)).toHaveCount(played.length - 1);
  expect((await props(page)).shownScores).toEqual([first]);
  const one = await cards(w);
  for (const c of one.filter((c) => c.scores.length)) expect(c.seen, c.key).toBe(c.key === first);
  expect(one.find((c) => c.key === first)!.tells, "its record and streak are back").toBe(before.find((c) => c.key === first)!.tells);
  expect([(await props(page)).w, (await props(page)).h]).toEqual([size.w, size.h]);

  // one undo hides it again
  await page.evaluate(() => void (window as any).editor.undo());
  await expect(buttons(page)).toHaveCount(played.length);
  expect((await cards(w)).filter((c) => c.scores.length).every((c) => c.hidden)).toBe(true);
  await page.evaluate(() => void (window as any).editor.redo());
  await expect(buttons(page)).toHaveCount(played.length - 1);

  // "Show scores": all back, as before
  await page.evaluate(() => void (window as any).editor.select("shape:s"));
  await sw.click();
  await expect(w).toHaveAttribute("data-scores", "shown");
  await expect(sw).toHaveText("Hide scores");
  await expect(buttons(page)).toHaveCount(0);
  const after = await cards(w);
  expect(after.filter((c) => c.scores.length).every((c) => c.seen)).toBe(true);
  expect(after.map((c) => c.nameColours)).toEqual(before.map((c) => c.nameColours));
  expect(after.map((c) => c.tells)).toEqual(before.map((c) => c.tells));
  expect(await props(page)).toMatchObject({ hideScores: false, shownScores: [] });
  return played;
}

test("GT-24 scores: the NBA Slate's \"Hide scores\" hides every score and the loser's grey name without changing the Slate's size; \"Show score\" on a game shows that game's only; a drag from the button moves the Slate; \"Show scores\" brings all back", async ({ page }) => {
  const d = await days(page);
  await open(page, d.nba, dayAfter(d.nba), "nba");
  // with scores on show a loser's name is greyed: that is what hiding must take away
  expect((await cards(widget(page))).some((c) => c.nameColours === 2)).toBe(true);
  const played = await hideAndShow(page);
  expect(played.every((c) => c.key.startsWith("nba:"))).toBe(true);
});

test("GT-24 scores: the Football Slate has the same \"Hide scores\" and \"Show score\"", async ({ page }) => {
  const d = await days(page);
  await open(page, d.football[0]!, dayAfter(d.nba), "football");
  await withScores(page, d.football);
  const played = await hideAndShow(page);
  expect(played.every((c) => c.key.startsWith("football:"))).toBe(true);
});

test("GT-24 scores: the NBA + Football Slate has the same, on both kinds of card, also with the notes on show", async ({ page }) => {
  const d = await days(page);
  await open(page, d.both, dayAfter(d.both), "nba+football");
  const played = await hideAndShow(page);
  expect(played.some((c) => c.key.startsWith("nba:"))).toBe(true);
  // the NBA cards with their note boxes are other cards (calendarkit's copy): hidden there too
  await page.getByTestId("slate-notes").click();
  await expect(widget(page)).toHaveAttribute("data-notes", "shown");
  await page.getByTestId("slate-scores").click();
  await expect(widget(page)).toHaveAttribute("data-scores", "hidden");
  await expect(buttons(page)).toHaveCount(played.length);
  await expect.poll(async () => (await cards(widget(page))).filter((c) => c.scores.length).every((c) => c.hidden)).toBe(true);
});

test("GT-24 scores: on a night still to come there is no score, so no \"Show score\" button; a Slate added with its scores hidden draws them hidden", async ({ page }) => {
  const d = await days(page);
  await open(page, d.toCome, new Date(`${d.toCome}T15:00:00Z`), "nba");
  await page.getByTestId("slate-scores").click();
  await expect(widget(page)).toHaveAttribute("data-scores", "hidden");
  await expect(buttons(page)).toHaveCount(0);

  await page.evaluate((date) => {
    const e = (window as any).editor;
    e.deleteShape("shape:s");
    e.createShape({ id: "shape:s", type: "calendarkit-slate", x: 260, y: 110, props: { date, scale: 0.6, hideScores: true }, meta: { corner: true } });
  }, d.nba);
  await expect(widget(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  const all = await cards(widget(page));
  expect(all.filter((c) => c.scores.length).length).toBeGreaterThan(0);
  expect(all.filter((c) => c.scores.length).every((c) => c.hidden)).toBe(true);
  await expect(buttons(page)).toHaveCount(all.filter((c) => c.scores.length).length);
});

test("a second Slate added with its scores hidden, when the games are already here, has its \"Show score\" buttons", async ({ page }) => {
  const d = await days(page);
  await open(page, d.nba, dayAfter(d.nba), "nba");
  const games = (await cards(widget(page))).filter((c) => c.scores.length).length;
  expect(games).toBeGreaterThan(0);
  // a new id: the same id put back at once is the same drawn Slate, not a new one
  await page.evaluate((date) => {
    const e = (window as any).editor;
    e.createShape({ id: "shape:s2", type: "calendarkit-slate", x: 260, y: 600, props: { date, scale: 0.5, hideScores: true }, meta: { corner: true } });
  }, d.nba);
  const second = page.locator('[id="shape:s2"] .gs-slate');
  await expect(second).toHaveAttribute("data-state", "ready");
  await expect(second.getByTestId("show-score")).toHaveCount(games);
});
