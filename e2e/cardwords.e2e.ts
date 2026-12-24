import { expect, test, type BrowserContext, type Locator, type Page } from "./test";

import { box, openBoardList, seedBoard } from "./helpers";

/**
 * GT-52: colour or style only the words selected in a board's card or list
 * title, and in a card free on the page. BoardKit's own bar (BD-10/BD-11)
 * shows over the selected words, with the whiteboard's colours first. The
 * board is BoardKit's first-visit board, made fresh per test.
 */

test.use({ viewport: { width: 1600, height: 1000 } });

type Seg = string | [string, { c?: string; b?: number }];
type Rec = { board: { cards: Record<string, { title: string; titleFmt?: Seg[] }>; lists: Record<string, { title: string; titleFmt?: Seg[] }>; listOrder: string[]; cardOrder: Record<string, string[]> } };
type Shape = { id: string; type: string; props: { card?: { id: string; title: string; titleFmt?: Seg[] }; scale?: number; w: number; h: number } };

const record = (page: Page, id: string) => page.evaluate((id) => JSON.parse(localStorage.getItem(`boardkit:board:${id}`)!), id) as Promise<Rec>;
const shapes = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes()) as Promise<Shape[]>;
const freeCards = async (page: Page) => (await shapes(page)).filter((s) => s.type === "boardkit-free-card");
const cardEl = (page: Page, cardId: string) => page.locator(`[data-boardkit-board] article[data-card-id="${cardId}"]`);
const listEl = (page: Page, listId: string) => page.locator(`[data-boardkit-board] section[data-list-id="${listId}"]`);
const freeEl = (page: Page, shapeId: string) => page.locator(`[id="${shapeId}"] [data-testid="free-card"]`);
const bar = (page: Page) => page.getByRole("toolbar", { name: "Style the selected words" });
const SETTLE = 700;
const frames = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(null)))));

async function openWhiteboard(page: Page, context: BrowserContext) {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

/** Puts board `id` on the page at half size, nothing picked. */
async function placeBoard(page: Page, id: string) {
  await openBoardList(page);
  await page.getByTestId("board-picker").locator(`[data-board="${id}"]`).click();
  const rec = await record(page, id);
  const shown = rec.board.listOrder.flatMap((l) => rec.board.cardOrder[l]);
  await expect.poll(async () => (await shapes(page)).filter((s) => s.type === "boardkit-card").length).toBe(shown.length);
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

/** Selects the first `n` letters of the field being typed in, as a drag over them would. */
async function selectFirst(page: Page, field: Locator, n: number) {
  await expect(field).toBeFocused();
  await field.evaluate((el, n) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const first = walker.nextNode()!;
    const range = document.createRange();
    range.setStart(first, 0);
    range.setEnd(first, Math.min(n, first.textContent!.length));
    const sel = document.getSelection()!;
    sel.removeAllRanges();
    sel.addRange(range);
  }, n);
  await expect(bar(page)).toBeVisible();
}

/** The bar's first colour: the whiteboard's own (tldraw's "black" as drawn now). */
async function pickFirstColour(page: Page) {
  const swatch = bar(page).locator("[data-style-color]").first();
  const color = (await swatch.getAttribute("data-style-color"))!;
  await swatch.click();
  return color;
}

/** The whiteboard's red, as the bar shows it (the 12th of tldraw's 13 colours). */
async function pickRed(page: Page) {
  const swatch = bar(page).locator("[data-style-color]").nth(11);
  const color = (await swatch.getAttribute("data-style-color"))!;
  await swatch.click();
  return color;
}

const styledOf = (fmt: Seg[] | undefined) => (fmt ?? []).filter((s): s is [string, { c?: string; b?: number }] => Array.isArray(s));

test("a board's card and list title: selected words get the whiteboard's colour and bold, kept after a reload; an old board opens unchanged", async ({ page, context }) => {
  const id = await seedBoard(context);
  await openWhiteboard(page, context);
  const rec = await placeBoard(page, id);
  const [l1] = rec.board.listOrder;
  const c1 = rec.board.cardOrder[l1][0];
  // a board from before GT-52 (no styled words) shows its titles as they were
  await expect(cardEl(page, c1)).toContainText(rec.board.cards[c1].title);
  await expect(page.locator("[data-boardkit-board] [data-c]")).toHaveCount(0);

  // the bar's colours are the whiteboard's: tldraw's 13 then the 8 dark ones
  const b = await box(cardEl(page, c1));
  await page.mouse.dblclick(b.x + b.width / 2, b.y + b.height / 2);
  const field = cardEl(page, c1).getByRole("textbox", { name: "Card title" });
  await page.keyboard.type("Red words here");
  await selectFirst(page, field, 3);
  await expect(bar(page).locator("[data-style-color]")).toHaveCount(21);
  await expect(bar(page).locator('[data-style-color="#8a1c1c"]')).toHaveCount(1);
  const red = await pickRed(page);
  await expect(field.locator(`[data-c="${red}"]`)).toHaveText("Red");
  await selectFirst(page, field, 3);
  await bar(page).getByRole("button", { name: "Bold" }).click();
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await record(page, id)).board.cards[c1].titleFmt ?? null).not.toBeNull();
  let fmt = (await record(page, id)).board.cards[c1].titleFmt;
  expect(styledOf(fmt)).toEqual([["Red", { c: red, b: 1 }]]);
  expect((await record(page, id)).board.cards[c1].title).toBe("Red words here");

  // a list's title the same way
  await page.waitForTimeout(SETTLE);
  await listEl(page, l1).locator("[data-list-header] h2").getByRole("button", { name: "List title", exact: true }).click();
  const listField = page.getByRole("textbox", { name: "List title" });
  await page.keyboard.type("Blue list");
  await selectFirst(page, listField, 4);
  const first = await pickFirstColour(page);
  await page.keyboard.press("Enter");
  await expect.poll(async () => styledOf((await record(page, id)).board.lists[l1].titleFmt)).toEqual([["Blue", { c: first }]]);
  await page.keyboard.press("Escape");

  // after a reload both are still styled on the whiteboard
  await page.waitForTimeout(SETTLE);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(cardEl(page, c1).locator(`[data-c="${red}"]`)).toHaveText("Red");
  await expect(listEl(page, l1).locator(`[data-list-header] [data-c="${first}"]`)).toHaveText("Blue");
  fmt = (await record(page, id)).board.cards[c1].titleFmt;
  expect(styledOf(fmt)).toEqual([["Red", { c: red, b: 1 }]]);
});

