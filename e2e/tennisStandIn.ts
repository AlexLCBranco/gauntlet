import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "./test";

/**
 * GT-156: TennisKit for the Tennis Slate's e2e: a saved copy of its kit (v0.20.1) and of two days, made from its data on
 * 2026-12-29. No test asks the real one: it holds the owner's own notes.
 * The copy is not in git: this repo is public, tenniskit is private. `node scripts/save-tennis.mjs` makes it.
 */
const DIR = path.resolve("e2e/fixtures/tenniskit");
const here = existsSync(path.join(DIR, "kit.js.txt"));
const text = (f: string) => (here ? readFileSync(path.join(DIR, f), "utf8") : "");
const [js, css, span] = [text("kit.js.txt"), text("kit.css"), text("days.json")];

/** 117 matches: the Australian Open (82), Adelaide (16), Hobart (10), Auckland (9). */
export const BIG_DAY = "2025-01-07";
/** No match. */
export const EMPTY_DAY = "2025-12-24";
const saved: Record<string, string> = { [BIG_DAY]: text(`${BIG_DAY}.json`), [EMPTY_DAY]: text(`${EMPTY_DAY}.json`) };
export const AO = "154-2025";

interface Saving {
  table: string;
  key: string;
  record: { at: string; text?: string } | null;
}
export interface Tennis {
  /** Every request to TennisKit, in order (the path). */
  asked: string[];
  /** TennisKit is not running. */
  down: boolean;
  /** A request waits for ever, as while Chrome asks the owner. */
  stuck: boolean;
  /** What was saved in the notebook. */
  saves: Saving[];
}

export async function tennis(page: Page): Promise<Tennis> {
  test.skip(!here, "no saved copy of TennisKit here: node scripts/save-tennis.mjs makes it");
  const s: Tennis = { asked: [], down: false, stuck: false, saves: [] };
  const book: Record<string, Record<string, unknown>> = { notes: {}, careers: {}, stats: {}, times: {}, whatIfs: {} };
  const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Cache-Control": "no-cache" };
  await page.context().route("http://localhost:4270/**", (r) => {
    const q = r.request();
    const { pathname } = new URL(q.url());
    s.asked.push(pathname);
    if (s.down) return r.abort("connectionrefused");
    if (s.stuck) return;
    if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers });
    if (pathname === "/slatekit/manifest.json") return r.fulfill({ headers, json: { api: 1, version: "0.20.1", js: "/slatekit/slatekit-saved.js", css: "/slatekit/slatekit-saved.css" } });
    if (pathname === "/slatekit/slatekit-saved.js") return r.fulfill({ headers, contentType: "text/javascript", body: js });
    if (pathname === "/slatekit/slatekit-saved.css") return r.fulfill({ headers, contentType: "text/css", body: css });
    if (pathname === "/kit/days.json") return r.fulfill({ headers, contentType: "application/json", body: span });
    if (pathname === "/notebook.json") return r.fulfill({ headers, json: { app: "tenniskit", kind: "notebook", ...book } });
    if (pathname === "/notebook/save") {
      const saving = q.postDataJSON() as Saving;
      s.saves.push(saving);
      if (saving.record) book[saving.table]![saving.key] = saving.record;
      else delete book[saving.table]![saving.key];
      return r.fulfill({ headers, json: { saved: true } });
    }
    const day = /^\/kit\/slate\/([\d-]+)\.json$/.exec(pathname)?.[1];
    if (day) return r.fulfill({ headers, contentType: "application/json", body: saved[day] ?? saved[EMPTY_DAY]!.replace(EMPTY_DAY, day) });
    if (pathname === "/") return r.fulfill({ contentType: "text/html", body: "<title>TennisKit</title>" });
    return r.fulfill({ status: 404, headers, body: "" });
  });
  return s;
}

export const w = (page: Page) => page.getByTestId("tennis-slate-widget");
export const lines = (page: Page) => w(page).getByTestId("slate-match");
export const shape = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().find((s: any) => s.type === "tennis-slate")) as Promise<{ id: string; x: number; y: number; props: Record<string, any>; meta: Record<string, any> }>;

/** The whiteboard on `day`, at noon. */
export async function openOn(page: Page, day = BIG_DAY) {
  await page.clock.install({ time: new Date(`${day}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}
/** A Tennis Slate for today, by its number in the Slate button's list. */
export async function addTennis(page: Page) {
  await page.getByTestId("tools.slate").click();
  await page.keyboard.press("6");
  await expect(w(page)).toBeAttached({ timeout: 20_000 });
}
export async function addDrawn(page: Page) {
  await addTennis(page);
  await expect(w(page)).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
  await expect.poll(async () => (await shape(page)).meta.wide).toBe(false);
}
