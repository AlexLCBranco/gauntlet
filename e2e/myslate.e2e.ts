import { expect, test, type Page } from "./test";
import { expectNote, NOTE_FIELD } from "./helpers";

/**
 * GT-33: "My Slate" on the whiteboard (the Slate button's 4th kind): only the football matches starred in footykit
 * (its stars, `fk:picks:v1`), of the day it was added for; it follows the stars (a star given or taken in footykit's
 * tab shows or drops the card here); its notes are on show from the start, as the NBA Slate's, and a note typed here
 * is the match's note in footykit; a day with no star says so and how to star one. Every other football Slate still
 * starts with its notes hidden. Before GT-33 there was no such kind.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

type Snapshot = { matches: { id: string; t: string; tbd?: boolean }[] };
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);
const EMPTY = { x: 1800, y: 1040 };

const widgets = (page: Page) => page.getByTestId("sport-slate-widget");
const mine = (page: Page) => page.locator('[data-testid="sport-slate-widget"][data-sports="my-football"]');
const ids = (page: Page) => mine(page).getByTestId("sport-slate-cell").evaluateAll((els) => els.map((e) => e.getAttribute("data-id")!).sort());
const picksOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("fk:picks:v1") ?? "[]") as string[]);

/** The whiteboard at noon of the snapshot's busiest football day, with `stars(day's match ids)` starred. */
async function open(page: Page, stars: (day: string[]) => string[]) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const by: Record<string, string[]> = {};
  for (const m of snap.matches) if (!m.tbd) (by[slateDay(m.t)] ??= []).push(m.id);
  const date = Object.keys(by).sort((a, b) => by[b]!.length - by[a]!.length || a.localeCompare(b))[0]!;
  const day = by[date]!;
  // a star on another day's match too: it must not show
  const other = Object.keys(by).find((d) => d !== date)!;
  const starred = stars(day);
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate((list) => (list.length ? localStorage.setItem("fk:picks:v1", JSON.stringify(list)) : localStorage.removeItem("fk:picks:v1")), starred.length ? [...starred, by[other]![0]!] : []);
  return { date, day, starred };
}

/** The Slate button's list by its key, then the kind's number. */
async function place(page: Page, key: string, at: { x: number; y: number }) {
  await page.evaluate(() => void (window as any).editor.selectNone());
  await page.mouse.move(at.x, at.y, { steps: 2 });
  await page.keyboard.press("s");
  await expect(page.getByTestId("slate-kinds")).toBeVisible();
  await page.keyboard.press(key);
  await expect(page.getByTestId("slate-kinds")).toHaveCount(0);
}

test("GT-33: My Slate shows only the starred matches of its day, with its notes on show; a star given or taken in footykit's tab shows or drops the card; a new Football Slate still starts with notes hidden and every match", async ({ page, context }) => {
  const { date, day, starred } = await open(page, (d) => [d[0]!, d[2]!]);
  expect(day.length).toBeGreaterThan(3);
  await place(page, "4", { x: 300, y: 200 });
  await expect(mine(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect(mine(page)).toHaveAttribute("data-date", date);
  // only the starred matches of this day (not the other day's starred one)
  expect(await ids(page)).toEqual([...starred].sort());
  await expect(mine(page).getByTestId("sport-slate-header-label")).toContainText("My Slate");
  // notes on show from the start: every card has its note box
  await expect(mine(page)).toHaveAttribute("data-notes", "shown");
  await expect(mine(page).locator(`.fk-card .fk-gnote ${NOTE_FIELD}`)).toHaveCount(2);
  expect(await page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).find((s) => s.props.sports === "my-football").props.hideNotes)).toBe(false);
  // the bar's switch hides them, as on the NBA Slate
  await expect(page.getByTestId("slate-notes")).toHaveText("Hide notes");

  // footykit's own My Slate, in another tab: star one more match there, then take one off
  const footy = await context.newPage();
  await footy.goto("/football/data/snapshot.json");
  await footy.evaluate((id) => {
    const k = "fk:picks:v1";
    localStorage.setItem(k, JSON.stringify([...JSON.parse(localStorage.getItem(k)!), id]));
  }, day[1]!);
  await expect.poll(() => ids(page)).toEqual([day[0]!, day[1]!, day[2]!].sort());
  await expect(mine(page).locator(`.fk-card .fk-gnote ${NOTE_FIELD}`)).toHaveCount(3);
  await footy.evaluate((id) => {
    const k = "fk:picks:v1";
    localStorage.setItem(k, JSON.stringify((JSON.parse(localStorage.getItem(k)!) as string[]).filter((x) => x !== id)));
  }, day[0]!);
  await expect.poll(() => ids(page)).toEqual([day[1]!, day[2]!].sort());
  await footy.close();

  // an all-matches Football Slate: notes hidden, every followed match, starred or not
  await place(page, "2", { x: 300, y: 700 });
  const all = page.locator('[data-testid="sport-slate-widget"][data-sports="football"]');
  await expect(all).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect(all).toHaveAttribute("data-notes", "hidden");
  await expect(all.locator(".fk-gnote")).toHaveCount(0);
  expect(await all.getByTestId("sport-slate-cell").count()).toBeGreaterThan(0);
  await expect(widgets(page)).toHaveCount(2);
});