test("a card free on the page: selected words get a colour, one undo per change, a copy keeps it, and the PNG export draws it", async ({ page, context }) => {
  const id = await seedBoard(context);
  await openWhiteboard(page, context);
  const rec = await placeBoard(page, id);
  const [l1] = rec.board.listOrder;
  const c1 = rec.board.cardOrder[l1][0];
  // the card off the board, onto the empty page under it
  const from = await box(cardEl(page, c1));
  const bottoms = await page.locator(".tl-html-container .gb-scaled").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().bottom));
  const spot = { x: 420, y: Math.max(...bottoms) + 140 };
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(from.x + from.width / 2 + ((spot.x - from.x - from.width / 2) * i) / 10, from.y + from.height / 2 + ((spot.y - from.y - from.height / 2) * i) / 10);
  await page.mouse.up();
  await expect.poll(async () => (await freeCards(page)).length).toBe(1);
  const free = (await freeCards(page))[0];
  const before = free.props.card!.title;

  await page.waitForTimeout(SETTLE);
  const fb = await box(freeEl(page, free.id).locator("article"));
  await page.mouse.dblclick(fb.x + fb.width / 2, fb.y + fb.height / 2);
  const field = page.getByTestId("free-card-field").getByRole("textbox", { name: "Card text" });
  await expect(field).toBeFocused();
  await page.keyboard.type("WWWW MMMM on the page");
  await selectFirst(page, field, 9);
  const red = await pickRed(page);
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("free-card-field")).toHaveCount(0);
  await expect.poll(async () => styledOf((await freeCards(page))[0].props.card!.titleFmt)).toEqual([["WWWW MMMM", { c: red }]]);
  await expect(freeEl(page, free.id).locator(`[data-c="${red}"]`)).toHaveText("WWWW MMMM");

  // the PNG export draws the red words
  const redPixels = () =>
    page.evaluate(async (id) => {
      const e = (window as any).editor;
      const { blob } = await e.toImage([id], { format: "png", background: false, scale: 2 });
      const img = await createImageBitmap(blob);
      const c = new OffscreenCanvas(img.width, img.height);
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, img.width, img.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3]! > 200 && d[i]! > 160 && d[i + 1]! < 110 && d[i + 2]! < 110) n++;
      return n;
    }, free.id);
  await expect.poll(redPixels).toBeGreaterThan(30);

  // a copy (Ctrl+D) keeps the coloured words
  await page.waitForTimeout(SETTLE);
  await page.evaluate((id) => void (window as any).editor.select(id), free.id);
  await page.keyboard.press("Control+d");
  await expect.poll(async () => (await freeCards(page)).length).toBe(2);
  const copies = await freeCards(page);
  for (const c of copies) expect(styledOf(c.props.card!.titleFmt)).toEqual([["WWWW MMMM", { c: red }]]);
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await freeCards(page)).length).toBe(1);

  // one Ctrl+Z takes the typing and colour back, as one change
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await freeCards(page))[0].props.card!.title).toBe(before);
  expect((await freeCards(page))[0].props.card!.titleFmt).toBeUndefined();
  await page.keyboard.press("Control+y");
  await expect.poll(async () => styledOf((await freeCards(page))[0].props.card!.titleFmt)).toEqual([["WWWW MMMM", { c: red }]]);

  // kept after a reload
  await page.waitForTimeout(SETTLE);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(freeEl(page, free.id).locator(`[data-c="${red}"]`)).toHaveText("WWWW MMMM");
});
