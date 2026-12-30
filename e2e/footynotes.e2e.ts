import { expect, test, type Locator, type Page } from "./test";

import { box, expectNote, NOTE_FIELD } from "./helpers";

/**
 * GT-29: the football cards of a Football Slate and of an NBA + Football Slate have footykit's note box, and it
 * behaves as the NBA Slate widget's (GT-4, GT-11; slate.e2e.ts, sportslatenotes.e2e.ts): hidden on a new Slate, shown
 * by the bar's switch (one undo step); a click opens it, a drag from it moves the Slate; typed text, Enter and the
 * whiteboard's tool letters are the note's; ⇄ switches PRE / LIVE / POST and keeps it open; a click away saves and
 * closes it; the box is 3 lines high whatever its text and scrolls inside. The note is the match's, in footykit's own
 * storage (`fk:notes:v1`). Before GT-29 the football cards had no note box.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1920, height: 1080 } });

type Snapshot = { matches: { id: string; t: string; tbd?: boolean }[] };
const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);

const KINDS = ["football", "nba+football"] as const;
const widget = (page: Page) => page.locator('[id="shape:s"] [data-testid="sport-slate-widget"]');
const EMPTY = { x: 1800, y: 1040 };

/** The busiest football day of the served snapshot. */
async function busiest(page: Page) {
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as Snapshot;
  const by: Record<string, number> = {};
  for (const m of snap.matches) if (!m.tbd) by[slateDay(m.t)] = (by[slateDay(m.t)] ?? 0) + 1;
  return Object.keys(by).sort((a, b) => by[b]! - by[a]! || a.localeCompare(b))[0]!;
}

/** A Slate of `sports` on `date`, as a new one unless `props` says so, at a known size, nothing selected. */
async function open(page: Page, date: string, sports: string, props: object = {}) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate(({ date, sports, props }) => void (window as any).editor.createShape({ id: "shape:s", type: "sport-slate", x: 300, y: 120, props: { date, sports, scale: 0.6, ...props }, meta: { corner: true } }), { date, sports, props });
  await expect(widget(page)).toHaveAttribute("data-state", "ready", { timeout: 30_000 });
  await settled(page);
  await page.evaluate(() => void (window as any).editor.selectNone());
}
/** The widget's box on the page is the size of its cards. */
const settled = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(() => {
        const s = (window as any).editor.getShape("shape:s");
        const el = document.querySelector('[id="shape:s"] [data-testid="sport-slate-widget"]') as HTMLElement;
        return Math.abs(s.props.w - el.offsetWidth * s.props.scale) < 1 && Math.abs(s.props.h - el.offsetHeight * s.props.scale) < 1;
      }),
    )
    .toBe(true);

const shapeOf = (page: Page) => page.evaluate(() => { const s = (window as any).editor.getShape("shape:s"); return { x: s.x as number, y: s.y as number, w: s.props.w as number, h: s.props.h as number, hideNotes: s.props.hideNotes as boolean }; });
const notesMap = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("fk:notes:v1") ?? "{}"));
const footballCells = (page: Page) => widget(page).locator('[data-testid="sport-slate-cell"][data-sport="football"]');
const noteOf = (cell: Locator) => ({ card: cell.locator(".fk-card"), box: cell.getByTestId("note"), field: cell.getByTestId("note-text"), slot: cell.getByTestId("note-slot"), sw: cell.getByTestId("note-switch"), grow: cell.locator(".fk-gnote-grow") });
const heights = (l: Locator) => l.evaluateAll((els) => [...new Set(els.map((e) => (e as HTMLElement).offsetHeight))]);

