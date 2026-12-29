import { whiteboardSaved } from "./helpers";
import { openNewest, useTestFolder } from "./savedDays";
import { addDrawn, addTennis, AO, BIG_DAY, EMPTY_DAY, lines, openOn, shape, tennis, w } from "./tennisStandIn";
import { expect, test, type Page } from "./test";

/**
 * GT-156: the Tennis Slate (src/slate/tennis/), drawn by TennisKit's own kit from a saved copy of it and of two days
 * (tennisStandIn.ts). Fresh browser profile.
 */
test.use({ timezoneId: "America/Sao_Paulo", viewport: { width: 1600, height: 1000 } });

const deselect = (page: Page) => page.evaluate(() => void (window as any).editor.selectNone());
const camera = (page: Page) => page.evaluate(() => JSON.stringify((window as any).editor.getCamera()));
const message = (page: Page) => page.getByTestId("tennis-slate-message");
const sinner = (page: Page) => lines(page).first();

test("6 places it: as wide as the page, under the bar, every match of the day; a page without one asks TennisKit nothing", async ({ page }) => {
  const s = await tennis(page);
  await openOn(page);
  await page.waitForTimeout(500);
  expect(s.asked).toEqual([]);
  await addDrawn(page);
  await expect(lines(page)).toHaveCount(117);
  await expect(w(page).getByTestId("slate-group")).toHaveCount(4);
  const at = await shape(page);
  expect(at.props).toMatchObject({ date: BIG_DAY, tournaments: [] });
  const b = (await w(page).boundingBox())!;
  const bar = (await page.locator(".gk-toolbar").boundingBox())!;
  expect(Math.abs(b.x)).toBeLessThan(1);
  expect(Math.abs(b.width - 1600)).toBeLessThan(2);
  expect(b.y).toBeGreaterThanOrEqual(bar.y + bar.height);
  expect(b.y).toBeLessThan(bar.y + bar.height + 20);
  // the box is as long as the lines, also below the window
  expect(Math.abs(at.props.h - b.height)).toBeLessThan(2);
  expect(b.height).toBeGreaterThan(3000);
  await page.screenshot({ path: "test-results/tennis-slate.png" });
  // the matches are not in what the board keeps
  expect(JSON.stringify(at)).not.toContain("Open");
});

test("the day: ‹ ›, the arrow keys, the date box and Today; a day with no match; its width stays", async ({ page }) => {
  await tennis(page);
  await openOn(page);
  await addDrawn(page);
  await expect(page.getByTestId("tennis-today")).toBeDisabled();
  await page.getByTestId("slate-next").click();
  await expect(w(page)).toHaveAttribute("data-date", "2025-01-08");
  await expect(w(page).getByTestId("slate-empty")).toContainText("No matches on this day in our list.");
  await expect.poll(async () => (await w(page).boundingBox())!.height).toBeLessThan(300);
  await page.keyboard.press("ArrowLeft");
  await expect(lines(page)).toHaveCount(117);
  expect(Math.abs((await shape(page)).props.w - 1600)).toBeLessThan(2);
  await page.getByTestId("tennis-day").fill(EMPTY_DAY);
  await expect(w(page)).toHaveAttribute("data-date", EMPTY_DAY);
  await page.getByTestId("tennis-today").click();
  await expect(w(page)).toHaveAttribute("data-date", BIG_DAY);
  await expect(page.getByTestId("tennis-day")).toHaveValue(BIG_DAY);
  await expect.poll(async () => (await w(page).boundingBox())!.height).toBeGreaterThan(3000);
});

test("Tournaments: untick one, tick it again; the last one stays; the choice is there after a reload", async ({ page }) => {
  await tennis(page);
  await openOn(page);
  await addDrawn(page);
  await page.getByTestId("tennis-tournaments").click();
  const list = page.getByTestId("tennis-tournament-list");
  const ticks = list.getByTestId("tennis-tournament");
  await expect(ticks).toHaveCount(4);
  await expect(list).toContainText("Australian Open82 matches");
  for (const t of await ticks.all()) await expect(t).toBeChecked();
  await list.locator(`[data-id="${AO}"]`).uncheck();
  await expect(lines(page)).toHaveCount(35);
  await list.locator(`[data-id="${AO}"]`).check();
  await expect(lines(page)).toHaveCount(117);
  expect((await shape(page)).props.tournaments).toEqual([]);
  for (const t of (await ticks.all()).slice(1)) await t.uncheck();
  await expect(lines(page)).toHaveCount(82);
  await expect(ticks.first()).toBeChecked();
  await expect(ticks.first()).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  await whiteboardSaved(page);
  await page.reload();
  await expect(lines(page)).toHaveCount(82, { timeout: 20_000 });
  expect((await shape(page)).props.tournaments).toEqual([AO]);
});

