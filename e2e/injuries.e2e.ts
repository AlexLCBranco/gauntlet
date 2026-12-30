import { readFileSync } from "node:fs";

import { shorten } from "../api/_lib/injuries.js";
import { openBoard } from "./betsStandIn";
import { whiteboardSaved } from "./helpers";
import { expect, test, type Page } from "./test";

/**
 * GT-80: the Injuries widget (src/injuries/). The site's /api/injuries is a stand-in made from a saved copy of ESPN's
 * list (asked 2026-12-22): the real feed is never asked. The day's games are the local calendarkit's own schedule; the
 * clock stands on 2026-12-22, the day of the copy.
 */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const DAY = "2026-12-22";
const NOON = new Date(`${DAY}T15:00:00Z`);
const TRI: Record<string, string> = { GSW: "GS", NOP: "NO", NYK: "NY", SAS: "SA", UTA: "UTAH", WAS: "WSH" };
type P = { id: string; team: string; name: string; full: string; status: string; why: string; at: string; back: string };

interface Feed {
  asked: number;
  down: boolean;
  stamp: string;
  players: P[];
}
/** The saved list, its teams moved onto the night's first two games, so the test holds whatever the schedule says. */
async function feed(page: Page, date = DAY): Promise<{ f: Feed; teams: string[] }> {
  const raw = (await (await page.request.get("/calendar/data/schedule.json")).json()) as { leagueSchedule: { gameDates: { games: any[] }[] } };
  const games = raw.leagueSchedule.gameDates
    .flatMap((d) => d.games)
    .filter((g) => String(g.gameDateEst).startsWith(date))
    .sort((a, b) => Date.parse(a.gameDateTimeUTC) - Date.parse(b.gameDateTimeUTC));
  expect(games.length).toBeGreaterThan(1);
  const abbr = (t: string) => TRI[t] ?? t;
  const teams = [games[0], games.at(-1)].flatMap((g) => [abbr(g.awayTeam.teamTricode), abbr(g.homeTeam.teamTricode)]);
  const saved = shorten(JSON.parse(readFileSync("src/injuries/fixtures/espn-injuries.json", "utf8")))!.players as P[];
  const to: Record<string, string> = { NY: teams[0]!, PHI: teams[1]!, DAL: teams[2]!, GS: teams[3]! };
  const idle = ["ATL", "BOS", "BKN", "CHA", "CHI", "CLE", "DEN", "DET", "HOU", "IND", "LAC", "LAL", "MEM", "MIA", "MIL"].find((t) => !games.some((g) => [abbr(g.awayTeam.teamTricode), abbr(g.homeTeam.teamTricode)].includes(t)))!;
  const f: Feed = { asked: 0, down: false, stamp: "one", players: saved.map((p) => ({ ...p, team: to[p.team] ?? idle })) };
  await page.context().route(/\/api\/injuries$/, (r) => {
    f.asked++;
    return f.down ? r.fulfill({ status: 502, json: { error: "ESPN did not answer" } }) : r.fulfill({ json: { api: 1, stamp: f.stamp, players: f.players } });
  });
  return { f, teams };
}
const shapes = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "injuries"));
const w = (page: Page) => page.getByTestId("injuries-widget");
const line = (page: Page, name: string) => w(page).getByTestId("injuries-line").filter({ hasText: name });
const names = (page: Page) => w(page).locator(".gin-name").evaluateAll((els) => els.map((e) => e.firstChild!.textContent));

async function add(page: Page) {
  await page.clock.install({ time: NOON });
  await openBoard(page);
  await page.getByTestId("tools.injuries").click();
  await expect(w(page)).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
}
/** Nothing in the widget scrolls, and its box is as tall as its lines. */
async function noScroll(page: Page) {
  const bad = await w(page).evaluate((el) => [el, ...el.querySelectorAll("*")].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) || (e as HTMLElement).scrollHeight > (e as HTMLElement).clientHeight + 1 && getComputedStyle(e).overflowY !== "visible").length);
  expect(bad).toBe(0);
  const a = (await w(page).boundingBox())!;
  const b = (await page.locator('[id="' + (await shapes(page))[0].id + '"]').boundingBox())!;
  expect(Math.abs(a.height - b.height)).toBeLessThan(2);
}

