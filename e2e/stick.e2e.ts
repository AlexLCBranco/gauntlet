import { expect, test, type Page } from "./test";

import { box, openBoardList, seedBoard } from "./helpers";

/**
 * GT-19: things stick to a card (owner, 2026-12-08: "Drop it on the card").
 * A text, a shape, a picture or a drawing let go with its middle on a card
 * is stuck to it: it follows the card to another list, with its board when
 * the board moves or is scaled (scaled too), out on the page and back into
 * a list, and is deleted with it. Dragged off the card it is let go. Each
 * is undone by Ctrl+Z. The board is Boardkit's first-visit board; things
 * are dragged with the mouse; `window.editor` is only read to check, and
 * used to set the scene (the things, the board's place and size).
 */

test.use({ viewport: { width: 1600, height: 1000 } });

type Rec = { rev: number; board: { cards: Record<string, { title: string }>; listOrder: string[]; cardOrder: Record<string, string[]>; trash: unknown[] } };
type Pt = { x: number; y: number };
type Box = { x: number; y: number; w: number; h: number };
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const record = (page: Page, id: string) => page.evaluate((id) => JSON.parse(localStorage.getItem(`boardkit:board:${id}`)!), id) as Promise<Rec>;
const order = async (page: Page, id: string) => {
  const r = await record(page, id);
  return r.board.listOrder.map((l) => r.board.cardOrder[l]);
};
const listCard = (page: Page, cardId: string) => page.locator(`[data-boardkit-board] article[data-card-id="${cardId}"]`);
const listEl = (page: Page, listId: string) => page.locator(`[data-boardkit-board] section[data-list-id="${listId}"]`);
const frames = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(null)))));

async function openWhiteboard(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

async function placeBoard(page: Page, id: string) {
  await openBoardList(page);
  await page.getByTestId("board-picker").locator(`[data-board="${id}"]`).click();
  const rec = await record(page, id);
  const shown = rec.board.listOrder.flatMap((l) => rec.board.cardOrder[l]);
  await expect.poll(() => page.evaluate((id) => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "boardkit-card" && s.props.boardId === id).length, id)).toBe(shown.length);
  await page.keyboard.press("Escape");
  await page.evaluate(() => void (window as any).editor.selectNone());
  return rec;
}

/** The board widget at (`x`, `y`), `scale` big, nothing picked. One step.
    Right of the style panel: a picked thing opens it over the left 212 px. */
async function park(page: Page, scale: number, x = 280, y = 140) {
  await page.evaluate(
    ({ scale, x, y }) => {
      const editor = (window as any).editor;
      const s = editor.getCurrentPageShapes().find((s: any) => s.type === "boardkit-board");
      editor.markHistoryStoppingPoint("park");
      editor.updateShape({ id: s.id, type: s.type, x, y, props: { ...s.props, scale, w: (s.props.w / s.props.scale) * scale, h: (s.props.h / s.props.scale) * scale } });
      editor.selectNone();
    },
    { scale, x, y },
  );
  await frames(page);
}

/** The page box of the item `id`; null when it is not on the page. */
const boxOf = (page: Page, id: string) =>
  page.evaluate((id) => {
    const b = (window as any).editor.getShapePageBounds(id);
    return b ? { x: b.minX, y: b.minY, w: b.w, h: b.h } : null;
  }, id) as Promise<Box | null>;
/** The page box of the card `cardId`, in a list or on the page. */
const cardBox = (page: Page, cardId: string) =>
  page.evaluate((cardId) => {
    const editor = (window as any).editor;
    const all = editor.getCurrentPageShapes().filter((s: any) => (s.type === "boardkit-card" && s.props.cardId === cardId) || (s.type === "boardkit-free-card" && s.props.card.id === cardId));
    const card = all.find((s: any) => s.type === "boardkit-free-card") ?? all[0];
    const b = card && editor.getShapePageBounds(card.id);
    return b ? { x: b.minX, y: b.minY, w: b.w, h: b.h, id: card.id as string, type: card.type as string } : null;
  }, cardId) as Promise<(Box & { id: string; type: string }) | null>;
