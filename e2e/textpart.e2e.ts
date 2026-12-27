import { expect, test, type Page } from "./test";

import { whiteboardSaved } from "./helpers";

/**
 * GT-129: some lines of a text box picked while typing in it: the small
 * bar's colour and the style panel's colour and font size change only those
 * lines. Before, the panel changed the whole box. Fresh profile; every text
 * is made here.
 */

test.use({ viewport: { width: 1900, height: 870 } });

const LINES = ["Lakers ml", "Celtics under 220", "Spurs +4", "Heat over 210", "Knicks ml", "Bulls +7", "Suns ml", "Nets under 215", "Magic +3", "Kings ml"];
const doc = (lines: string[]) => ({ type: "doc", content: lines.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })) });
const ID = "shape:tp";

async function open(page: Page, shape: object) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate((shape) => {
    const e = (window as any).editor;
    e.setCamera({ x: 0, y: 0, z: 1 });
    e.createShape(shape);
  }, shape);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
}

const read = (page: Page) =>
  page.evaluate((id) => {
    const e = (window as any).editor;
    const s = e.getShape(id);
    const marks = (line: any) => Object.assign({}, ...(line.content ?? []).flatMap((n: any) => (n.marks ?? []).map((m: any) => (m.type === "textColor" ? { color: m.attrs.color } : m.type === "textSize" ? { size: m.attrs.ratio } : { [m.type]: true }))));
    return { color: s.props.color as string, meta: s.meta, lines: s.props.richText.content.map(marks) as { color?: string; size?: number }[], h: e.getShapePageBounds(id).h as number };
  }, ID);
const colors = async (page: Page) => (await read(page)).lines.map((l) => l.color ?? "-");
const sizes = async (page: Page) => (await read(page)).lines.map((l) => l.size ?? "-");
/** Ten lines, lines 3 to 5 with `v`. */
const three = <T,>(v: T) => LINES.map((_, i) => (i >= 2 && i <= 4 ? v : "-"));

const picked = (page: Page) =>
  page.evaluate(() => {
    const t = (window as any).editor.getRichTextEditor();
    return t ? (t.state.doc.textBetween(t.state.selection.from, t.state.selection.to, "|") as string) : null;
  });

/** Types in the ten-line box and picks lines 3 to 5. */
async function pickThree(page: Page, how: "drag" | "keys") {
  const b = (await page.locator(`[data-shape-id="${ID}"]`).boundingBox())!;
  const y = (line: number) => b.y + (b.height * (line + 0.5)) / LINES.length;
  await page.mouse.dblclick(b.x + 20, y(6));
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest(".ProseMirror"))).toBe(true);
  // tldraw picks all of the text a moment after the focus: a click before that is undone
  await expect(async () => {
    await page.mouse.click(b.x + 2, y(2));
    await page.waitForTimeout(100);
    expect(await picked(page)).toBe("");
  }).toPass({ intervals: [700], timeout: 10_000 });
  if (how === "keys") {
    await page.keyboard.press("Home");
    await page.keyboard.press("Shift+ArrowDown");
    await page.keyboard.press("Shift+ArrowDown");
    await page.keyboard.press("Shift+End");
  } else {
    await page.waitForTimeout(500); // not a double click with the one above
    await page.mouse.move(b.x + 1, y(2));
    await page.mouse.down();
    await page.mouse.move(b.x + b.width - 2, y(4), { steps: 12 });
    await page.mouse.up();
  }
  await expect.poll(() => picked(page)).toBe(LINES.slice(2, 5).join("|"));
}

const tenLines = { id: ID, type: "text", x: 800, y: 200, props: { color: "yellow", size: "m", richText: doc(LINES) } };

