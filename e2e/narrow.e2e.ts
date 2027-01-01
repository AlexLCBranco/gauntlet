import { appendFileSync } from "node:fs";

import { answer, boardLadder, standIn } from "./betsStandIn";
import { misfits } from "./fit";
import { openBoardList, openFilesMenu, openMapList, whiteboardSaved } from "./helpers";
import { openNewest, savedDays } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * GT-166: every page of the gauntlet at the windows the owner uses (calendarkit's docs/NARROW.md): his 1280 x 1024 monitor,
 * half of it, half of the big screen, two between, and the big window. Nothing sideways, nothing over anything, every
 * control in reach (e2e/fit.ts). One page is opened once and the window made smaller and bigger under it, as the owner does.
 */
test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1900, height: 870 } });

const SIZES: [number, number][] = [[1900, 870], [1536, 890], [1366, 890], [1280, 890], [1280, 650], [960, 870], [960, 650], [640, 870], [640, 650]];
const DAY = "2026-12-15";
const LOOK = process.env.NARROW_LOOK; // a folder: every scene's picture goes there

/** One scene at every size: `open` shows it, `close` takes it away (Escape when not given). */
async function everySize(page: Page, name: string, open?: () => Promise<unknown>, close: () => Promise<unknown> = () => page.keyboard.press("Escape")) {
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    // off every card, so no pop-up of a Slate lies over what is pressed next
    await page.mouse.move(width / 2, 420);
    await page.waitForTimeout(150);
    try {
      await open?.();
    } catch (e) {
      expect.soft(String(e).slice(0, 300), `${name} at ${width} x ${height} opens`).toBe("");
      await page.screenshot({ path: `${LOOK ?? test.info().outputDir}/FAIL ${name} ${width}x${height}.png` });
    }
    await expect.configure({ soft: true }).poll(() => misfits(page), { message: `${name} at ${width} x ${height}`, timeout: LOOK ? 1_000 : 4_000 }).toEqual([]);
    if (LOOK) appendFileSync(`${LOOK}/troubles.txt`, (await misfits(page)).map((t) => `${name} | ${width}x${height} | ${t}\n`).join(""));
    if (LOOK) await page.screenshot({ path: `${LOOK}/${name} ${width}x${height}.png` });
    if (open) await close();
  }
}
const ed = (page: Page, f: (e: any) => void) => page.evaluate(`void (${f.toString()})(window.editor)`);
/** A tool's button, on the bar or (no room for it there) in the "More tools" menu. */
async function tool(page: Page, id: string) {
  const on = page.getByTestId(`tools.${id}`);
  if (!(await on.isVisible())) await page.getByTestId("tools.more-button").click();
  await on.or(page.getByTestId(`tools.more.${id}`)).click();
}

const GAMES = {
  "0022600381": { away: "Spurs", home: "Cavaliers", day: DAY, made: 1 },
  "0022600382": { away: "Trail Blazers", home: "Timberwolves", day: DAY, made: 2 },
};
async function start(page: Page, days: Parameters<typeof standIn>[1] = {}) {
  await page.context().route(LOOK ? /^https:\/\/(?!localhost|cdn\.tldraw)/ : /^https:\/\/(?!localhost)/, (r) => r.fulfill({ status: 404, body: "" }));
  const s = await standIn(page, days);
  s.ladders = { l1: boardLadder("l1", "To 20k", ["won", "pending"]), l2: boardLadder("l2", "To 20k from the Christmas football and the NBA", ["won", "won", "lost"]) };
}

