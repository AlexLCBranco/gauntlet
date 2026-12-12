import { expect, test, type Page } from "./test";

/**
 * GT-40: colour or style only the words picked in a text. Fresh, empty
 * browser profile per test; every text is made here.
 */

test.use({ viewport: { width: 1600, height: 1000 } });

const ed = <T, A = undefined>(page: Page, fn: (editor: any, arg: A) => T, arg?: A) =>
  page.evaluate(([src, a]) => new Function("e", "a", `const r = (${src})(e, a); return r === e ? undefined : r`)((window as any).editor, a), [fn.toString(), arg] as const) as Promise<T>;

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

const plain = (text: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });

/** A text box with `text` in the middle of the view; its id. */
const makeText = (page: Page, text: string, richText: unknown = plain(text)) =>
  ed(page, (e, a: { richText: unknown }) => {
    const c = e.getViewportPageBounds().center;
    const id = `shape:gt40-${Math.random().toString(36).slice(2)}`;
    e.createShape({ id, type: "text", x: c.x - 150, y: c.y, props: { richText: a.richText, autoSize: true } });
    return id;
  }, { richText });

/** The pieces of a text: each run of words and its marks. */
const runs = (page: Page, id: string) =>
  ed(page, (e, id: string) => (e.getShape(id).props.richText.content[0].content as any[]).map((n) => ({ text: n.text as string, marks: (n.marks ?? [])  .map((m: any) => (m.attrs?.color ? `${m.type}:${m.attrs.color}` : m.type)).sort() as string[] })), id);

/** Starts typing in the text and picks its first `words` words with the keyboard. */
async function pickWords(page: Page, id: string, words: number) {
  const box = (await page.locator(`[data-shape-id="${id}"]`).boundingBox())!;
  await page.mouse.dblclick(box.x + 10, box.y + box.height / 2);
  await expect.poll(() => ed(page, (e) => e.getEditingShapeId())).toBe(id);
  // the keys go to the text only once its editor has the focus (a busy machine can be slow)
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest(".ProseMirror"))).toBe(true);
  const want = (await ed(page, (e, id: string) => e.getShape(id).props.richText.content[0].content.map((n: any) => n.text).join(""), id))
    .split(" ")
    .slice(0, words)
    .join(" ");
  const picked = () =>
    ed(page, (e) => {
      const t = e.getRichTextEditor();
      const { from, to } = t.state.selection;
      return t.state.doc.textBetween(from, to).trim();
    });
  // the words are picked as a drag over them would (keys and drags race a busy machine)
  await ed(page, (e, n: number) => void e.getRichTextEditor().commands.setTextSelection({ from: 1, to: 1 + n }), want.length + 1);
  await expect.poll(picked).toBe(want);
}

async function colourRed(page: Page) {
  await page.getByTestId("rich-text.colour").click();
  await page.getByTestId("Colour-red").click();
}

const RED_RUNS = [
  { text: "one two ", marks: ["textColor:red"] },
  { text: "three four", marks: [] },
];

test("colour two words of a text box: only they change, and stay after a reload", async ({ page }) => {
  await open(page);
  const id = await makeText(page, "one two three four");
  await pickWords(page, id, 2);
  const bar = page.locator(".gk-text-bar");
  await expect(bar).toBeVisible();
  // tldraw's own buttons are still there, with underline, strikethrough and colour
  for (const b of ["bold", "italic", "highlight", "link", "underline", "strike", "colour"]) await expect(bar.getByTestId(`rich-text.${b}`)).toBeVisible();
  await colourRed(page);
  await expect.poll(() => runs(page, id)).toEqual(RED_RUNS);
  // drawn red (the whiteboard's red in dark mode), the rest in the text's own colour
  const shown = () =>
    page.evaluate((id) => {
      const el = document.querySelector(`[data-shape-id="${id}"] .tl-rich-text`)!;
      const span = el.querySelector("[data-text-color]") as HTMLElement | null;
      return { red: span && getComputedStyle(span).color, rest: getComputedStyle(el).color, words: span?.textContent };
    }, id);
  const want = await ed(page, (e) => {
    const c = document.createElement("span");
    c.style.color = e.getCurrentTheme().colors[e.getColorMode()].red.solid;
    document.body.append(c);
    const v = getComputedStyle(c).color;
    c.remove();
    return v;
  });
  await page.keyboard.press("Escape");
  await expect.poll(shown).toEqual({ red: want, rest: expect.not.stringMatching(want), words: "one two " });

  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect.poll(() => runs(page, id)).toEqual(RED_RUNS);
  await expect.poll(shown).toEqual({ red: want, rest: expect.not.stringMatching(want), words: "one two " });
});