for (const how of ["drag", "keys"] as const) {
  test(`three lines of ten picked (${how}): the bar and the style panel colour only them; a reload keeps it; one undo`, async ({ page }) => {
    await open(page, tenLines);
    await pickThree(page, how);
    await expect(page.locator(".gk-text-bar")).toHaveAttribute("data-visible", "true");
    await page.getByTestId("rich-text.colour").click();
    await page.getByTestId("Colour-red").click();
    await expect.poll(() => colors(page)).toEqual(three("red"));

    // the panel says whose colour it is, shows it, and changes only that
    const panel = page.getByTestId("style-panel");
    await expect(panel.getByText("Colour of the picked words")).toBeVisible();
    await expect(page.getByTestId("stroke-red")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("stroke-blue").click();
    await expect.poll(() => colors(page)).toEqual(three("blue"));
    await expect(page.getByTestId("stroke-blue")).toHaveAttribute("aria-pressed", "true");
    expect((await read(page)).color).toBe("yellow");
    expect(await picked(page)).toBe(LINES.slice(2, 5).join("|")); // still picked

    // out of the text: one undo takes back the last colour only
    await page.keyboard.press("Escape");
    await expect(panel.getByText("Colour of the picked words")).toHaveCount(0);
    await expect(page.getByTestId("stroke-yellow")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Control+z");
    await expect.poll(() => colors(page)).toEqual(three("red"));
    await page.keyboard.press("Control+Shift+z");
    await expect.poll(() => colors(page)).toEqual(three("blue"));

    await whiteboardSaved(page);
    await page.reload();
    await page.waitForFunction(() => "editor" in window);
    await expect.poll(() => colors(page)).toEqual(three("blue"));
    expect((await read(page)).color).toBe("yellow");
  });
}

test("the style panel's font size on three picked lines: only they grow, the box fits them, and a corner drag scales both", async ({ page }) => {
  await open(page, tenLines);
  const before = await read(page);
  await pickThree(page, "drag");
  const panel = page.getByTestId("style-panel");
  await expect(panel.getByText("Size of the picked words · 24 px")).toBeVisible();
  await page.getByTestId("font-l").click();
  await expect.poll(() => sizes(page)).toEqual(three(1.5));
  await expect(panel.getByText("Size of the picked words · 36 px")).toBeVisible();
  await expect(page.getByTestId("font-l")).toHaveAttribute("aria-pressed", "true");
  const after = await read(page);
  expect(after.meta).toEqual(before.meta);
  expect(after.h).toBeGreaterThan(before.h + 30);
  /** The font sizes the ten lines are drawn with, and whether they fit in the box. */
  const drawn = () =>
    page.evaluate((id) => {
      const el = document.querySelector(`[data-shape-id="${id}"]`)!;
      const ps = [...el.querySelectorAll(".tl-rich-text p")] as HTMLElement[];
      const box = el.getBoundingClientRect();
      return {
        px: ps.map((p) => Math.round(parseFloat(getComputedStyle(p.querySelector("[data-text-size]") ?? p).fontSize))),
        over: Math.max(...ps.map((p) => p.getBoundingClientRect().bottom)) - box.bottom,
      };
    }, ID);
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await drawn()).px).toEqual(LINES.map((_, i) => (i >= 2 && i <= 4 ? 36 : 24)));
  expect((await drawn()).over).toBeLessThan(1.5);
  await expect(panel.getByText("Font size · 24 px")).toBeVisible();

  // the whole box half as large again... the larger lines stay 1.5 times the others
  await page.evaluate((id) => void (window as any).editor.resizeShape(id, { x: 0.5, y: 0.5 }, { dragHandle: "bottom_right" }), ID);
  await expect.poll(async () => (await drawn()).px).toEqual(LINES.map((_, i) => (i >= 2 && i <= 4 ? 18 : 12)));
  await page.keyboard.press("Control+z");
  await expect.poll(() => sizes(page)).toEqual(LINES.map(() => "-"));
});

test("with every word picked, or none, the panel changes the whole box as before", async ({ page }) => {
  await open(page, tenLines);
  await pickThree(page, "drag");
  await page.keyboard.press("Control+a");
  await expect.poll(() => picked(page)).toBe(LINES.join("|"));
  await expect(page.getByTestId("style-panel").getByText("Colour of the picked words")).toHaveCount(0);
  await page.getByTestId("stroke-green").click();
  await expect.poll(async () => (await read(page)).color).toBe("green");
  expect(await colors(page)).toEqual(LINES.map(() => "-"));
});

test("in a box's label the picked words' colour is the panel's text colour; the outline keeps its own", async ({ page }) => {
  await open(page, { id: ID, type: "geo", x: 800, y: 300, props: { w: 300, h: 160, color: "yellow", richText: doc(["Lakers ml", "Spurs +4"]) } });
  await page.evaluate((id) => {
    const e = (window as any).editor;
    e.select(id);
    e.setEditingShape(id);
    e.setCurrentTool("select.editing_shape", { target: "shape", shape: e.getShape(id) });
  }, ID);
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest(".ProseMirror"))).toBe(true);
  await page.waitForTimeout(300);
  await page.evaluate(() => void (window as any).editor.getRichTextEditor().commands.setTextSelection({ from: 1, to: 10 }));
  await expect.poll(() => picked(page)).toBe("Lakers ml");
  await page.getByTestId("text-red").click();
  await expect.poll(() => colors(page)).toEqual(["red", "-"]);
  expect((await read(page)).color).toBe("yellow");
  await page.getByTestId("stroke-blue").click();
  await expect.poll(async () => (await read(page)).color).toBe("blue");
  expect(await colors(page)).toEqual(["red", "-"]);
});
