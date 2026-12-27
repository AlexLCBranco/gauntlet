import { readFile } from "node:fs/promises";
import path from "node:path";

import { expect, type Page } from "./test";

/**
 * GT-27: a stand-in for bettracker at /bets, for the Bets widget's e2e: its betkit (the manifest, a fixture kit and
 * its stylesheet: e2e/fixtures/betkit/) and its one-day read (/bets/api/cards?date=), answered here. Each test
 * says what bettracker would answer and reads back what was asked.
 */

const FIXTURES = path.resolve("e2e/fixtures/betkit");

export type Card = { key: string; kind: string; title: string; odds: string; stake: string; money: string; pill: { label: string; tone: string }; lines: unknown[] };
export type Answer = { api: number; date: string; unitsView: boolean; money: string; cards: Card[]; labelTones: Record<string, string>; stamp: string };

/** bettracker's answer for a day: `n` cards named `${name} 1..n`. */
export function answer(date: string, n: number, name = "Bet", stamp = `${date}-${name}-${n}`): Answer {
  const cards = Array.from({ length: n }, (_, i): Card => ({ key: `${name}-${i + 1}`, kind: "single", title: `${name} ${i + 1}`, odds: (1.5 + i / 10).toFixed(2), stake: `R$ ${10 * (i + 1)},00`, money: "real", pill: { label: "Open", tone: "open" }, lines: [] }));
  return { api: 1, date, unitsView: false, money: "real", cards, labelTones: {}, stamp };
}

/** A ladder as bettracker answers it (GT-79): `n` rungs named "${title} rung 1..n". */
export function ladder(id: string, title: string, n = 2, stamp = `${id}-${title}-${n}`) {
  const rows = Array.from({ length: n }, (_, i) => ({ kind: "rung", number: String(i + 1), text: `${title} rung ${i + 1}`, odds: "1.90", stake: `R$ ${10 * (i + 1)},00`, note: "", actual: "", pill: { label: "Won", tone: "won" } }));
  return { api: 1, ladder: { id, title, picks: rows.map((r) => r.text).join(" → "), state: "open", pill: { label: "Alive R$ 40,00", tone: "alive" }, money: "real", line: "next: R$ 40,00 @ 1.90", url: `/bets/ladders?sel=rollover%3A${id}`, bars: [], rows }, labelTones: {}, stamp };
}
export type LadderIn = ReturnType<typeof ladder>;

/** GT-123: a ladder that is over, as bettracker answers it from its BT-202 on: in the list it is one of `finished`. */
export function finishedLadder(id: string, title: string, label: "Won" | "Lost" | "Cashed out", day: string): LadderIn {
  const a = ladder(id, title, 2, `${id}-over`);
  const pill = { label, tone: label === "Lost" ? "loss" : "win" };
  return { ...a, ladder: { ...a.ladder, state: label === "Lost" ? "lost" : "won", line: "2 rungs climbed · R$ 10,00 in, R$ 36,10 out", over: true, pill, day } } as LadderIn;
}
const overIn = (l: LadderIn["ladder"]) => ("day" in l ? (l as LadderIn["ladder"] & { day: string }) : null);

/** GT-104: a ladder as bettracker answers it from its BT-170 on: every rung's bet, a leg's game board and what started it have their addresses. */
export function linkedLadder(id: string, title: string): LadderIn {
  const a = ladder(id, title, 2, `${id}-linked`);
  const rung = a.ladder.rows.map((r, i) => ({ ...r, url: `/bets?sel=bet%3A${id}-${i + 1}` }));
  const leg = { ...a.ladder.rows[0]!, kind: "leg", number: "", text: "Celtics ML", stake: "", url: "https://gauntlet-home.vercel.app/?game=0022600001" };
  const from = { name: "AD or Trae dutch", how: "both won", url: "/bets?sel=dutch%3Aad" };
  return { ...a, ladder: { ...a.ladder, url: `/bets?sel=rollover%3A${id}`, from, rows: [rung[0]!, leg, rung[1]!] } } as LadderIn;
}