const stuck = (page: Page, id: string) => page.evaluate((id) => (window as any).editor.getShape(id)?.meta?.gcOn?.card ?? null, id) as Promise<string | null>;
const screen = (page: Page, p: Pt) => page.evaluate((p) => { const s = (window as any).editor.pageToScreen(p); return { x: s.x, y: s.y }; }, p) as Promise<Pt>;
const midOf = async (page: Page, id: string) => {
  const b = (await boxOf(page, id))!;
  return screen(page, { x: b.x + b.w / 2, y: b.y + b.h / 2 });
};

/** Where each thing sits on the card: from the card's corner, and its size. */
async function places(page: Page, cardId: string, ids: readonly string[]) {
  const card = await cardBox(page, cardId);
  const out: Record<string, { dx: number; dy: number; w: number } | null> = {};
  for (const id of ids) {
    const b = await boxOf(page, id);
    out[id] = card && b ? { dx: b.x - card.x, dy: b.y - card.y, w: b.w } : null;
  }
  return out;
}
/** Waits until every thing sits on the card as in `want`, `k` times bigger. */
async function expectPlaces(page: Page, cardId: string, want: Record<string, { dx: number; dy: number; w: number } | null>, k = 1, message = "the things are where they were on the card") {
  await expect
    .poll(
      async () => {
        const now = await places(page, cardId, Object.keys(want));
        return Object.entries(want).filter(([id, w]) => {
          const n = now[id];
          return !w || !n || Math.abs(n.dx - w.dx * k) > 2.5 || Math.abs(n.dy - w.dy * k) > 2.5 || Math.abs(n.w - w.w * k) > Math.max(1.5, w.w * k * 0.03);
        }).map(([id]) => `${id}: ${JSON.stringify(now[id])} not ${JSON.stringify(w(want[id], k))}`);
      },
      { message },
    )
    .toEqual([]);
  function w(p: { dx: number; dy: number; w: number } | null, k: number) {
    return p && { dx: p.dx * k, dy: p.dy * k, w: p.w * k };
  }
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
  return { x: 460, y: Math.max(...all) + 120 };
}

const THINGS = ["shape:stick-text", "shape:stick-geo", "shape:stick-pic", "shape:stick-draw"] as const;

/** Makes a text, a shape and a picture on the empty page under the board
    and draws a line there with the pen: one of each kind, none on a card. */
async function makeThings(page: Page) {
  const spot = await emptySpot(page);
  const at = (await page.evaluate((p) => { const q = (window as any).editor.screenToPage(p); return { x: q.x, y: q.y }; }, spot)) as Pt;
  await page.evaluate(
    ({ at, PNG }) => {
      const e = (window as any).editor;
      e.createAssets([{ id: "asset:stickpic", type: "image", typeName: "asset", props: { name: "p.png", src: PNG, w: 100, h: 100, mimeType: "image/png", isAnimated: false }, meta: {} }]);
      e.createShapes([
        { id: "shape:stick-text", type: "text", x: at.x, y: at.y, props: { scale: 0.6, richText: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "hi" }] }] } } },
        { id: "shape:stick-geo", type: "geo", x: at.x + 120, y: at.y, props: { w: 44, h: 26, fill: "solid" } },
        { id: "shape:stick-pic", type: "image", x: at.x + 240, y: at.y, props: { assetId: "asset:stickpic", w: 30, h: 30 } },
      ]);
      e.selectNone();
    },
    { at, PNG },
  );
  // The drawing: a short line with the pen.
  const before = await page.evaluate(() => (window as any).editor.getCurrentPageShapes().map((s: any) => s.id as string));
  await page.evaluate(() => void (window as any).editor.setCurrentTool("draw"));
  await drag(page, { x: spot.x + 360, y: spot.y + 10 }, { x: spot.x + 384, y: spot.y + 10 });
  await page.evaluate(() => void (window as any).editor.setCurrentTool("select"));
  let drawn: string | undefined;
  await expect.poll(async () => (drawn = (await page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "draw").map((s: any) => s.id as string))).find((id: string) => !before.includes(id)))).toBeTruthy();
  await page.evaluate((id) => {
    const e = (window as any).editor;
    const s = e.getShape(id);
    e.createShape({ ...s, id: "shape:stick-draw" });
    e.deleteShapes([id]);
    e.selectNone();
  }, drawn!);
  await frames(page);
}

