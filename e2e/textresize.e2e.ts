import { expect, test, type Page } from "./test";

/**
 * GT-128: resizing a text box is the same in a page's corner as in its
 * middle. The side or corner across from the dragged handle stays where it
 * is on every step of the drag, the font size changes only from a corner,
 * and the box never leaves the page (src/style/shapeUtils.ts, TextUtil).
 * Before, the font change also re-centred the box, which made it creep
 * along the page's edge. Fresh profile; every text is made here.
 */

const VIEW = { width: 1900, height: 870 };
test.use({ viewport: VIEW });

const LINES = ["Lakers moneyline tonight at home", "Celtics under 220", "Spurs +4 first half"];
const richText = { type: "doc", content: LINES.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })) };

/** How far across and down the box each handle is. */
const HANDLES = { left: [0, 0.5], right: [1, 0.5], top_left: [0, 0], top_right: [1, 0], bottom_left: [0, 1], bottom_right: [1, 1] } as const;
const PLACES = { middle: [0.5, 0.5], "top left": [0, 0], "top right": [1, 0], "bottom left": [0, 1], "bottom right": [1, 1] } as const;
/** A wrapped box, and one as wide as its text (its lines at the right: the re-centring moved that one sideways too). */
const KINDS = { wrapped: { autoSize: false, w: 300 }, "as wide as its text": { autoSize: true, textAlign: "end" } } as const;

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.evaluate(() => void (window as any).editor.setCamera({ x: 0, y: 0, z: 1 }));
}

/** The one text on the page, its box `fx`, `fy` of the way across the page. */
async function put(page: Page, props: object, [fx, fy]: readonly [number, number], rotation = 0) {
  await page.evaluate(
    ({ props, richText, fx, fy, rotation, V }) => {
      const e = (window as any).editor;
      e.deleteShapes(e.getCurrentPageShapes().map((s: any) => s.id));
      e.createShape({ id: "shape:tr", type: "text", x: 600, y: 300, rotation, props: { richText, size: "m", color: "yellow", ...props } });
      const b = e.getShapePageBounds("shape:tr");
      if (!rotation) e.updateShape({ id: "shape:tr", type: "text", x: (V.width - b.w) * fx, y: (V.height - b.h) * fy });
      e.select("shape:tr");
    },
    { props, richText, fx, fy, rotation, V: VIEW },
  );
}

const read = (page: Page) =>
  page.evaluate(() => {
    const e = (window as any).editor;
    const s = e.getShape("shape:tr");
    const b = e.getShapePageBounds("shape:tr");
    const g = e.getShapeGeometry("shape:tr").bounds;
    const at = e.getShapePageTransform("shape:tr").applyToPoint({ x: 0, y: 0 });
    return { l: b.x, t: b.y, r: b.maxX, b: b.maxY, px: (s.meta.fontPx ?? 24) as number, w: g.w as number, corner: { x: at.x as number, y: at.y as number } };
  });

/** tldraw applies pointer moves on its tick. */
const landed = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

for (const [kind, props] of Object.entries(KINDS)) {
  test(`a text box (${kind}) resizes from every handle in the page's middle and corners: the far side stays`, async ({ page }) => {
    await open(page);
    await put(page, props, [0.5, 0.5]);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300); // measured again once the font is there
    for (const [place, at] of Object.entries(PLACES))
      for (const [handle, [fx, fy]] of Object.entries(HANDLES)) {
        await put(page, props, at);
        await landed(page);
        const a = await read(page);
        const side = fy === 0.5;
        const name = `${place}, ${handle}`;
        // 3 px inside the border: at the page's edge the outer half of the grab zone is off screen
        const x = a.l + (a.r - a.l) * fx + (fx ? -3 : 3);
        const y = a.t + (a.b - a.t) * fy + (side ? 0 : fy ? -3 : 3);
        await page.mouse.move(x, y);
        await page.mouse.down();
        const still = async (step: string) => {
          await landed(page);
          const n = await read(page);
          expect(Math.abs(fx ? n.l - a.l : n.r - a.r), `${name}, ${step}: the far side`).toBeLessThan(0.1);
          expect(Math.abs(side || fy ? n.t - a.t : n.b - a.b), `${name}, ${step}: the top or bottom across`).toBeLessThan(0.1);
          expect(Math.min(n.l, n.t, VIEW.width - n.r, VIEW.height - n.b), `${name}, ${step}: on the page`).toBeGreaterThan(-0.1);
          if (side) expect(n.px, `${name}, ${step}: the font size`).toBe(24);
          return n;
        };
        // out (against the page's edge where the box touches it), then in
        for (const out of [30, 60, 100, 40, -50, -100]) {
          const n = await (async () => {
            await page.mouse.move(x + (fx ? out : -out), y + (side ? 0 : (fy ? out : -out) * 0.4));
            return still(`${out} px out`);
          })();
          if (out === 100) {
            const touches = (fx ? at[0] === 1 : at[0] === 0) || (!side && (fy ? at[1] === 1 : at[1] === 0));
            if (touches) expect(Math.abs(n.r - n.l - (a.r - a.l)), `${name}: stopped at the edge`).toBeLessThan(1.5);
            else expect(n.r - n.l, `${name}: wider`).toBeGreaterThan(a.r - a.l + 80);
          }
          if (out === -100 && !side) expect(n.px, `${name}: smaller letters`).toBeLessThan(20);
          // (narrower makes it taller: at the page's bottom there is no room for that)
          if (out === -100 && side && at[1] !== 1) expect(n.r - n.l, `${name}: narrower`).toBeLessThan(a.r - a.l - 80);
        }
        await page.mouse.up();
        await still("let go");
      }
  });
}

test("a turned text box keeps its far corner too", async ({ page }) => {
  await open(page);
  await put(page, KINDS["as wide as its text"], [0.5, 0.5], 0.5);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const a = await read(page);
  const grab = await page.evaluate(() => {
    const e = (window as any).editor;
    const g = e.getShapeGeometry("shape:tr").bounds;
    const p = e.getShapePageTransform("shape:tr").applyToPoint({ x: g.maxX, y: g.maxY });
    return { x: p.x as number, y: p.y as number };
  });
  await page.mouse.move(grab.x, grab.y);
  await page.mouse.down();
  for (const d of [20, 60, 110]) {
    await page.mouse.move(grab.x + d * Math.cos(0.5), grab.y + d * Math.sin(0.5));
    await landed(page);
    const n = await read(page);
    expect(Math.hypot(n.corner.x - a.corner.x, n.corner.y - a.corner.y)).toBeLessThan(0.1);
  }
  await page.mouse.up();
  expect((await read(page)).px).toBeGreaterThan(28);
});