/** GT-137: a ladder as bettracker answers it from its BT-245 on, with what its board shows. `rungs`: how each came out, "2 bets" for a dutch. */
export function boardLadder(id: string, title: string, results: readonly ("won" | "lost" | "pending")[], more: Record<string, unknown> = {}): LadderIn {
  const n = results.length;
  const a = ladder(id, title, n, `${id}-${title}-${results.join()}-${JSON.stringify(more)}`);
  const dead = results.at(-1) === "lost";
  const notes = (kind: string, of: string, pre = "") => ({ of: { kind, id: of }, pre: { text: pre, stamp: `s-${pre}` }, post: { text: "", stamp: "s-" } });
  const day = (i: number) => `2026-12-${String(20 + i).padStart(2, "0")}`;
  const pill = (r: string) => ({ label: r === "won" ? "Lives" : r === "lost" ? "Lost" : "Pending", tone: r === "won" ? "win" : r === "lost" ? "loss" : "pending" });
  const rungs = results.map((r, i) => {
    const text = `${title} rung ${i + 1}`;
    return { number: i + 1, text, result: r, pill: pill(r), day: day(i), odds: "1.90", stake: `R$ ${10 * (i + 1)},00`, money: "real", bets: [{ id: `${id}-b${i + 1}`, text, day: day(i), odds: "1.90", stake: `R$ ${10 * (i + 1)},00`, result: r, pill: pill(r), notes: notes("bet", `${id}-b${i + 1}`) }], legs: [{ bet: `${id}-b${i + 1}`, text, game: "Knicks @ Cavaliers", gameIds: ["0022600430"], day: day(i), result: r, odds: "1.90" }] };
  });
  return {
    ...a,
    ladder: {
      ...a.ladder,
      pill: dead ? { label: "Dead", tone: "loss" } : { label: "Alive R$ 40,00", tone: "alive" },
      status: { state: dead ? "dead" : "alive", label: dead ? "Dead" : "Alive R$ 40,00", games: [] },
      bars: [{ bar: { kind: "money" }, text: "R$ 40,00 of R$ 200,00 · 20%" }],
      from: { name: "AD or Trae dutch", how: "both won", url: "/bets?sel=dutch%3Aad" },
      rungs,
      planned: [],
      skipped: [],
      ...(dead ? { over: true, day: day(n - 1) } : {}),
      ...more,
    },
  } as unknown as LadderIn;
}

/** GT-105: a day's planned picks as bettracker answers them: "Pick 1..n", one per state. */
export function planned(date: string, states: ("waiting" | "placed" | "skipped" | "not-placed")[]) {
  const label = { waiting: "Planned", placed: "Placed", skipped: "Skipped", "not-placed": "Not placed" };
  const picks = states.map((state, i) => {
    const id = `${date}-${i + 1}`;
    return { id, text: `Pick ${i + 1}`, state, pill: { label: label[state], tone: state === "waiting" ? "pending" : "neutral" }, odds: "1.80", why: "", ...(state === "waiting" ? { place: `/bets?place=${id}` } : state === "placed" ? { url: `/bets?sel=bet%3A${id}` } : {}) };
  });
  return { api: 1, date, picks, stamp: `${date}-${states.join()}` };
}
export type PlannedIn = ReturnType<typeof planned>;

export interface StandIn {
  /** GT-105: a day's planned picks, or a status (401: not logged in); unset: none. */
  planned: Record<string, PlannedIn | number>;
  /** Every day asked for its planned picks, in order. */
  askedPlanned: string[];
  /** GT-79: the ladders by id: the answer, or a status (404: deleted). Every one but a status is in the list: open, or finished (finishedLadder). */
  ladders: Record<string, LadderIn | number>;
  /** What the list answers instead (401, 500); 0: the list. */
  ladderList: number;
  /** GT-123: how many finished ladders the list gives at most (bettracker: 50). */
  finishedListed: number;
  /** GT-123: every search asked, in order. */
  searches: string[];
  /** Every ladder asked, in order. */
  askedLadders: string[];
  /** What bettracker answers for a day: its cards, or a status (401: not logged in; 500: broken); unset: no bets. */
  days: Record<string, Answer | number>;
  /** Every day asked, in order. */
  asked: string[];
  /** Every request to /bets/, in order (the path and query). */
  requests: string[];
  /** bettracker is down: every request to it fails. */
  down: boolean;
  /** While set, the manifest and the days wait for it before answering. */
  hold: Promise<void> | null;
  /** The kit's files: a new name is a new kit (its cards carry `mark`). */
  kit: { version: string; file: string; mark: string };
}