/** Drags each thing onto the card, side by side along it. */
async function dropAllOn(page: Page, cardId: string) {
  for (const [i, id] of THINGS.entries()) {
    const card = (await cardBox(page, cardId))!;
    const to = await screen(page, { x: card.x + card.w * (0.2 + i * 0.22), y: card.y + card.h / 2 });
    const from = await midOf(page, id);
    await dragTo(page, from, to);
    if (i === 0) {
      // The card it will stick to lights up while it is held over it.
      await expect(page.getByTestId("card-stick-mark")).toHaveCount(1);
      await expect(page.getByTestId("card-stick-mark")).toHaveAttribute("data-card", cardId);
    }
    await page.mouse.up();
    await expect(page.getByTestId("card-stick-mark")).toHaveCount(0);
    await expect.poll(() => stuck(page, id), { message: `${id} is stuck to the card` }).toBe(cardId);
    await page.evaluate(() => void (window as any).editor.selectNone());
  }
}

/** A point on the card that no thing covers: its left end. */
async function gripOf(page: Page, cardId: string): Promise<Pt> {
  const card = (await cardBox(page, cardId))!;
  return screen(page, { x: card.x + card.w * 0.04, y: card.y + card.h / 2 });
}

test("a text, a shape, a picture and a drawing dropped on a card stick to it: they follow it to another list, with its board moved and scaled, and are let go when dragged off; Ctrl+Z each time", async ({ page, context }) => {
  const id = await seedBoard(context);
  await openWhiteboard(page);
  const rec = await placeBoard(page, id);
  await park(page, 1);
  const [backlog, doing] = rec.board.listOrder;
  const before = await order(page, id);
  const a = rec.board.cardOrder[backlog][0];
  await makeThings(page);
  for (const thing of THINGS) expect(await stuck(page, thing)).toBeNull();

  await dropAllOn(page, a);
  const on = await places(page, a, THINGS);
  const home = (await cardBox(page, a))!;

  // Undo the last drop: that thing is back where it was, not stuck. Redo: stuck again.
  await page.keyboard.press("Control+z");
  await expect.poll(() => stuck(page, "shape:stick-draw")).toBeNull();
  expect(Math.abs((await boxOf(page, "shape:stick-draw"))!.y - home.y)).toBeGreaterThan(40);
  await page.keyboard.press("Control+y");
  await expect.poll(() => stuck(page, "shape:stick-draw")).toBe(a);
  await expectPlaces(page, a, on);

  // The card goes to another list: they go with it, in the same places on it.
  const target = await box(listEl(page, doing));
  await drag(page, await gripOf(page, a), { x: target.x + target.width / 2, y: target.y + target.height - 6 });
  await expect.poll(async () => (await order(page, id))[1]).toContain(a);
  await expect.poll(async () => Math.abs((await cardBox(page, a))!.x - home.x)).toBeGreaterThan(40);
  await expectPlaces(page, a, on, 1, "the things followed the card to its new list");
  // One Ctrl+Z: the card is back, and so are they.
  await page.keyboard.press("Control+z");
  await expect.poll(() => order(page, id)).toEqual(before);
  await expect.poll(async () => Math.abs((await cardBox(page, a))!.x - home.x)).toBeLessThan(1);
  await expectPlaces(page, a, on, 1, "the things came back with the card");

  // The board moves: they move with it.
  await park(page, 1, 420, 190);
  await expect.poll(async () => (await cardBox(page, a))!.x - home.x).toBeGreaterThan(100);
  await expectPlaces(page, a, on, 1, "the things followed the board");
  // The board gets bigger: they keep their places on the card and get bigger too.
  await park(page, 1.5, 420, 190);
  await expect.poll(async () => (await cardBox(page, a))!.w / home.w).toBeGreaterThan(1.4);
  await expectPlaces(page, a, on, 1.5, "the things were scaled with the board");
  await page.keyboard.press("Control+z");
  await expectPlaces(page, a, on, 1, "the things are their old size after the undo");

  // Dragged off the card: let go. The card moves on without it.
  const off = await emptySpot(page);
  await drag(page, await midOf(page, "shape:stick-geo"), off);
  await expect.poll(() => stuck(page, "shape:stick-geo")).toBeNull();
  await page.evaluate(() => void (window as any).editor.selectNone());
  const left = (await boxOf(page, "shape:stick-geo"))!;
  await park(page, 1, 280, 140);
  const { "shape:stick-geo": _geo, ...rest } = on;
  await expectPlaces(page, a, rest, 1, "the things still stuck followed the board");
  const still = (await boxOf(page, "shape:stick-geo"))!;
  expect(Math.abs(still.x - left.x) + Math.abs(still.y - left.y)).toBeLessThan(0.5);
  // Undo the board's move, then the drag off: stuck again, in its place.
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  await expect.poll(() => stuck(page, "shape:stick-geo")).toBe(a);
  await expectPlaces(page, a, on, 1, "the shape is back on the card after the undo");
});