// GT-151: on an NBA + Football Slate the switch is the NBA cards' only (footylines.e2e.ts)
{
  const sports = "football";
  test(`GT-29 (${sports}): a new Slate has its notes hidden; the bar's "Show notes" gives every football card footykit's note box, 3 lines high, every card the same height, the box following its cards; one undo hides them`, async ({ page }) => {
    const date = await busiest(page);
    await open(page, date, sports);
    await expect(widget(page)).toHaveAttribute("data-notes", "hidden");
    await expect(widget(page).locator(".fk-gnote")).toHaveCount(0);
    const hidden = await shapeOf(page);
    expect(hidden.hideNotes).toBe(true);
    const n = await footballCells(page).count();
    expect(n).toBeGreaterThan(1);

    await page.evaluate(() => void (window as any).editor.select("shape:s"));
    const sw = page.getByTestId("slate-notes");
    await expect(sw).toHaveText("Show notes");
    await sw.click();
    await expect(widget(page)).toHaveAttribute("data-notes", "shown");
    await expect(sw).toHaveText("Hide notes");
    await expect(footballCells(page).locator(`.fk-card .fk-gnote ${NOTE_FIELD}`)).toHaveCount(n);
    await expect(footballCells(page).getByTestId("note-switch")).toHaveCount(n);
    await expect(footballCells(page).getByTestId("note-slot").first()).toHaveText("PRE");
    await settled(page);
    // every box 3 lines of the note's text (13 px × 1.4) and its padding; every card the same height and as wide as without notes
    const grow = await footballCells(page).locator(".fk-gnote-grow").evaluateAll((els) => [...new Set(els.map((e) => Math.round((e as HTMLElement).getBoundingClientRect().height / ((e.closest('[data-testid="sport-slate-widget"]') as HTMLElement).getBoundingClientRect().width / (e.closest('[data-testid="sport-slate-widget"]') as HTMLElement).offsetWidth) / (Number((e.closest("[data-gs-zoom]") as HTMLElement | null)?.dataset.gsZoom) || 1))))]);
    expect(grow).toEqual([63]);
    expect(await heights(footballCells(page).locator(".fk-card"))).toHaveLength(1);
    expect(await footballCells(page).locator(".fk-card").evaluateAll((els) => [...new Set(els.map((e) => (e as HTMLElement).offsetWidth))])).toEqual([561]);
    const shown = await shapeOf(page);
    expect(shown.h).toBeGreaterThan(hidden.h);
    // no card cut by the widget's box
    expect(await widget(page).evaluate((root) => { const b = root.getBoundingClientRect(); return [...root.querySelectorAll(".fk-card")].filter((c) => { const r = c.getBoundingClientRect(); return r.right > b.right + 0.5 || r.bottom > b.bottom + 0.5; }).length; })).toBe(0);

    await page.evaluate(() => void (window as any).editor.undo());
    await expect(widget(page)).toHaveAttribute("data-notes", "hidden");
    await expect(widget(page).locator(".fk-gnote")).toHaveCount(0);
    await expect.poll(async () => (await shapeOf(page)).h).toBeCloseTo(hidden.h, 0);
  });

}

