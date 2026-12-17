import { expect, test, type BrowserContext, type Page } from "./test";

import { box, copyKey, openBoardList, seedBoard } from "./helpers";

/**
 * GT-6 step 3: copy and delete. A copied card (Ctrl+D, copy and paste, a
 * drag with Alt held) is a new card of its own, in a list or on the page,
 * wherever it is put. Delete takes the picked cards away: a list's card goes
 * to its board's trash, a card on the page is just gone. One Ctrl+Z each.
 * A double-click types in a card on the page. The board is Boardkit's
 * first-visit board; everything goes through the mouse and keyboard,
 * `window.editor` and localStorage are only read to check (and to set the
 * scene: board sizes).
 */

test.use({ viewport: { width: 1600, height: 1000 } });

type Rec = { rev: number; board: { cards: Record<string, { title: string }>; listOrder: string[]; cardOrder: Record<string, string[]>; trash: { cardId: string }[] } };
type Pt = { x: number; y: number };
type Shape = { id: string; type: string; parentId: string; x: number; y: number; meta: Record<string, unknown>; props: { boardId?: string; cardId?: string; card?: { id: string; title: string }; w: number; h: number; scale?: number } };

const record = (page: Page, id: string) => page.evaluate((id) => JSON.parse(localStorage.getItem(`boardkit:board:${id}`)!), id) as Promise<Rec>;
const order = async (page: Page, id: string) => {
  const r = await record(page, id);
  return r.board.listOrder.map((l) => r.board.cardOrder[l]);
};
const titles = async (page: Page, id: string) => {
  const r = await record(page, id);
  return r.board.listOrder.map((l) => r.board.cardOrder[l].map((c) => r.board.cards[c].title));
};
const shapes = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes()) as Promise<Shape[]>;
const boards = async (page: Page) => (await shapes(page)).filter((s) => s.type === "boardkit-board");
const freeCards = async (page: Page) => (await shapes(page)).filter((s) => s.type === "boardkit-free-card");
const selected = (page: Page) => page.evaluate(() => (window as any).editor.getSelectedShapes().map((s: any) => ({ type: s.type, cardId: s.props.cardId, id: s.id }))) as Promise<{ type: string; cardId?: string; id: string }[]>;
const pickedCards = async (page: Page) => (await selected(page)).filter((s) => s.type === "boardkit-card").map((s) => s.cardId!);
const listCard = (page: Page, cardId: string) => page.locator(`[data-boardkit-board] article[data-card-id="${cardId}"]`);
const listEl = (page: Page, listId: string) => page.locator(`[data-boardkit-board] section[data-list-id="${listId}"]`);
const freeEl = (page: Page, shapeId: string) => page.locator(`[id="${shapeId}"] [data-testid="free-card"]`);
const midOf = async (l: ReturnType<Page["locator"]>): Promise<Pt> => {
  const b = await box(l.first());
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
/** Longer than a double-click lasts (450 ms on a list's card; tldraw counts
    clicks for 200 ms more): the test clicks and types faster than a person. */
const SETTLE = 700;
const frames = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(null)))));

async function openWhiteboard(page: Page, context: BrowserContext) {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

/** Puts board `id` on the page, half size, with room under it; every card
    of it has its object. */
async function placeBoard(page: Page, id: string) {
  await openBoardList(page);
  await page.getByTestId("board-picker").locator(`[data-board="${id}"]`).click();
  await expect.poll(async () => (await boards(page)).filter((b) => (b.props.scale ?? 0) > 0).length).toBe(1);
  const rec = await record(page, id);
  const shown = rec.board.listOrder.flatMap((l) => rec.board.cardOrder[l]);
  await expect.poll(async () => (await shapes(page)).filter((s) => s.type === "boardkit-card" && s.props.boardId === id).length).toBe(shown.length);
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    const editor = (window as any).editor;
    const s = editor.getCurrentPageShapes().find((s: any) => s.type === "boardkit-board");
    const scale = 0.5;
    editor.updateShapes([{ id: s.id, type: s.type, x: 60, y: 140, props: { ...s.props, scale, w: (s.props.w / s.props.scale) * scale, h: (s.props.h / s.props.scale) * scale } }]);
    editor.selectNone();
  });
  await frames(page);
  return rec;
}