test("the button adds the day's list; a star puts a player on top; Watched only is a handful of lines; a reload keeps both; asked once", async ({ page }) => {
  const { f, teams } = await feed(page);
  await add(page);
  // only the day's teams, by game, a thin line between the games
  await expect(w(page).getByTestId("injuries-line")).toHaveCount(22);
  await expect(line(page, "A. Wiggins")).toHaveCount(0);
  expect((await w(page).locator(".gin-team").allTextContents()).filter((t, i, all) => t !== all[i - 1])).toEqual(teams);
  await expect(w(page).getByTestId("injuries-cut")).toHaveCount(1);
  await expect(line(page, "J. Embiid").locator("span")).toHaveText([teams[1]!, "J. Embiid", "Out", "ankle sprain", "1 day ago", "back ~Dec 29"]);
  await expect(line(page, "D. Melton")).toHaveAttribute("data-status", "questionable");
  await expect(w(page)).toContainText("Injuries from ESPN");
  await noScroll(page);
  const tall = (await w(page).boundingBox())!.height;

  await line(page, "D. Melton").getByTestId("injuries-star").click();
  expect((await names(page))[0]).toBe("D. Melton");
  // a star is only a star: the widget did not move, nor lose its pick
  await page.evaluate((id) => void (window as any).editor.select(id), (await shapes(page))[0].id);
  await page.getByTestId("injuries-watched-only").click();
  await expect(w(page).getByTestId("injuries-line")).toHaveCount(1);
  await noScroll(page);
  expect((await w(page).boundingBox())!.height).toBeLessThan(tall / 3);

  // a second widget asks nothing more
  await page.keyboard.press("Escape");
  await page.getByTestId("tools.injuries").click();
  await expect(w(page)).toHaveCount(2);
  await expect(w(page).nth(1)).toHaveAttribute("data-state", "ready");
  expect(f.asked).toBe(1);
  await page.keyboard.press("Control+z");
  await expect(w(page)).toHaveCount(1);

  await whiteboardSaved(page);
  await page.reload();
  await expect(w(page)).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
  expect(await names(page)).toEqual(["D. Melton"]);
  await expect(line(page, "D. Melton").getByTestId("injuries-star")).toHaveAttribute("aria-pressed", "true");
});

test("New marks a changed status, Back a player off the list; ESPN down keeps the last list and says so", async ({ page }) => {
  const { f } = await feed(page);
  await add(page);
  await expect(w(page).getByTestId("injuries-new")).toHaveCount(0);
  f.stamp = "two";
  f.players = f.players.filter((p) => p.name !== "J. Embiid").map((p) => (p.name === "D. Melton" ? { ...p, status: "out" } : p));
  await page.clock.fastForward(31_000);
  await w(page).getByTestId("injuries-refresh").click();
  await expect(line(page, "D. Melton")).toHaveAttribute("data-status", "out");
  await expect(line(page, "D. Melton").getByTestId("injuries-new")).toHaveText("New");
  await expect(w(page).getByTestId("injuries-new")).toHaveCount(1);
  await expect(line(page, "J. Embiid")).toHaveAttribute("data-status", "back");

  f.down = true;
  await page.clock.fastForward(31_000);
  await w(page).getByTestId("injuries-refresh").click();
  await expect(w(page)).toHaveAttribute("data-state", "old");
  await expect(w(page).getByTestId("injuries-foot")).toHaveText("ESPN did not answer. This is the last list it gave.");
  await expect(w(page).getByTestId("injuries-line")).toHaveCount(22);
});

test("ESPN never answered: plain words and Try again", async ({ page }) => {
  const { f } = await feed(page);
  f.down = true;
  await page.clock.install({ time: NOON });
  await openBoard(page);
  await page.getByTestId("tools.injuries").click();
  await expect(w(page).getByTestId("injuries-message")).toContainText("ESPN did not answer, so there is no list yet.", { timeout: 20_000 });
  f.down = false;
  await page.clock.fastForward(31_000);
  await w(page).getByTestId("injuries-retry").click();
  await expect(w(page)).toHaveAttribute("data-state", "ready");
});

test("a player on no list is watched by name; a day that is over keeps its lines and asks nothing", async ({ page }) => {
  const { f, teams } = await feed(page);
  await page.context().route("https://site.web.api.espn.com/**", (r) => {
    const headers = { "Access-Control-Allow-Origin": "*" };
    if (r.request().url().includes("/search")) return r.fulfill({ headers, json: { items: [{ id: "77", displayName: "Test Player", type: "player", league: "nba" }] } });
    return r.fulfill({ headers, json: { athlete: { team: { abbreviation: teams[0] } } } });
  });
  await add(page);
  const id = (await shapes(page))[0].id as string;
  await page.getByTestId("injuries-watch").click();
  await page.getByTestId("injuries-watch-name").fill("test pl");
  await page.getByTestId("injuries-watch-found").click();
  await expect(page.getByTestId("injuries-watch-note")).toHaveText("Watching Test Player.");
  expect((await names(page))[0]).toBe("T. Player");
  await expect(line(page, "T. Player").locator(".gin-status")).toHaveText("Not on the list");

  // the day before was never seen here: it says so, and does not show today's list as that day's
  await page.getByTestId("slate-prev").click();
  await expect(w(page)).toHaveAttribute("data-state", "over");
  await expect(w(page).getByTestId("injuries-message")).toContainText("This day is over.");
  await page.getByTestId("slate-next").click();
  await expect(w(page)).toHaveAttribute("data-state", "ready");
  await expect.poll(async () => Object.keys((await shapes(page)).find((s: any) => s.id === id).props.kept)).toEqual([DAY]);

  // the next day: the lines stay as they were
  await whiteboardSaved(page);
  const asked = f.asked;
  await page.clock.setSystemTime(new Date("2026-12-23T15:00:00Z"));
  await page.reload();
  await expect(w(page)).toHaveAttribute("data-state", "over", { timeout: 20_000 });
  await expect(line(page, "J. Embiid")).toHaveCount(1);
  await expect(w(page).getByTestId("injuries-foot")).toHaveText("Injuries from ESPN, as they were on this day.");
  expect(f.asked).toBe(asked);
});