test("a corner makes it smaller, and its hover box with it; a drag from a player's name moves it, a click opens TennisKit", async ({ page, context }) => {
  await tennis(page);
  await openOn(page);
  await addDrawn(page);
  await page.getByTestId("tennis-tournaments").click();
  await expect(page.getByTestId("tennis-tournament")).toHaveCount(4);
  for (let i = 0; i < 3; i++) await page.getByTestId("tennis-tournament").nth(i).uncheck();
  await expect(lines(page)).toHaveCount(9);
  await page.keyboard.press("Escape");
  const before = await shape(page);
  const hoverScale = async () => {
    await page.mouse.move(5, 990);
    await sinner(page).getByTestId("sets").first().hover();
    const box = page.getByTestId("match-hover");
    await expect(box).toBeVisible();
    return box.evaluate((el) => el.getBoundingClientRect().width / (el as HTMLElement).offsetWidth);
  };
  expect(Math.abs((await hoverScale()) - before.props.scale)).toBeLessThan(0.02);
  const b = (await w(page).boundingBox())!;
  await page.mouse.move(b.x + b.width - 1, b.y + b.height - 1);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.7, { steps: 8 });
  await page.mouse.up();
  const after = await shape(page);
  expect(after.props.scale / before.props.scale).toBeGreaterThan(0.65);
  expect(after.props.scale / before.props.scale).toBeLessThan(0.75);
  expect(Math.abs((await hoverScale()) - after.props.scale)).toBeLessThan(0.02);
  // its size is the owner's: another day, and back, changes nothing
  await page.waitForTimeout(300);
  expect((await shape(page)).props.w).toBeCloseTo(after.props.w, 0);

  await deselect(page);
  const name = (await w(page).locator(".tk-side-name button").first().boundingBox())!;
  const [x, y] = [name.x + name.width / 2, name.y + name.height / 2];
  const tab = context.waitForEvent("page");
  await page.mouse.click(x, y);
  expect((await tab).url()).toMatch(/^http:\/\/localhost:4270\/\?player=/);
  await (await tab).close();
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds())).toEqual([]);
  const from = await shape(page);
  // not a double click
  await page.waitForTimeout(600);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + 40, { steps: 6 });
  await page.mouse.up();
  const to = await shape(page);
  expect(to.x - from.x).toBeGreaterThan(40);
  expect(to.y - from.y).toBeGreaterThan(25);
  await page.waitForTimeout(300);
  expect(context.pages()).toHaveLength(1);
});