async function dragTo(page: Page, from: Pt, to: Pt) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(from.x + ((to.x - from.x) * i) / 10, from.y + ((to.y - from.y) * i) / 10);
}
async function drag(page: Page, from: Pt, to: Pt) {
  await dragTo(page, from, to);
  await page.mouse.up();
}

/** A point on the empty page, under the board. */
async function emptySpot(page: Page): Promise<Pt> {
  const all = await page.locator(".tl-html-container .gb-scaled").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().bottom));
  return { x: 420, y: Math.max(...all) + 140 };
}

/** Picks the list cards with clicks (Shift for the 2nd on). */
async function pick(page: Page, ...cardIds: string[]) {
  // Never a double-click with the click before: the test is faster than a person.
  await page.waitForTimeout(SETTLE);
  const first = await midOf(listCard(page, cardIds[0]));
  await page.mouse.click(first.x, first.y);
  for (const cardId of cardIds.slice(1)) {
    const p = await midOf(listCard(page, cardId));
    await page.keyboard.down("Shift");
    await page.mouse.click(p.x, p.y);
    await page.keyboard.up("Shift");
  }
  expect((await pickedCards(page)).sort()).toEqual([...cardIds].sort());
}

test("Ctrl+D on a list's card puts a copy right under it: a new card that changes alone; one Ctrl+Z takes it away", async ({ page, context }) => {
  const id = await seedBoard(context);
  await openWhiteboard(page, context);
  const rec = await placeBoard(page, id);
  const [backlog] = rec.board.listOrder;
  const before = await order(page, id);
  const [a, b] = rec.board.cardOrder[backlog];
  const title = rec.board.cards[a].title;

  await pick(page, a);
  await page.keyboard.press("Control+d");
  await expect.poll(async () => (await order(page, id))[0].length).toBe(before[0].length + 1);
  const now = (await order(page, id))[0];
  const copy = now[1];
  expect(now).toEqual([a, copy, ...before[0].slice(1)]);
  expect(before.flat()).not.toContain(copy);
  expect((await record(page, id)).board.cards[copy].title).toBe(title);
  expect(now[2]).toBe(b);
  // The copy is drawn, has its object, and is what is picked.
  await expect(listCard(page, copy)).toBeVisible();
  await expect.poll(() => pickedCards(page)).toEqual([copy]);
  expect((await shapes(page)).filter((s) => s.type === "boardkit-card").length).toBe(before.flat().length + 1);

  // The copy changes alone.
  const pc = await midOf(listCard(page, copy));
  await page.mouse.dblclick(pc.x, pc.y);
  await expect(listCard(page, copy).getByRole("textbox", { name: "Card title" })).toBeFocused();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Only the copy");
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await record(page, id)).board.cards[copy].title).toBe("Only the copy");
  expect((await record(page, id)).board.cards[a].title).toBe(title);
  await page.keyboard.press("Escape");
  await page.evaluate(() => void (window as any).editor.selectNone());

  // Two Ctrl+Z: the typing, then the copy. Ctrl+Y brings the copy back.
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await record(page, id)).board.cards[copy]?.title).toBe(title);
  await page.keyboard.press("Control+z");
  await expect.poll(() => order(page, id)).toEqual(before);
  await expect(listCard(page, copy)).toHaveCount(0);
  await page.keyboard.press("Control+y");
  await expect.poll(async () => (await order(page, id))[0]).toEqual(now);

  // Two picked cards of one list: their copies land together under the lower one.
  await page.keyboard.press("Control+z");
  await expect.poll(() => order(page, id)).toEqual(before);
  await pick(page, a, b);
  await page.keyboard.press("Control+d");
  await expect.poll(async () => (await titles(page, id))[0].slice(0, 4)).toEqual([title, rec.board.cards[b].title, title, rec.board.cards[b].title]);
  await page.keyboard.press("Control+z");
  await expect.poll(() => order(page, id)).toEqual(before);
});