test("GT-166: the whiteboard, its bars, panels, menus and pop-ups fit every window", async ({ page }) => {
  test.setTimeout(290_000);
  await start(page);
  await page.goto("/library/");
  await page.evaluate((g) => localStorage.setItem("gauntlet:game-boards", JSON.stringify(g)), GAMES);
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate((day) => {
    const e = (window as any).editor;
    e.updatePage({ id: e.getCurrentPageId(), name: "Before", meta: { ...e.getCurrentPage().meta, made: "2026-12-01" } });
    for (let i = 0; i < 12; i++) e.createPage({ id: `page:day-${i}`, name: `Board ${i + 1}`, meta: { day: i < 3 ? day : `2026-12-${16 + i}` } });
    e.setCurrentPage("page:day-0");
  }, DAY);
  await expect(page.getByTestId("day-sport-nba")).toBeVisible({ timeout: 20_000 });
  await everySize(page, "a day");
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.getByTestId("day-sport-nba").click();
  await expect(page.locator(".ck-slate-card").first()).toBeVisible({ timeout: 20_000 });
  await everySize(page, "the day's NBA board");

  const pick = (id: string) => page.evaluate((id) => void (window as any).editor.select(id), id);
  await everySize(page, "a Slate picked", () => ed(page, (e) => void e.select(e.getCurrentPageShapes().find((s: any) => s.type.includes("slate")).id)), () => ed(page, (e) => void e.selectNone()));
  await ed(page, (e) => {
    e.createShape({ id: "shape:box", type: "geo", x: 500, y: 600, props: { w: 200, h: 100 } });
    e.createShape({ id: "shape:arrow", type: "arrow", x: 500, y: 760, props: { start: { x: 0, y: 0 }, end: { x: 200, y: 40 } } });
    e.createShape({ id: "shape:words", type: "text", x: 400, y: 500, props: { richText: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Some words" }] }] } } });
    e.selectNone();
  });
  const none = () => ed(page, (e) => void e.selectNone());
  await everySize(page, "a box picked", () => pick("shape:box"), none);
  await everySize(page, "an arrow picked", () => pick("shape:arrow"), none);
  await everySize(page, "words being typed", async () => {
    await expect(async () => {
      await none();
      await ed(page, (e) => void e.focus().select("shape:words").setEditingShape("shape:words").setCurrentTool("select.editing_shape"));
      await page.keyboard.press("Control+a");
      await expect(page.getByTestId("contextual-toolbar")).toBeVisible({ timeout: 1_500 });
    }).toPass({ timeout: 10_000 });
  }, async () => {
    await page.keyboard.press("Escape");
    await none();
  });
  await everySize(page, "More tools", () => page.getByTestId("tools.more-button").click());
  await everySize(page, "the main menu", () => page.getByTestId("main-menu.button").click());
  await everySize(page, "the main menu, Files", () => openFilesMenu(page), async () => {
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
  });
  await everySize(page, "the page list", () => page.getByTestId("page-position").click().then(() => expect(page.locator(".tlui-page-menu__wrapper")).toBeVisible()));
  await everySize(page, "a page's day", () => page.getByTestId("page-day").click());
  await everySize(page, "the day's game boards", async () => {
    const all = page.getByTestId("day-line-open");
    await ((await all.isVisible()) ? all : page.getByTestId("day-line-games")).click();
    await expect(page.getByTestId("day-line-game")).toHaveCount(2);
  });
  await everySize(page, "Game and ladder boards", async () => {
    await page.getByTestId("main-menu.button").click();
    await page.getByTestId("main-menu.game-boards").click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });
  await everySize(page, "the right-click menu", async () => {
    const { width, height } = page.viewportSize()!;
    await page.mouse.click(width - 30, height / 2 + 100, { button: "right" });
    await expect(page.getByTestId("context-menu")).toBeVisible();
  });
  await everySize(page, "Add widget", () => tool(page, "widgets"));
  await everySize(page, "Slate kinds", () => tool(page, "slate"));
  await everySize(page, "Ladder", () => tool(page, "ladder"));
  await everySize(page, "Rotations", () => tool(page, "rotations"));
  await everySize(page, "Stats", () => tool(page, "stats"));
  await everySize(page, "Rosters", () => tool(page, "rosters"));
  await everySize(page, "Stamps", () => tool(page, "stamps"));
  await everySize(page, "Web embed", () => tool(page, "embed"));
  await everySize(page, "the list of boards", () => openBoardList(page));
  await everySize(page, "the list of maps", () => openMapList(page));
  await everySize(page, "Markup", () => tool(page, "markup"));
});

test("GT-166: a game's board and a ladder's board fit every window", async ({ page }) => {
  test.setTimeout(290_000);
  const days: Parameters<typeof standIn>[1] = {};
  await start(page, days);
  await page.goto("/library/");
  const raw = await (await page.request.get("/calendar/data/schedule.json")).json();
  const games = raw.leagueSchedule.gameDates.flatMap((d: any) => d.games).filter((g: any) => g.gameId.startsWith("002") && g.gameStatus === 3);
  const snap = await (await page.request.get("/football/data/snapshot.json")).json();
  const match = snap.matches.find((m: any) => m.t.startsWith("2026-11-07"));
  // two bets on the match: "Your bets" is in its bar
  const [home, away] = [snap.teams[match.h], snap.teams[match.a]].map((t: any) => t.short || t.name);
  const bets = answer("2026-11-07", 2);
  days["2026-11-07"] = { ...bets, cards: bets.cards.map((c) => ({ ...c, game: `${home} x ${away}` })) };
  const [g, g2] = [games.at(-5), games.at(-6)];
  const line = (x: any, made: number) => ({ away: "Trail Blazers", home: "Timberwolves", day: g.gameDateEst.slice(0, 10), made });
  await page.evaluate((all) => localStorage.setItem("gauntlet:game-boards", JSON.stringify(all)), { [g.gameId]: line(g, 1), [g2.gameId]: line(g2, 2) });
  await page.goto(`/?game=${g.gameId}`);
  await expect(page.getByTestId("game-bar-card").locator(".ck-slate-card[data-game-id]")).toBeVisible({ timeout: 30_000 });
  await everySize(page, "an NBA game's board");
  await everySize(page, "the night's list", () => page.getByTestId("game-slate").click());
  await everySize(page, "the night's game boards", () => page.getByTestId("game-strip-title").click());
  await everySize(page, "Past boards", () => page.getByTestId("past-boards").click());
  await everySize(page, "a game's Stats", () => tool(page, "stats"));
  await everySize(page, "a game's Angle", () => tool(page, "angle"), async () => {
    await page.keyboard.press("Escape");
    await ed(page, (e) => void e.deleteShapes([...e.getCurrentPageShapeIds()]));
  });

  await page.goto(`/?match=${match.id}`);
  const make = page.getByTestId("new-game-board-make");
  await expect(make).toBeVisible();
  await everySize(page, "a game with no board yet");
  await make.click();
  await expect(page.getByTestId("game-bar-card")).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await expect(page.getByTestId("game-bar-bets")).toBeVisible();
  await everySize(page, "a football match's board");

  await page.goto("/?ladder=l1");
  await page.getByTestId("new-ladder-board-make").click();
  await expect(page.getByTestId("ladder-bar-pill")).toBeVisible({ timeout: 20_000 });
  await everySize(page, "a ladder's board");
  // over, with a long name: the bar says so, and offers to write on it
  await page.goto("/?ladder=l2");
  await page.getByTestId("new-ladder-board-make").click();
  await expect(page.getByTestId("ladder-bar-looking")).toBeVisible({ timeout: 20_000 });
  await everySize(page, "a finished ladder's board");
});

test("GT-166: the Library and the Backups page fit every window", async ({ page }) => {
  test.setTimeout(290_000);
  await start(page);
  await savedDays(page, [
    { name: "Board 1", day: "2026-12-14", text: "a longer line of words about the night's games" },
    { name: "Board 2", day: "2026-12-15" },
    { name: "Board 3", day: "2026-12-16" },
  ]);
  // the newest left the whiteboard (it can be sent back), and its day has game boards: the fullest line on top
  await page.evaluate((games) => {
    localStorage.setItem("gauntlet:game-boards", JSON.stringify(games));
    const e = (window as any).editor;
    e.deletePage(e.getPages().find((p: any) => p.name === "Board 3").id);
  }, Object.fromEntries(Object.entries(GAMES).map(([id, g]) => [id, { ...g, day: "2026-12-16" }])));
  await whiteboardSaved(page);
  await page.goto("/library/");
  await expect(page.getByTestId("pick-tile").first()).toBeVisible({ timeout: 20_000 });
  await everySize(page, "the Library");
  await openNewest(page);
  await expect(page.getByTestId("saved-board-send")).toBeVisible();
  await everySize(page, "a board in the Library");
  const adding = page.getByTestId("saved-board-add-changes");
  await everySize(page, "marks on a board in the Library", () => adding.click(), () => adding.click());
  await everySize(page, "the Library's days", () => page.getByTestId("day-picker-toggle").click(), () => page.getByTestId("day-picker-close").click());
  await everySize(page, "the Library's settings", () => page.getByTestId("saved-boards-settings").click(), () => page.getByTestId("saved-boards-settings-close").click());
  await page.goto("/backup/");
  await expect(page.getByRole("heading").first()).toBeVisible();
  await everySize(page, "Backups");
});

test("GT-166: with no room beside the toolbar the day's line is a button: it lists the day's boards, goes to one, and closes", async ({ page }) => {
  await start(page);
  await page.goto("/library/");
  await page.evaluate((g) => localStorage.setItem("gauntlet:game-boards", JSON.stringify(g)), GAMES);
  await page.setViewportSize({ width: 640, height: 870 });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await page.evaluate((day) => {
    const e = (window as any).editor;
    e.createPage({ id: "page:day", name: "Board 1", meta: { day } });
    e.createPage({ id: "page:nba", name: "Tue 15 Dec · NBA", meta: { day, sport: "nba", sportOf: "page:day" } });
    e.setCurrentPage("page:nba");
  }, DAY);
  const [line, open] = [page.getByTestId("day-line"), page.getByTestId("day-line-open")];
  await expect(line).toHaveText("Day ▾");
  // level with the toolbar: it lies over nothing of the page
  const [l, bar] = [(await line.boundingBox())!, (await page.locator(".gk-toolbar").boundingBox())!];
  expect(l.x).toBeGreaterThanOrEqual(bar.x + bar.width);
  expect(l.y + l.height).toBeLessThanOrEqual(bar.y + bar.height + 1);
  await open.click();
  await expect(page.getByTestId("day-line-game")).toHaveText(["Trail Blazers @ Timberwolves", "Spurs @ Cavaliers"]);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("day-line-game")).toHaveCount(0);
  await open.click();
  await line.getByRole("button", { name: "Tue 15 Dec", exact: true }).click();
  expect(await page.evaluate(() => (window as any).editor.getCurrentPageId())).toBe("page:day");
  await expect(line).toHaveText("Day ▾");
});