test("things follow their card out on the page and back into a list, and are deleted with it; Ctrl+Z brings the card and its things back", async ({ page, context }) => {
  const id = await seedBoard(context);
  await openWhiteboard(page);
  const rec = await placeBoard(page, id);
  await park(page, 1);
  const [backlog, doing] = rec.board.listOrder;
  const before = await order(page, id);
  const a = rec.board.cardOrder[backlog][0];
  await makeThings(page);
  await dropAllOn(page, a);
  const on = await places(page, a, THINGS);
  const count = () => page.evaluate((ids) => ids.filter((id) => (window as any).editor.getShape(id)).length, [...THINGS]);

  // Deleted in its list: its things go too. One Ctrl+Z: all back.
  const grip = await gripOf(page, a);
  // Not where the next press on the card lands: two presses in one place are a double-click.
  await page.mouse.click(grip.x, grip.y - 9);
  await expect.poll(() => page.evaluate(() => (window as any).editor.getSelectedShapes().map((s: any) => s.props.cardId))).toEqual([a]);
  await page.keyboard.press("Delete");
  await expect.poll(async () => (await order(page, id))[0]).toEqual(before[0].slice(1));
  await expect.poll(count).toBe(0);
  await page.keyboard.press("Control+z");
  await expect.poll(() => order(page, id)).toEqual(before);
  await expect.poll(count).toBe(THINGS.length);
  await expectPlaces(page, a, on, 1, "the things are back on the card after the undo");
  await page.evaluate(() => void (window as any).editor.selectNone());

  // Out on the page: they go with it.
  const spot = await emptySpot(page);
  await drag(page, await gripOf(page, a), { x: spot.x + 500, y: spot.y + 60 });
  await expect.poll(async () => (await cardBox(page, a))?.type).toBe("boardkit-free-card");
  await expect(listCard(page, a)).toHaveCount(0);
  await expectPlaces(page, a, on, 1, "the things followed the card out on the page");
  // Moved on the page: they move with it.
  const was = (await cardBox(page, a))!;
  await page.evaluate(() => void (window as any).editor.selectNone());
  const hold = await gripOf(page, a);
  await drag(page, hold, { x: hold.x + 90, y: hold.y - 30 });
  await expect.poll(async () => (await cardBox(page, a))!.x - was.x).toBeGreaterThan(60);
  await expectPlaces(page, a, on, 1, "the things followed the card on the page");

  // Deleted on the page: its things go too; Ctrl+Z brings all back.
  await expect.poll(() => page.evaluate(() => (window as any).editor.getSelectedShapes().map((s: any) => s.type))).toEqual(["boardkit-free-card"]);
  await page.keyboard.press("Delete");
  await expect.poll(async () => await cardBox(page, a)).toBeNull();
  await expect.poll(count).toBe(0);
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await cardBox(page, a))?.type).toBe("boardkit-free-card");
  await expect.poll(count).toBe(THINGS.length);
  await expectPlaces(page, a, on, 1, "the things are back on the card on the page");

  // The board gets bigger; the card is dropped into a list of it: it takes
  // the board's size, and its things go in with it, scaled the same.
  await park(page, 1.5);
  await page.evaluate(() => void (window as any).editor.selectNone());
  const target = await box(listEl(page, doing));
  await drag(page, await gripOf(page, a), { x: target.x + target.width / 2, y: target.y + target.height - 6 });
  await expect.poll(async () => (await order(page, id))[1]).toContain(a);
  await expect.poll(async () => (await cardBox(page, a))?.type).toBe("boardkit-card");
  await expect.poll(count).toBe(THINGS.length);
  await expectPlaces(page, a, on, 1.5, "the things went into the list with the card, scaled with it");
  for (const thing of THINGS) expect(await stuck(page, thing)).toBe(a);
});