test("a copied card pasted lands right under the card it came from; a cut card goes to the trash and is pasted on the page", async ({ page, context }) => {
  const id = await seedBoard(context);
  await openWhiteboard(page, context);
  const rec = await placeBoard(page, id);
  const [backlog] = rec.board.listOrder;
  const before = await order(page, id);
  const a = rec.board.cardOrder[backlog][0];
  const title = rec.board.cards[a].title;

  // Copy, paste: a new card under the first, nothing left on the page.
  await pick(page, a);
  await copyKey(page, "Control+c");
  await page.keyboard.press("Control+v");
  await expect.poll(async () => (await titles(page, id))[0].slice(0, 2)).toEqual([title, title]);
  const copy = (await order(page, id))[0][1];
  expect(before.flat()).not.toContain(copy);
  await expect.poll(() => pickedCards(page)).toEqual([copy]);
  expect(await freeCards(page)).toHaveLength(0);
  expect((await shapes(page)).filter((s) => s.type === "boardkit-card").length).toBe(before.flat().length + 1);
  await page.keyboard.press("Control+z");
  await expect.poll(() => order(page, id)).toEqual(before);
  await expect(listCard(page, copy)).toHaveCount(0);
  await frames(page);

  // Cut: the card is in the board's trash. One Ctrl+Z brings it back.
  await pick(page, a);
  await copyKey(page, "Control+x");
  await expect.poll(async () => (await order(page, id))[0]).toEqual(before[0].slice(1));
  expect((await record(page, id)).board.trash.map((t) => t.cardId)).toContain(a);
  await page.keyboard.press("Control+z");
  await expect.poll(() => order(page, id)).toEqual(before);
  await page.keyboard.press("Control+y");
  await expect.poll(async () => (await order(page, id))[0]).toEqual(before[0].slice(1));

  // Pasted now, its list no longer has it: a card on the page, a new one.
  const spot = await emptySpot(page);
  await page.mouse.move(spot.x, spot.y);
  await page.keyboard.press("Control+v");
  await expect.poll(async () => (await freeCards(page)).length).toBe(1);
  const free = (await freeCards(page))[0];
  expect(free.props.card!.title).toBe(title);
  expect(free.props.card!.id).not.toBe(a);
  expect(free.props.scale).toBeCloseTo(0.5, 2);
  expect(free.meta.gcFrom).toBeUndefined();
  await expect(freeEl(page, free.id)).toContainText(title);
  expect((await order(page, id))[0]).toEqual(before[0].slice(1));
});

test("a drag with Alt held leaves the card and lands a copy: in another list, and on the empty page", async ({ page, context }) => {
  const id = await seedBoard(context);
  await openWhiteboard(page, context);
  const rec = await placeBoard(page, id);
  const [backlog, doing] = rec.board.listOrder;
  const before = await order(page, id);
  const a = rec.board.cardOrder[backlog][0];
  const title = rec.board.cards[a].title;
  const d = rec.board.cardOrder[doing][0];

  // Onto the first card of another list: the copy lands above it.
  const pa = await midOf(listCard(page, a));
  const target = await box(listCard(page, d));
  await page.keyboard.down("Alt");
  await dragTo(page, pa, { x: target.x + target.width / 2, y: target.y + 2 });
  await expect(page.getByTestId("card-ghost")).toHaveAttribute("data-copy", "true");
  await expect(page.getByTestId("card-landing-line")).toBeVisible();
  // The card dragged is not dimmed: it stays.
  expect(Number(await listCard(page, a).evaluate((el) => getComputedStyle(el).opacity))).toBeGreaterThan(0.9);
  await page.mouse.up();
  await page.keyboard.up("Alt");
  await expect.poll(async () => (await order(page, id))[1].length).toBe(before[1].length + 1);
  const now = await order(page, id);
  expect(now[0]).toEqual(before[0]);
  const copy = now[1][0];
  expect(now[1]).toEqual([copy, ...before[1]]);
  expect(before.flat()).not.toContain(copy);
  expect((await record(page, id)).board.cards[copy].title).toBe(title);
  await expect.poll(() => pickedCards(page)).toEqual([copy]);
  await page.keyboard.press("Control+z");
  await expect.poll(() => order(page, id)).toEqual(before);

  // Onto the empty page: a card of the page, the first one still in its list.
  await page.keyboard.down("Alt");
  await drag(page, await midOf(listCard(page, a)), await emptySpot(page));
  await page.keyboard.up("Alt");
  await expect.poll(async () => (await freeCards(page)).length).toBe(1);
  const free = (await freeCards(page))[0];
  expect(free.props.card!.title).toBe(title);
  expect(free.props.card!.id).not.toBe(a);
  expect(await order(page, id)).toEqual(before);
  await expect(listCard(page, a)).toBeVisible();
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await freeCards(page)).length).toBe(0);
  expect(await order(page, id)).toEqual(before);
});