test("GT-33: a note typed on My Slate is the match's note on footykit's own Slate", async ({ page, context }) => {
  const { date, starred } = await open(page, (d) => [d[0]!]);
  await place(page, "4", { x: 300, y: 200 });
  await expect(mine(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await page.evaluate(() => void (window as any).editor.selectNone());
  const cell = mine(page).getByTestId("sport-slate-cell");
  await expect(cell).toHaveCount(1);
  await cell.getByTestId("note").click();
  await expect(cell.getByTestId("note-text")).toBeFocused();
  await page.keyboard.type("Typed on the whiteboard");
  await page.mouse.click(EMPTY.x, EMPTY.y);
  await expect(cell.getByTestId("note-text")).not.toBeFocused();
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem("fk:notes:v1") ?? "{}")))[starred[0]!]).toMatchObject({ pre: "Typed on the whiteboard", shown: "pre" });

  // footykit's own My Slate of that day shows the same note on that match's card
  const footy = await context.newPage();
  await footy.route("**/football/api/**", (r) => r.fulfill({ status: 404, body: "" }));
  await footy.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await footy.goto(`/football/?view=slate&mine=1&on=${date}`);
  const card = footy.locator(`.fk-card[data-game-id="${starred[0]}"]`);
  await expect(card).toBeVisible({ timeout: 30_000 });
  const show = footy.getByRole("button", { name: /^Show notes$/ });
  if (!(await card.getByTestId("note-text").count()) && (await show.count())) await show.first().click();
  await expectNote(card.getByTestId("note-text"), "Typed on the whiteboard");
  await footy.close();
});

test("GT-33: a day with no starred match says so in plain words, and how to star one; a star then brings its card", async ({ page }) => {
  const { day } = await open(page, () => []);
  await place(page, "4", { x: 300, y: 200 });
  await expect(mine(page)).toHaveAttribute("data-state", "empty", { timeout: 30_000 });
  await expect(mine(page).getByTestId("sport-slate-message")).toContainText("No starred matches on this day");
  await expect(mine(page).getByTestId("sport-slate-message-more")).toHaveText("To star one: open the Football Slate in FootyKit and click the ☆ next to the time of a match. It shows up here.");
  expect(await picksOf(page)).toEqual([]);
  // the star, given by footykit's own store on this page (as a click on its ☆ does)
  await page.evaluate((id) => {
    localStorage.setItem("fk:picks:v1", JSON.stringify([id]));
    window.dispatchEvent(new StorageEvent("storage", { key: "fk:picks:v1" }));
  }, day[0]!);
  await expect(mine(page)).toHaveAttribute("data-state", "ready");
  expect(await ids(page)).toEqual([day[0]!]);
});