test("underline, strikethrough, no colour, and a link on picked words", async ({ page }) => {
  await open(page);
  const id = await makeText(page, "one two three");
  await pickWords(page, id, 1);
  await page.getByTestId("rich-text.underline").click();
  await page.getByTestId("rich-text.strike").click();
  await expect.poll(() => runs(page, id)).toEqual([
    { text: "one ", marks: ["strike", "underline"] },
    { text: "two three", marks: [] },
  ]);
  await colourRed(page);
  await expect.poll(async () => (await runs(page, id))[0]!.marks).toContain("textColor:red");
  await page.getByTestId("rich-text.colour").click();
  await page.getByTestId("text-colour-none").click();
  await expect.poll(async () => (await runs(page, id))[0]!.marks).toEqual(["strike", "underline"]);
  // a link: only http and https, typed in the bar's field
  await page.getByTestId("rich-text.link").click();
  const field = page.getByTestId("text-link-field");
  await field.fill("javascript:alert(1)");
  await field.press("Enter");
  await expect(page.locator(".gk-text-bar-error")).toHaveText("Only http and https links are allowed.");
  await field.fill("example.com");
  await field.press("Enter");
  await expect
    .poll(() => ed(page, (e, id: string) => e.getShape(id).props.richText.content[0].content[0].marks.find((m: any) => m.type === "link")?.attrs.href, id))
    .toBe("https://example.com/");
});

test("one undo takes back one change, copy / paste and duplicate keep the colours", async ({ page }) => {
  await open(page);
  const id = await makeText(page, "one two three four");
  await pickWords(page, id, 2);
  await colourRed(page);
  await page.getByTestId("rich-text.bold").click();
  await expect.poll(async () => (await runs(page, id))[0]!.marks).toEqual(["bold", "textColor:red"]);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+z");
  await expect.poll(() => runs(page, id)).toEqual(RED_RUNS);
  await page.keyboard.press("Control+z");
  await expect.poll(() => runs(page, id)).toEqual([{ text: "one two three four", marks: [] }]);
  await page.keyboard.press("Control+Shift+z");
  await expect.poll(() => runs(page, id)).toEqual(RED_RUNS);

  // copy / paste
  await ed(page, (e, id: string) => void e.select(id), id);
  // tldraw's own copy and paste, through text as the clipboard holds it (the
  // system clipboard is shared by the test browsers running side by side)
  const before = await ed(page, (e) => e.getCurrentPageShapeIds().size);
  await ed(page, (e) => {
    const copied = JSON.stringify(e.getContentFromCurrentPage(e.getSelectedShapeIds()));
    e.putContentOntoCurrentPage(JSON.parse(copied), { select: true });
  });
  await expect.poll(() => ed(page, (e) => e.getCurrentPageShapeIds().size)).toBe(before + 1);
  const pasted = await ed(page, (e) => e.getSelectedShapeIds()[0]);
  expect(pasted).not.toBe(id);
  await expect.poll(() => runs(page, pasted)).toEqual(RED_RUNS);
  // duplicate
  await page.keyboard.press("Control+d");
  await expect.poll(() => ed(page, (e) => e.getCurrentPageShapeIds().size)).toBe(before + 2);
  const dup = await ed(page, (e) => e.getSelectedShapeIds()[0]);
  await expect.poll(() => runs(page, dup)).toEqual(RED_RUNS);
});

test("the PNG export draws the coloured words, and a text from before opens unchanged", async ({ page }) => {
  await open(page);
  // a text from before GT-40 (no colour) and one whose saved colour is not one we know
  const old = await makeText(page, "plain old text");
  const odd = await makeText(page, "odd", { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "odd", marks: [{ type: "textColor", attrs: { color: "url(x)" } }] }] }] });
  await expect(page.locator(`[data-shape-id="${old}"] .tl-rich-text`)).toHaveText("plain old text");
  await expect(page.locator(`[data-shape-id="${odd}"] .tl-rich-text`)).toHaveText("odd");
  await expect(page.locator(`[data-shape-id="${odd}"] [style*="url"]`)).toHaveCount(0);
  await ed(page, (e, ids: string[]) => void e.deleteShapes(ids), [old, odd]);

  const id = await makeText(page, "WWWW MMMM");
  await ed(page, (e, id: string) => void e.updateShape({ id, type: "text", props: { size: "xl" } }), id);
  const redPixels = (richRed: boolean) =>
    ed(page, async (e, a: { id: string; richRed: boolean }) => {
      const { blob } = await e.toImage([a.id], { format: "png", background: false, scale: 1 });
      const img = await createImageBitmap(blob);
      const c = new OffscreenCanvas(img.width, img.height);
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, img.width, img.height).data;
      let red = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3]! > 200 && d[i]! > 160 && d[i + 1]! < 110 && d[i + 2]! < 110) red++;
      return red;
    }, { id, richRed });
  expect(await redPixels(false)).toBe(0);
  await pickWords(page, id, 1);
  await colourRed(page);
  await page.keyboard.press("Escape");
  await expect.poll(() => redPixels(true)).toBeGreaterThan(50);
});