test("Delete takes the picked cards to their board's trash, with anything else picked, as one Ctrl+Z", async ({ page, context }) => {
  const id = await seedBoard(context);
  await openWhiteboard(page, context);
  const rec = await placeBoard(page, id);
  const [backlog, doing] = rec.board.listOrder;
  const before = await order(page, id);
  const a = rec.board.cardOrder[backlog][0];
  const d = rec.board.cardOrder[doing][0];
  const count = before.flat().length;

  await pick(page, a, d);
  await page.keyboard.press("Delete");
  await expect.poll(() => order(page, id)).toEqual([before[0].slice(1), before[1].slice(1), ...before.slice(2)]);
  expect((await record(page, id)).board.trash.map((t) => t.cardId).sort()).toEqual([a, d].sort());
  await expect(listCard(page, a)).toHaveCount(0);
  await expect.poll(async () => (await shapes(page)).filter((s) => s.type === "boardkit-card").length).toBe(count - 2);
  await page.keyboard.press("Control+z");
  await expect.poll(() => order(page, id)).toEqual(before);
  expect((await record(page, id)).board.trash).toEqual(rec.board.trash);
  await expect.poll(async () => (await shapes(page)).filter((s) => s.type === "boardkit-card").length).toBe(count);

  // A card and a drawn box picked together: both go, both come back.
  const spot = await emptySpot(page);
  const rect = await page.evaluate(({ x, y }) => {
    const editor = (window as any).editor;
    const at = editor.screenToPage({ x, y });
    const rid = "shape:gt6-rect";
    editor.createShapes([{ id: rid, type: "geo", x: at.x, y: at.y, props: { w: 80, h: 60 } }]);
    return rid;
  }, spot);
  await pick(page, a);
  await page.keyboard.down("Shift");
  await page.mouse.click(spot.x + 3, spot.y + 3);
  await page.keyboard.up("Shift");
  expect((await selected(page)).map((s) => s.type).sort()).toEqual(["boardkit-card", "geo"]);
  await page.keyboard.press("Backspace");
  await expect.poll(async () => (await order(page, id))[0]).toEqual(before[0].slice(1));
  await expect.poll(async () => (await shapes(page)).some((s) => s.id === rect)).toBe(false);
  await page.keyboard.press("Control+z");
  await expect.poll(() => order(page, id)).toEqual(before);
  await expect.poll(async () => (await shapes(page)).some((s) => s.id === rect)).toBe(true);
});