test("a time is saved by a click away; a note is typed in its window, saved, and scrolls inside itself", async ({ page }) => {
  const s = await tennis(page);
  await openOn(page);
  await addDrawn(page);
  await deselect(page);
  const time = sinner(page).getByTestId("time-end");
  await time.click();
  await expect(time).toBeFocused();
  await page.keyboard.type("1524");
  expect(s.saves).toEqual([]);
  await page.mouse.click(900, (await w(page).boundingBox())!.y + 8);
  await expect.poll(() => s.saves.map((x) => x.table)).toEqual(["times"]);
  await expect(time).toHaveValue("15:24");
  await deselect(page);
  // Enter goes to the next match, and the page does not jump
  const was = await camera(page);
  await time.click();
  await page.keyboard.press("Enter");
  await expect(lines(page).nth(1).getByTestId("time-end")).toBeFocused();
  expect(await camera(page)).toBe(was);

  await sinner(page).getByTestId("note-add").click();
  const note = page.getByTestId("note-text");
  await expect(note).toBeFocused();
  await note.fill(Array.from({ length: 60 }, (_, i) => `line ${i}`).join("\n"));
  await note.evaluate((el) => (el.scrollTop = 0));
  await note.hover();
  await page.mouse.wheel(0, 200);
  await expect.poll(() => note.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
  expect(await camera(page)).toBe(was);
  await page.keyboard.press("End");
  await page.keyboard.type(" sdb");
  // a click beside the window closes it; what was typed is kept
  await page.mouse.click(5, 500);
  await expect(page.getByTestId("thing-window")).toHaveCount(0);
  await expect.poll(() => s.saves.at(-1)?.record?.text ?? "").toContain("sdb");
  await expect(sinner(page).getByTestId("note-mark")).toBeVisible();
  expect(await page.evaluate(() => (window as any).editor.getCurrentPageShapes().length)).toBe(1);
});

test("right-click on a match: open it in TennisKit, and its draw", async ({ page }) => {
  await tennis(page);
  await openOn(page);
  await addDrawn(page);
  const line = lines(page).filter({ has: page.locator("small", { hasText: "singles" }) }).first();
  const id = (await line.getAttribute("data-match"))!;
  await line.getByTestId("sets").first().click({ button: "right" });
  const menu = page.getByTestId("thing-menu");
  await expect(menu).toContainText(" v ");
  await expect(menu.getByTestId("thing-open")).toHaveText("Open in TennisKit ↗");
  await expect(menu.getByTestId("thing-open")).toHaveAttribute("href", `http://localhost:4270/?page=slate&day=${BIG_DAY}&at=match%3A${id}`);
  // the draws of a match in a main draw
  const withDraw = await page.evaluate(async (day) => {
    const k = await (await fetch(`http://localhost:4270/kit/slate/${day}.json`)).json();
    const m = k.matches.find((x: any) => k.draws.includes(`${x.tournamentId} ${x.draw}`) && document.querySelector(`[data-match="${x.id}"]`));
    return { id: m.id as string, tournament: m.tournamentId as string, draw: m.draw as string };
  }, BIG_DAY);
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await page.evaluate((match) => {
    const editor = (window as any).editor;
    const r = document.querySelector(`[data-match="${match}"]`)!.getBoundingClientRect();
    if (r.top > 700) editor.setCamera({ x: 0, y: 300 - r.top, z: 1 });
  }, withDraw.id);
  await w(page).locator(`[data-match="${withDraw.id}"]`).getByTestId("sets").first().click({ button: "right" });
  await expect(menu.getByTestId("thing-draw")).toHaveAttribute("href", `http://localhost:4270/?page=draws&tournament=${withDraw.tournament}&draw=${withDraw.draw}`);
});

test("Hide scores: no set, no winner, no head-to-head that counts it; one match shown again", async ({ page }) => {
  await tennis(page);
  await openOn(page);
  await addDrawn(page);
  await page.getByTestId("slate-scores").click();
  await expect(w(page)).toHaveAttribute("data-scores", "hidden");
  await expect(page.getByTestId("show-score")).toHaveCount(117);
  const seen = () =>
    w(page).evaluate((el) => {
      const on = (sel: string) => [...el.querySelectorAll(sel)].filter((x) => getComputedStyle(x).visibility === "visible").length;
      const bold = [...el.querySelectorAll(".tk-side-won .tk-link")].filter((x) => Number(getComputedStyle(x).fontWeight) > 400).length;
      return { sets: on(".tk-sets"), won: on(".tk-result-won"), wins: on('[data-testid="wins"]'), bold };
    });
  expect(await seen()).toEqual({ sets: 0, won: 0, wins: 0, bold: 0 });
  await page.screenshot({ path: "test-results/tennis-hidden.png" });
  await deselect(page);
  await page.getByTestId("show-score").first().click();
  await expect(page.getByTestId("show-score")).toHaveCount(116);
  expect(await seen()).toMatchObject({ sets: 2, won: 1 });
  await sinner(page).getByTestId("sets").first().click();
  await page.getByTestId("slate-scores").click();
  await expect(page.getByTestId("show-score")).toHaveCount(0);
  expect((await seen()).sets).toBeGreaterThan(200);
});

test("TennisKit never reached here: it says so; Try again brings the matches, as wide as the page", async ({ page }) => {
  const s = await tennis(page);
  s.down = true;
  await openOn(page);
  await addTennis(page);
  await expect(message(page)).toContainText("This only works on your PC. If this is your PC, start TennisKit.", { timeout: 15_000 });
  await expect(message(page)).toBeInViewport();
  await page.screenshot({ path: "test-results/tennis-off.png" });
  s.down = false;
  await page.getByTestId("tennis-slate-retry").click();
  await expect(lines(page)).toHaveCount(117, { timeout: 20_000 });
  await expect(message(page)).toHaveCount(0);
  await expect.poll(async () => Math.round((await shape(page)).props.w)).toBe(1600);
});

test("reached before, now off: it says so, the box keeps its size; it comes back by itself after 30 seconds, and when the tab comes back", async ({ page }) => {
  const s = await tennis(page);
  await openOn(page);
  await addDrawn(page);
  const was = (await shape(page)).props;
  // it stops while the matches are on show: they stay
  s.down = true;
  await page.clock.fastForward(31_000);
  await page.waitForTimeout(300);
  await expect(lines(page)).toHaveCount(117);
  await whiteboardSaved(page);
  await page.reload();
  await expect(message(page)).toContainText("Start TennisKit on this PC to see this.", { timeout: 20_000 });
  await expect(message(page)).toBeInViewport();
  expect((await shape(page)).props).toEqual(was);
  const n = s.asked.length;
  await page.clock.fastForward(31_000);
  await expect.poll(() => s.asked.length).toBeGreaterThan(n);
  await expect(message(page)).toContainText("Start TennisKit on this PC to see this.");
  s.down = false;
  await page.clock.fastForward(31_000);
  await expect(lines(page)).toHaveCount(117, { timeout: 20_000 });

  s.down = true;
  await page.getByTestId("tools.select").click();
  await page.evaluate(() => void (window as any).editor.selectAll());
  await page.getByTestId("slate-next").click();
  await expect(message(page)).toContainText("Start TennisKit on this PC to see this.");
  s.down = false;
  await page.evaluate(() => void window.dispatchEvent(new Event("focus")));
  await expect(w(page).getByTestId("slate-empty")).toBeVisible();
});

test("while Chrome asks the owner, it says what to click; refused, how to allow it", async ({ page }) => {
  await page.addInitScript(() => {
    const p = { state: "prompt" };
    (window as any).__chrome = p;
    const query = navigator.permissions.query.bind(navigator.permissions);
    navigator.permissions.query = ((d: { name: string }) => (d.name === "loopback-network" ? Promise.resolve(p) : query(d as never))) as never;
  });
  const s = await tennis(page);
  s.stuck = true;
  await openOn(page);
  await addTennis(page);
  await expect(message(page)).toContainText("Getting the matches…");
  await page.clock.fastForward(3_100);
  await expect(message(page)).toContainText("Chrome is asking if this page may reach your PC. Click Allow.");
  // refused
  s.stuck = false;
  s.down = true;
  await page.evaluate(() => ((window as any).__chrome.state = "denied"));
  await whiteboardSaved(page);
  await page.addInitScript(() => ((window as any).__chrome.state = "denied"));
  await page.reload();
  await expect(page.getByTestId("tennis-refused")).toContainText("allow it there", { timeout: 15_000 });
});

test("kept in the Library as its day and its tournaments, never the matches: live with TennisKit, the message without it", async ({ page }) => {
  const s = await tennis(page);
  await openOn(page);
  await useTestFolder(page, "test-tennis");
  await addDrawn(page);
  await page.getByTestId("tennis-tournaments").click();
  await page.locator(`[data-testid="tennis-tournament"][data-id="${AO}"]`).uncheck();
  await expect(lines(page)).toHaveCount(35);
  await page.keyboard.press("Escape");
  const saved = await page.evaluate(() => (window as any).gauntletLibrary.saveNow());
  expect(saved.failed).toEqual({});
  const kept = await page.evaluate(async () => {
    const out: string[] = [];
    const walk = async (d: any) => {
      for await (const h of d.values()) h.kind === "directory" ? await walk(h) : out.push(await (await h.getFile()).text());
    };
    await walk(await (await navigator.storage.getDirectory()).getDirectoryHandle("test-tennis"));
    return out.join("\n");
  });
  expect(kept).toContain("tennis-slate");
  expect(kept).toContain("611-2025");
  expect(kept).not.toMatch(/Adelaide|Hobart/);

  s.down = true;
  await openNewest(page);
  await expect(message(page)).toContainText("Start TennisKit on this PC to see this.", { timeout: 20_000 });
  await expect(w(page)).toHaveAttribute("data-date", BIG_DAY);
  s.down = false;
  await page.getByTestId("tennis-slate-retry").click();
  await expect(lines(page)).toHaveCount(35, { timeout: 20_000 });
});

test("a picture (PNG) of the page has the matches", async ({ page }) => {
  await tennis(page);
  await openOn(page);
  await addDrawn(page);
  const svg = await page.evaluate(async () => {
    const e = (window as any).editor;
    return (await e.getSvgString(e.getCurrentPageShapes(), { background: true })).svg as string;
  });
  expect(svg).toContain("Hobart International");
  expect(svg).not.toContain("Getting the matches");
});
