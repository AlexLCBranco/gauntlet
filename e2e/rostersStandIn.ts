import { readFileSync } from "node:fs";

import { shorten } from "../api/_lib/injuries.js";
import { rosterAnswer } from "../api/_lib/roster.js";
import { expect, type Page } from "./test";

/**
 * GT-81: a stand-in for this site's /api/roster and /api/injuries, from saved copies (the Knicks' and Cavaliers' files of
 * Hoop Rotations and ESPN's list, both of 2026-12-22): no test asks the real sites. The game is the real Knicks @
 * Cavaliers of 21 Dec 2026, in the local calendarkit's own schedule.
 */
export const GAME = "0022600411";
export const DAY = "2026-12-21";
/** That afternoon, hours before the start. */
export const BEFORE = new Date(`${DAY}T18:00:00Z`);

const saved = JSON.parse(readFileSync("src/rosters/fixtures/rotations.json", "utf8"));
type Hurt = { id: string; team: string; name: string; full: string; status: string; why: string; at: string; back: string };
export interface Feed {
  /** The teams asked for, in order. */
  asked: string[];
  injuriesAsked: number;
  down: boolean;
  espnDown: boolean;
  stamp: string;
  hurt: Hurt[];
}
export async function feed(page: Page): Promise<Feed> {
  const list = shorten(JSON.parse(readFileSync("src/injuries/fixtures/espn-injuries.json", "utf8")))!.players as Hurt[];
  const f: Feed = { asked: [], injuriesAsked: 0, down: false, espnDown: false, stamp: "one", hurt: list.filter((p) => p.full === "Jalen Brunson") };
  f.hurt.push({ ...f.hurt[0]!, id: "2", team: "CLE", name: "E. Mobley", full: "Evan Mobley", status: "questionable", why: "ankle" });
  await page.context().route(/\/api\/roster\?/, (r) => {
    const q = new URL(r.request().url()).searchParams;
    const team = q.get("team")!;
    f.asked.push(team);
    if (f.down || !saved.teams[team]) return r.fulfill({ status: 502, json: { error: "Hoop Rotations did not answer" } });
    return r.fulfill({ json: rosterAnswer(saved.teams[team], saved.players, q.get("season")!, team) });
  });
  await page.context().route(/\/api\/injuries$/, (r) => {
    f.injuriesAsked++;
    return f.espnDown ? r.fulfill({ status: 502, json: { error: "ESPN did not answer" } }) : r.fulfill({ json: { api: 1, stamp: f.stamp, players: f.hurt } });
  });
  return f;
}

/** The board as it is once it had its first rosters and they were deleted (GT-132): an empty page. */
export async function openGameBoard(page: Page, at = BEFORE) {
  await page.clock.install({ time: at });
  await page.goto("/library/");
  await page.evaluate(([id, day]) => localStorage.setItem("gauntlet:game-boards", JSON.stringify({ [id!]: { away: "Knicks", home: "Cavaliers", day, made: 1, rosters: "put" } })), [GAME, DAY]);
  await page.goto(`/?game=${GAME}`);
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}
export const w = (page: Page) => page.getByTestId("rosters-widget");
/** The game's board with its Rosters widget, put there by one click on the button. */
export async function addOnGameBoard(page: Page, at = BEFORE) {
  await openGameBoard(page, at);
  await page.getByTestId("tools.rosters").click();
  await expect(w(page).getByTestId("rosters-line").first()).toBeVisible({ timeout: 20_000 });
}
export const shapes = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "rosters"));
export const line = (page: Page, name: string) => w(page).getByTestId("rosters-line").filter({ has: page.locator(".gro-name", { hasText: name }) });
export const names = (page: Page, side: "away" | "home") => w(page).getByTestId(`rosters-${side}`).locator(".gro-name").allTextContents();
export const GAME_DB = `TLDRAW_DOCUMENT_v2gauntlet-game-${GAME}`;