for (const sports of KINDS) {
  test(`GT-29 (${sports}): a click on a football card's note opens it; typed, switched with ⇄ and saved as the match's note in footykit's storage on a click away; a long note keeps the card's height and scrolls inside; a drag from a note moves the Slate and opens nothing`, async ({ page }) => {
    const date = await busiest(page);
    await open(page, date, sports, { hideNotes: false });
    await expect(widget(page)).toHaveAttribute("data-notes", "shown");
    const cell = footballCells(page).first();
    const id = (await cell.getAttribute("data-id"))!;
    const n = noteOf(cell);
    if (sports !== "football") {
      // GT-151: a line's note is hidden while it is empty: something is written first
      await cell.getByTestId("line-pencil").click();
      await expect(n.field).toBeFocused();
      await page.keyboard.type("P");
      await page.mouse.click(EMPTY.x, EMPTY.y);
      await settled(page);
    }
    await expect(n.slot).toHaveText("PRE");
    await expect(n.field).not.toBeFocused();
    const at = await shapeOf(page);
    const cardH = (await heights(n.card))[0]!;

    await n.box.click();
    await expect(n.field).toBeFocused();
    // letters that are the whiteboard's tool keys, Backspace, Enter: all the note's
    await page.keyboard.type(sports === "football" ? "Press highh" : "ress highh");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Enter");
    await page.keyboard.type("dvx e");
    await expectNote(n.field, "Press high\ndvx e");
    expect(await page.evaluate(() => (window as any).editor.getCurrentToolId())).toBe("select");
    // ⇄ while typing: the LIVE space, the field still open
    await n.sw.click();
    await expect(n.slot).toHaveText("LIVE");
    await expect(n.field).toBeFocused();
    await expectNote(n.field, "");
    await page.keyboard.type("Low block");
    // a click on the empty page: saved at once, closed
    await page.mouse.click(EMPTY.x, EMPTY.y);
    await expect(n.field).not.toBeFocused();
    expect((await notesMap(page))[id]).toEqual({ pre: "Press high\ndvx e", live: "Low block", post: "", shown: "live" });
    expect(await shapeOf(page)).toEqual(at);
    // ⇄ on a closed note switches it and opens nothing
    await n.sw.click();
    await expect(n.slot).toHaveText("POST");
    await expect(n.field).not.toBeFocused();
    expect((await notesMap(page))[id].shown).toBe("post");
    expect(await shapeOf(page)).toEqual(at);

    // a long note: the card keeps its height, the note scrolls inside its box, the whiteboard stays where it is
    await n.box.click();
    await expect(n.field).toBeFocused();
    await page.keyboard.type("1\n2\n3\n4\n5\n6\n7\n8");
    expect((await heights(n.card))[0]).toBe(cardH);
    const cam = await page.evaluate(() => (window as any).editor.getCamera());
    await n.grow.evaluate((e) => void (e.scrollTop = 0));
    const b = await box(n.box);
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.wheel(0, 60);
    await expect.poll(() => n.grow.evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => (window as any).editor.getCamera())).toEqual(cam);
    await page.mouse.click(EMPTY.x, EMPTY.y);
    await expect(n.field).not.toBeFocused();
    expect((await notesMap(page))[id].post).toBe("1\n2\n3\n4\n5\n6\n7\n8");
    // a drag from the note moves the Slate and opens nothing
    await page.evaluate(() => void (window as any).editor.selectNone());
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 + 50, b.y + b.height / 2 + 30, { steps: 8 });
    await page.mouse.up();
    const zoom = await page.evaluate(() => (window as any).editor.getZoomLevel() as number);
    const after = await shapeOf(page);
    expect(after.x - at.x).toBeCloseTo(50 / zoom, 0);
    expect(after.y - at.y).toBeCloseTo(30 / zoom, 0);
    await expect(n.field).not.toBeFocused();
  });
}

test("GT-29: a note saved in footykit's tab shows on the Football Slate at once, and hiding the notes changes none", async ({ page, context }) => {
  const date = await busiest(page);
  await open(page, date, "football", { hideNotes: false });
  const cell = footballCells(page).first();
  const id = (await cell.getAttribute("data-id"))!;
  await expect(cell.getByTestId("note-slot")).toHaveText("PRE");
  // another tab of the same site saves the match's note, in footykit's own format (as its Slate does)
  const other = await context.newPage();
  await other.goto("/football/data/snapshot.json");
  await other.evaluate((id) => localStorage.setItem("fk:notes:v1", JSON.stringify({ [id]: { pre: "", live: "From footykit", post: "", shown: "live" } })), id);
  await other.close();
  await expect(cell.getByTestId("note-slot")).toHaveText("LIVE");
  await expectNote(cell.getByTestId("note-text"), "From footykit");
  await page.evaluate(() => void (window as any).editor.select("shape:s"));
  await page.getByTestId("slate-notes").click();
  await expect(widget(page)).toHaveAttribute("data-notes", "hidden");
  expect((await notesMap(page))[id]).toEqual({ pre: "", live: "From footykit", post: "", shown: "live" });
});