test("a card on the page is copied (Ctrl+D, copy and paste, Alt-drag) and deleted like any item; a double-click types in it", async ({ page, context }) => {
  const id = await seedBoard(context);
  await openWhiteboard(page, context);
  const rec = await placeBoard(page, id);
  const [backlog] = rec.board.listOrder;
  const before = await order(page, id);
  const a = rec.board.cardOrder[backlog][0];
  const title = rec.board.cards[a].title;
  const spot = await emptySpot(page);
  await drag(page, await midOf(listCard(page, a)), spot);
  await expect.poll(async () => (await freeCards(page)).length).toBe(1);
  const free = (await freeCards(page))[0];
  await expect(freeEl(page, free.id).locator("article")).toBeVisible();

  // A double-click types in its text: Enter keeps it, one Ctrl+Z undoes it.
  const pf = await midOf(freeEl(page, free.id).locator("article"));
  await page.mouse.dblclick(pf.x, pf.y);
  // BoardKit's styled field (GT-52), its text all selected
  const field = page.getByTestId("free-card-field").getByRole("textbox", { name: "Card text" });
  await expect(field).toBeFocused();
  await expect(field).toHaveText(title);
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Typed on the page");
  await expect(freeEl(page, free.id)).toContainText("Typed on the page");
  await page.keyboard.press("Enter");
  await expect(field).toHaveCount(0);
  await expect.poll(async () => (await freeCards(page))[0].props.card!.title).toBe("Typed on the page");
  await page.waitForTimeout(SETTLE);
  await expect(freeEl(page, free.id).locator("[data-card-title]")).toBeVisible();
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await freeCards(page))[0].props.card!.title).toBe(title);
  await page.keyboard.press("Control+y");
  await expect.poll(async () => (await freeCards(page))[0].props.card!.title).toBe("Typed on the page");
  // Escape keeps the text it had; so does a click away with nothing typed.
  await page.mouse.dblclick(pf.x, pf.y);
  await expect(field).toBeFocused();
  await page.keyboard.type("thrown away");
  await page.keyboard.press("Escape");
  await expect(field).toHaveCount(0);
  await page.waitForTimeout(SETTLE);
  expect((await freeCards(page))[0].props.card!.title).toBe("Typed on the page");
  // A click away keeps what was typed.
  await page.mouse.dblclick(pf.x, pf.y);
  await expect(field).toBeFocused();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Kept by a click away");
  await page.mouse.click(spot.x + 500, spot.y + 60);
  await expect.poll(async () => (await freeCards(page))[0].props.card!.title).toBe("Kept by a click away");
  await page.waitForTimeout(SETTLE);

  // Ctrl+D: a second card, its own.
  await page.mouse.click(pf.x, pf.y);
  await page.waitForTimeout(SETTLE);
  expect((await selected(page)).map((s) => s.id)).toEqual([free.id]);
  await page.keyboard.press("Control+d");
  await expect.poll(async () => (await freeCards(page)).length).toBe(2);
  // Copy and paste: a third.
  await page.evaluate((id) => void (window as any).editor.select(id), free.id);
  await copyKey(page, "Control+c");
  await page.mouse.move(spot.x + 600, spot.y + 100);
  await page.keyboard.press("Control+v");
  await expect.poll(async () => (await freeCards(page)).length).toBe(3);
  // Alt-drag: a fourth; the first stays where it was.
  await page.evaluate((id) => void (window as any).editor.select(id), free.id);
  await page.waitForTimeout(SETTLE);
  await page.keyboard.down("Alt");
  await drag(page, pf, { x: pf.x + 320, y: pf.y - 70 });
  await page.keyboard.up("Alt");
  await expect.poll(async () => (await freeCards(page)).length).toBe(4);
  const all = await freeCards(page);
  expect(all.every((s) => s.props.card!.title === "Kept by a click away")).toBe(true);
  const first = all.find((s) => s.id === free.id)!;
  expect(Math.abs(first.x - free.x) + Math.abs(first.y - free.y)).toBeLessThan(1);
  // Nothing went into the board.
  expect(await order(page, id)).toEqual([before[0].slice(1), ...before.slice(1)]);

  // Delete: the picked one is gone; Ctrl+Z brings it back.
  await page.evaluate((id) => void (window as any).editor.select(id), free.id);
  await page.keyboard.press("Delete");
  await expect.poll(async () => (await freeCards(page)).length).toBe(3);
  expect((await freeCards(page)).some((s) => s.id === free.id)).toBe(false);
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await freeCards(page)).some((s) => s.id === free.id)).toBe(true);

  // A copy dropped on a list is that list's card, with its own id.
  const other = (await freeCards(page)).find((s) => s.id !== free.id)!;
  const listBox = await box(listEl(page, backlog));
  await drag(page, await midOf(freeEl(page, other.id).locator("article")), { x: listBox.x + listBox.width / 2, y: listBox.y + listBox.height - 4 });
  await expect.poll(async () => (await titles(page, id))[0].at(-1)).toBe("Kept by a click away");
  await expect.poll(async () => (await freeCards(page)).length).toBe(3);
});