export async function standIn(page: Page, days: Record<string, Answer | number> = {}): Promise<StandIn> {
  const s: StandIn = { planned: {}, askedPlanned: [], ladders: {}, ladderList: 0, finishedListed: 50, searches: [], askedLadders: [], days, asked: [], requests: [], down: false, hold: null, kit: { version: "9.9.9", file: "fixture-kit-A", mark: "A" } };
  const [js, css] = await Promise.all([readFile(path.join(FIXTURES, "kit.js"), "utf8"), readFile(path.join(FIXTURES, "kit.css"), "utf8")]);
  await page.context().route(/\/bets(\/|$|\?)/, async (route) => {
    const url = new URL(route.request().url());
    s.requests.push(url.pathname + url.search);
    if (s.down) return route.abort("connectionrefused");
    if (url.pathname === "/bets/betkit/manifest.json") {
      await s.hold;
      return route.fulfill({ json: { api: 1, version: s.kit.version, js: `/bets/betkit/${s.kit.file}.js`, css: `/bets/betkit/${s.kit.file}.css` }, headers: { "Cache-Control": "no-cache" } });
    }
    if (/^\/bets\/betkit\/[\w-]+\.js$/.test(url.pathname)) return route.fulfill({ contentType: "text/javascript", body: js.replace("__MARK__", s.kit.mark) });
    if (/^\/bets\/betkit\/[\w-]+\.css$/.test(url.pathname)) return route.fulfill({ contentType: "text/css", body: css });
    if (url.pathname === "/bets/api/cards") {
      const date = url.searchParams.get("date") ?? "";
      s.asked.push(date);
      await s.hold;
      const a = s.days[date] ?? answer(date, 0);
      if (typeof a === "number") return route.fulfill({ status: a, json: { error: a === 401 ? "Not logged in" : "Broken" } });
      return route.fulfill({ json: a, headers: { ETag: `"${a.stamp}"`, "Cache-Control": "private, no-cache" } });
    }
    if (url.pathname === "/bets/api/planned") {
      const date = url.searchParams.get("date") ?? "";
      s.askedPlanned.push(date);
      const a = s.planned[date] ?? planned(date, []);
      if (typeof a === "number") return route.fulfill({ status: a, json: { error: "No" } });
      return route.fulfill({ json: a });
    }
    if (url.pathname === "/bets/api/ladders") {
      const id = url.searchParams.get("id");
      if (id === null) {
        const q = url.searchParams.get("q") ?? "";
        if (q) s.searches.push(q);
        if (s.ladderList) return route.fulfill({ status: s.ladderList, json: { error: "No" } });
        const words = q.toLowerCase().split(/\s+/).filter(Boolean);
        const all = Object.values(s.ladders).flatMap((l) => (typeof l === "number" ? [] : [l.ladder])).filter((l) => words.every((w) => `${l.title} ${l.picks}`.toLowerCase().includes(w)));
        const over = all.flatMap((l) => overIn(l) ?? []).sort((a, b) => b.day.localeCompare(a.day));
        const finished = over.slice(0, s.finishedListed);
        return route.fulfill({ json: { api: 1, ladders: all.filter((l) => !overIn(l)), finished, finishedMore: over.length - finished.length, stamp: "list" } });
      }
      s.askedLadders.push(id);
      const l = s.ladders[id] ?? 404;
      if (typeof l === "number") return route.fulfill({ status: l, json: { error: "This ladder is not in bettracker any more" } });
      return route.fulfill({ json: l });
    }
    // bettracker's own pages (the title's and the login link's new tabs)
    return route.fulfill({ contentType: "text/html", body: `<html><body><h1>bettracker stand-in</h1><p>${url.pathname}</p></body></html>` });
  });
  return s;
}

export async function openBoard(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

export const widget = (page: Page, id = "shape:bets") => page.locator(`[id="${id}"] [data-testid="bets-widget"]`);
/** One per bet, whichever way they show (GT-77): its row (a dutch's or a rollover's pieces have rows of their own: not these) or its card. */
export const BET = '[data-testid="bet-row"]:not([data-kind="piece"]), [data-testid="bet-card"]';
export const cardsOf = (page: Page, id = "shape:bets") => widget(page, id).locator(BET);
export const titles = (page: Page, id = "shape:bets") => cardsOf(page, id).locator("b").allTextContents();

/** A Bets widget for `date` on the page, drawn (anything but "Getting the bets…"). */
export async function place(page: Page, date: string, id = "shape:bets", at = { x: 200, y: 150 }) {
  await page.evaluate(({ id, date, at }) => void (window as any).editor.createShape({ id, type: "bets-day", ...at, props: { date } }), { id, date, at });
  await expect(widget(page, id)).not.toHaveAttribute("data-state", "loading", { timeout: 20_000 });
  await expect(widget(page, id)).toBeVisible();
}

export const shapeOf = (page: Page, id = "shape:bets") =>
  page.evaluate((id) => (window as any).editor.getShape(id), id) as Promise<{ id: string; type: string; x: number; y: number; props: { date: string; w: number; h: number; scale: number }; meta: Record<string, any> } | undefined>;
export const betsShapes = (page: Page) =>
  page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).filter((s) => s.type === "bets-day").map((s) => ({ id: s.id as string, props: s.props as { date: string; w: number; h: number; scale: number }, meta: s.meta as Record<string, any> })));
