import { readFileSync } from "node:fs";
import path from "node:path";

import { expect, type Page } from "./test";

/**
 * GT-124: Hoop Rotations for the Rotations widget's e2e: a saved copy of its kit (v0.30.1, as the site served it on
 * 2026-12-25) and of the Knicks' last 12 games before that day. No test asks the real site.
 */
const DIR = path.resolve("e2e/fixtures/rotakit");
const js = readFileSync(path.join(DIR, "kit.js.txt"), "utf8");
const css = readFileSync(path.join(DIR, "kit.css"), "utf8");
const saved = JSON.parse(readFileSync(path.join(DIR, "data.json"), "utf8")) as Record<string, any>;

export const BRUNSON = "Jalen Brunson";
/** Knicks @ Cavaliers, 21 Dec 2026: 100-107. */
export const GAME = "0022600411";

export interface Rotations {
  /** Every request to the site, in order (the path). */
  asked: string[];
  /** The site is out of reach. */
  down: boolean;
  /** Its files by path under /data/; a test may change them. */
  data: Record<string, any>;
}

export async function rotations(page: Page): Promise<Rotations> {
  const s: Rotations = { asked: [], down: false, data: structuredClone(saved) };
  const headers = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-cache" };
  await page.context().route("https://rotationkit.vercel.app/**", (r) => {
    const { pathname } = new URL(r.request().url());
    s.asked.push(pathname);
    if (s.down) return r.abort("connectionrefused");
    if (pathname === "/rotakit/manifest.json") return r.fulfill({ headers, json: { api: 1, version: "0.30.1", js: "/rotakit/rotakit-saved.js", css: "/rotakit/rotakit-saved.css" } });
    if (pathname === "/rotakit/rotakit-saved.js") return r.fulfill({ headers, contentType: "text/javascript", body: js });
    if (pathname === "/rotakit/rotakit-saved.css") return r.fulfill({ headers, contentType: "text/css", body: css });
    if (!pathname.startsWith("/data/")) return r.fulfill({ contentType: "text/html", body: "<title>Hoop Rotations</title>" });
    const file = pathname.slice("/data/".length);
    const game = /\/games\/(\d+)\.json$/.exec(file)?.[1];
    const json = game ? s.data["2026-27/teams/NYK.json"].find((g: any) => g.id === game) : (s.data[file] ?? (/\/teams\/[A-Z]{3}\.json$/.test(file) ? [] : undefined));
    return json === undefined ? r.fulfill({ status: 404, headers, body: "" }) : r.fulfill({ headers, json });
  });
  // the players' photos and the teams' logos are the NBA's
  await page.context().route(/^https:\/\/cdn\.nba\.com\/(headshots|logos)\//, (r) => r.fulfill({ headers, contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#468"/></svg>' }));
  return s;
}

export const w = (page: Page) => page.getByTestId("rotations-widget");
export const shapes = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "rotations").map((s: any) => ({ id: s.id, x: s.x, y: s.y, props: s.props }))) as Promise<{ id: string; x: number; y: number; props: Record<string, any> }[]>;

export async function openPicker(page: Page, view: "player" | "game" | "first") {
  await page.getByTestId("tools.rotations").click();
  await page.locator(`[data-testid="rotations-view"][data-key="${view}"]`).click();
  await expect(page.getByTestId("rotations-picker")).toHaveAttribute("data-view", view);
}
export async function addPlayer(page: Page) {
  await openPicker(page, "player");
  await page.keyboard.type("bruns");
  await page.getByTestId("rotations-player").first().click();
  await expect(w(page)).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
}
