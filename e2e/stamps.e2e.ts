import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "./test";

import { whiteboardSaved, noCategory } from "./helpers";

/**
 * The quick tray of stamps (GT-121; src/stamps/StampsTray.tsx): Y opens it
 * at the mouse. The library: stamplibrary.e2e.ts. Fresh profile, 1600 × 1000.
 */

test.use({ viewport: { width: 1600, height: 1000 } });

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAI0lEQVR42mP8z8DwnwEJMDIwMDDgEmBEZsAkGJE1MKIrAAA0lgcDpPY0eQAAAABJRU5ErkJggg==";

/** A labelled rectangle, selected (set up). */
const labelledBox = (page: Page) =>
  page.evaluate(() => {
    const e = (window as any).editor;
    e.createShape({ id: "shape:tv", type: "geo", x: 300, y: 300, props: { w: 80, h: 40, richText: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "tv" }] }] } } });
    e.select("shape:tv");
  });

const tvCount = (page: Page) =>
  page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).filter((s) => s.type === "geo" && s.props.richText?.content?.[0]?.content?.[0]?.text === "tv").length);
const newestCenter = (page: Page) =>
  page.evaluate(() => {
    const e = (window as any).editor;
    const ids = e.getSelectedShapeIds();
    const b = e.getSelectionPageBounds();
    return { ids, x: b.midX, y: b.midY };
  });

const tray = (page: Page) => page.getByTestId("stamps-tray");
const stickers = (page: Page) => tray(page).getByTestId("stamp");

async function openTray(page: Page) {
  await page.getByTestId("tools.stamps").click();
  await expect(tray(page)).toBeVisible();
}

/** Y, with the pointer at this place of the page. */
async function openAt(page: Page, x: number, y: number) {
  await page.mouse.move(x, y, { steps: 3 });
  await page.keyboard.press("y");
  await expect(tray(page)).toBeVisible();
}
const row = (page: Page) => stickers(page).evaluateAll((els) => els.map((e) => e.getAttribute("data-stamp")));
/** Many stamps, straight into the store: copies of the one there, each with what `shelf` says of them. */
const manyStamps = (page: Page, n: number, shelf: unknown) =>
  page.evaluate(
    async ({ n, shelf }) => {
      const db: IDBDatabase = await new Promise((r) => { const o = indexedDB.open("gauntlet-stamps", 1); o.onsuccess = () => r(o.result); });
      const get = db.transaction("tray").objectStore("tray").get("stamps");
      const one = (await new Promise((r) => (get.onsuccess = () => r(get.result))) as any[])[0];
      const tx = db.transaction("tray", "readwrite");
      tx.objectStore("tray").put(Array.from({ length: n }, (_, i) => ({ ...one, id: `s${i}` })), "stamps");
      tx.objectStore("tray").put(shelf, "shelf");
      await new Promise((r) => (tx.oncomplete = r));
      db.close();
    },
    { n, shelf },
  );

/** A picture into the tray as a paste or a drop event (a test can't put a
    file on the real clipboard or drag one from the desktop). */
const pictureInto = (page: Page, how: "paste" | "drop") =>
  page.evaluate(
    async ({ b64, how }) => {
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const file = new File([bytes], "logo.png", { type: "image/png" });
      const dt = new DataTransfer();
      dt.items.add(file);
      const el = document.querySelector('[data-testid="stamps-tray"]')!;
      if (how === "paste") window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true }));
      else el.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true }));
    },
    { b64: PNG, how },
  );

test("add from the selection, a pasted and a dropped picture; a click puts one where the pointer was when the tray opened and closes it; a drag, where it is let go; the same on another page and after a reload", async ({ page }) => {
  await open(page);
  await labelledBox(page);
  await openTray(page);
  await expect(tray(page)).toContainText("Select something");
  await page.getByTestId("stamps-add-selection").click();
  await noCategory(page);
  await expect(stickers(page)).toHaveCount(1);

  // Paste (the pointer over the tray) and drop.
  await stickers(page).first().hover();
  await pictureInto(page, "paste");
  await noCategory(page);
  await expect(stickers(page)).toHaveCount(2);
  await pictureInto(page, "drop");
  await noCategory(page);
  await expect(stickers(page)).toHaveCount(3);
  // the newest is first; the box is the last
  await page.keyboard.press("Escape");
  await expect(tray(page)).toHaveCount(0);

  // Click: where the pointer was when the tray opened.
  await openAt(page, 800, 600);
  await stickers(page).last().click();
  await expect(tray(page)).toHaveCount(0);
  await expect.poll(() => tvCount(page)).toBe(2);
  let c = await newestCenter(page);
  expect(Math.abs(c.x - 800)).toBeLessThan(3);
  expect(Math.abs(c.y - 600)).toBeLessThan(3);
  // Drag: where it is let go, also where the tray was. The box was used last: it is first now.
  await openAt(page, 600, 500);
  const s0 = (await stickers(page).first().boundingBox())!;
  await page.mouse.move(s0.x + s0.width / 2, s0.y + s0.height / 2);
  await page.mouse.down();
  await page.mouse.move(500, 300, { steps: 8 });
  await page.mouse.move(700, 540, { steps: 8 });
  await page.mouse.up();
  await expect(tray(page)).toHaveCount(0);
  await expect.poll(() => tvCount(page)).toBe(3);
  c = await newestCenter(page);
  expect(Math.abs(c.x - 700)).toBeLessThan(3);
  expect(Math.abs(c.y - 540)).toBeLessThan(3);
  // A dropped picture's sticker puts a picture.
  await openAt(page, 1000, 700);
  await stickers(page).nth(1).click();
  await expect.poll(() => page.evaluate(() => ((window as any).editor.getCurrentPageShapes() as any[]).filter((s) => s.type === "image").length)).toBe(1);

  // Another page, and a reload: the same tray.
  await openTray(page);
  const ids = await row(page);
  expect(ids).toHaveLength(3);
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.createPage({ name: "Two" });
    e.setCurrentPage(e.getPages().at(-1).id);
  });
  await openTray(page);
  expect(await row(page)).toEqual(ids);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await openTray(page);
  await expect.poll(() => row(page)).toEqual(ids);
  // One click on the button closes the tray; so does a press elsewhere.
  await page.getByTestId("tools.stamps").click();
  await expect(tray(page)).toHaveCount(0);
  await openTray(page);
  await page.mouse.click(300, 700);
  await expect(tray(page)).toHaveCount(0);
});

test("GT-121: pinned first in the owner's order, then the last used; a category's chip changes the row, See all opens the library there; Shift + click keeps the tray open and moves no tile", async ({ page }) => {
  await open(page);
  await labelledBox(page);
  await openTray(page);
  await page.getByTestId("stamps-add-selection").click();
  await noCategory(page);
  const of = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`s${i}`, { ...(i < 12 && { category: "Logos" }), ...(i === 12 && { category: "Icons" }), ...(i === 5 && { used: 50 }), ...(i === 14 && { used: 40 }) }]));
  await manyStamps(page, 20, { categories: ["Logos", "Icons"], last: "", pins: ["s9", "s2"], of });
  await open(page);

  // eight tiles: Today, the two pinned, the two used, then the newest
  await openAt(page, 500, 400);
  await expect(tray(page).getByTestId("stamp-today")).toBeVisible();
  await expect.poll(() => row(page)).toEqual(["s9", "s2", "s5", "s14", "s19", "s18", "s17"]);
  const at = (await tray(page).boundingBox())!;
  expect(Math.abs(at.x - 500) + Math.abs(at.y - 400)).toBeLessThan(3);

  // Shift + click twice on the same tile: two stamps, neither hides the other, the tray and its tiles as they were
  const before = await tvCount(page);
  await stickers(page).nth(4).click({ modifiers: ["Shift"] });
  await stickers(page).nth(4).click({ modifiers: ["Shift"] });
  await expect.poll(() => tvCount(page)).toBe(before + 2);
  await expect(tray(page)).toBeVisible();
  expect(await row(page)).toEqual(["s9", "s2", "s5", "s14", "s19", "s18", "s17"]);
  const c = await newestCenter(page);
  expect(Math.abs(c.x - 524)).toBeLessThan(3);

  // chips: a category in the row, and back
  await expect(tray(page).getByTestId("stamps-category")).toHaveText(["Logos", "Icons", "Unsorted"]);
  await tray(page).getByRole("button", { name: "Icons" }).click();
  await expect.poll(() => row(page)).toEqual(["s12"]);
  await expect(tray(page).getByTestId("stamps-see-all")).toHaveCount(0);
  await tray(page).getByRole("button", { name: "Icons" }).click();
  await expect(stickers(page)).toHaveCount(7);
  await tray(page).getByRole("button", { name: "Unsorted" }).click();
  await expect(tray(page).getByTestId("stamps-see-all")).toHaveCount(0);
  await expect(stickers(page)).toHaveCount(7);
  await tray(page).getByRole("button", { name: "Logos" }).click();
  await expect.poll(() => row(page)).toEqual(["s0", "s1", "s2", "s3", "s4", "s5", "s6"]);
  await page.setViewportSize({ width: 1600, height: 420 });
  await tray(page).getByTestId("stamps-see-all").click();
  await expect(tray(page)).toHaveCount(0);
  // the library, at that category: its title is at the top of the list
  const [title, list] = await Promise.all([page.getByTestId("stamps-library").getByRole("heading", { name: "Logos" }).boundingBox(), page.getByTestId("library-list").boundingBox()]);
  expect(title!.y - list!.y).toBeLessThan(40);
  expect(title!.y).toBeGreaterThanOrEqual(list!.y);
  // the next opening: the one just used is first after the pinned
  await page.keyboard.press("Escape");
  await openTray(page);
  await expect.poll(async () => (await row(page)).slice(0, 3)).toEqual(["s9", "s2", "s19"]);
  // a click on a pinned one lands where the pointer was, and the tray is gone
  await page.keyboard.press("Escape");
  await openAt(page, 900, 300);
  await stickers(page).first().click();
  await expect(tray(page)).toHaveCount(0);
  await expect.poll(async () => Math.round((await newestCenter(page)).x)).toBe(900);
});

test("GT-121: near an edge, and in a small window, the whole tray is inside; nothing is cut or scrolls sideways", async ({ page }) => {
  await open(page);
  await labelledBox(page);
  await openTray(page);
  await page.getByTestId("stamps-add-selection").click();
  await noCategory(page);
  const names = ["Logos", "Icons", "A very long category name that goes on", "TV tags", "Teams", "Players"];
  await manyStamps(page, 30, { categories: names, last: "", pins: [], of: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`s${i}`, { category: names[i % 7] }])) });
  await open(page);
  for (const [w, h] of [[1600, 1000], [1000, 700], [420, 700]] as const) {
    await page.setViewportSize({ width: w, height: h });
    for (const [x, y] of [[w - 12, h / 2], [w / 2, h - 90], [w - 12, h - 90]] as const) {
      await openAt(page, x, y);
      await expect.poll(() => stickers(page).count()).toBeGreaterThan(1);
      const bad = await tray(page).evaluate((el) => {
        const r = el.getBoundingClientRect();
        const out: string[] = [];
        if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push(`tray ${r.left} ${r.top} ${r.right} ${r.bottom}`);
        for (const x of [el, ...el.querySelectorAll(".gs-tray-row, .gs-chips")]) if (x.scrollWidth > x.clientWidth) out.push(`${x.className} scrolls sideways`);
        for (const t of el.querySelectorAll(".gs-stamp, button")) {
          const b = t.getBoundingClientRect();
          if (b.left < r.left || b.right > r.right || b.top < r.top || b.bottom > r.bottom) out.push(`cut: ${t.textContent}`);
        }
        return out;
      });
      expect(bad, `${w} × ${h}, at ${x}, ${y}`).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(tray(page)).toHaveCount(0);
    }
  }
});

test("the tray is in the backup file and comes back with a restore into a fresh browser", async ({ page, browser, baseURL }) => {
  await open(page);
  await labelledBox(page);
  await openTray(page);
  await page.getByTestId("stamps-add-selection").click();
  await noCategory(page);
  await expect(stickers(page)).toHaveCount(1);
  await page.goto("/backup/");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a backup" }).click()]);
  const file = await readFile((await download.path())!, "utf-8");
  expect(file).toContain("gauntlet-stamps");

  const ctx = await browser.newContext({ baseURL, viewport: { width: 1600, height: 1000 } });
  const fresh = await ctx.newPage();
  await fresh.goto("/backup/");
  await fresh.getByLabel("Backup file").setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(file) });
  const dialog = fresh.getByRole("dialog", { name: "Replace what's here with this backup?" });
  await Promise.all([fresh.waitForEvent("download"), dialog.getByRole("button", { name: "Replace with this backup" }).click()]);
  await expect(fresh.getByRole("status")).toContainText("Restored");
  await open(fresh);
  await openTray(fresh);
  await expect(stickers(fresh)).toHaveCount(1);
  await fresh.mouse.move(700, 500, { steps: 2 });
  // The restored page has the original box; the sticker adds a copy.
  expect(await tvCount(fresh)).toBe(1);
  await stickers(fresh).first().click();
  await expect.poll(() => tvCount(fresh)).toBe(2);
  await ctx.close();
});

test("no slowdown with 50 stickers: opening the tray and zooming the page with it open, against an empty tray", async ({ page }) => {
  await open(page);
  await labelledBox(page);
  // 50 stickers (set up: one added, then copied in the tray's store).
  await openTray(page);
  await page.getByTestId("stamps-add-selection").click();
  await noCategory(page);
  await expect(stickers(page)).toHaveCount(1);

  const measure = async () => {
    await page.getByTestId("tools.stamps").click();
    await expect(tray(page)).toHaveCount(0);
    const t0 = Date.now();
    await page.getByTestId("tools.stamps").click();
    await expect(tray(page)).toBeVisible();
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const openMs = Date.now() - t0;
    await page.mouse.move(800, 500);
    const frames = await page.evaluate(async () => {
      const gaps: number[] = [];
      let last = performance.now();
      let on = true;
      const tick = (t: number) => {
        gaps.push(t - last);
        last = t;
        if (on) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      for (let i = 0; i < 20; i++) {
        (window as any).editor.zoomIn(undefined, { animation: { duration: 0 } });
        await new Promise((r) => setTimeout(r, 30));
        (window as any).editor.zoomOut(undefined, { animation: { duration: 0 } });
        await new Promise((r) => setTimeout(r, 30));
      }
      on = false;
      gaps.sort((a, b) => a - b);
      return { p95: gaps[Math.floor(gaps.length * 0.95)]!, longest: gaps.at(-1)! };
    });
    return { openMs, ...frames };
  };

  await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((r) => { const o = indexedDB.open("gauntlet-stamps", 1); o.onsuccess = () => r(o.result); });
    const tx = db.transaction("tray", "readwrite");
    tx.objectStore("tray").put([], "stamps");
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  });
  // Empty tray (re-read from storage).
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await labelledBox(page);
  await openTray(page);
  await expect(stickers(page)).toHaveCount(0);
  const empty = await measure();

  await page.getByTestId("stamps-add-selection").click();
  await noCategory(page);
  await expect(stickers(page)).toHaveCount(1);
  await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((r) => { const o = indexedDB.open("gauntlet-stamps", 1); o.onsuccess = () => r(o.result); });
    const get = db.transaction("tray").objectStore("tray").get("stamps");
    const one = (await new Promise((r) => (get.onsuccess = () => r(get.result))) as any[])[0];
    const fifty = Array.from({ length: 50 }, (_, i) => ({ ...one, id: `stamp-many-${i}` }));
    const tx = db.transaction("tray", "readwrite");
    tx.objectStore("tray").put(fifty, "stamps");
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  });
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await openTray(page);
  await expect(stickers(page)).toHaveCount(7);
  const many = await measure();
  console.log("stamps", JSON.stringify({ empty, many }));
  test.info().annotations.push({ type: "stamps", description: JSON.stringify({ empty, many }) });
  expect(many.openMs).toBeLessThan(Math.max(300, empty.openMs * 3));
  expect(many.p95).toBeLessThan(Math.max(34, empty.p95 * 1.5));
});

/** The text shapes on the page: their text and middle. */
const texts = (page: Page) =>
  page.evaluate(() => {
    const e = (window as any).editor;
    return (e.getCurrentPageShapes() as any[])
      .filter((s) => s.type === "text")
      .map((s) => {
        const b = e.getShapePageBounds(s.id);
        return { id: s.id as string, text: s.props.richText.content[0].content[0].text as string, x: b.midX as number, y: b.midY as number, selected: e.getSelectedShapeIds().includes(s.id) as boolean };
      });
  });

test("GT-3: Today drops today's date (São Paulo, d/m) as normal text by click or drag; it is editable, saved, one undo, and never changes by itself", async ({ page }) => {
  // 00:05 on 5 Nov in São Paulo (03:05 UTC): just after midnight there.
  await page.clock.setFixedTime(new Date("2026-11-05T03:05:00Z"));
  await open(page);
  await openTray(page);
  const today = tray(page).getByTestId("stamp-today");
  await expect(today).toContainText("5/11");
  // Shown with an empty tray too, before any sticker.
  await expect(stickers(page)).toHaveCount(0);

  // Click: where the pointer was when the tray opened, selected.
  await page.keyboard.press("Escape");
  await openAt(page, 600, 500);
  await today.click();
  await expect.poll(async () => (await texts(page)).length).toBe(1);
  const [one] = await texts(page);
  expect(one).toMatchObject({ text: "5/11", selected: true });
  const at = await page.evaluate(() => (window as any).editor.screenToPage({ x: 600, y: 500 }));
  expect(Math.abs(one!.x - at.x)).toBeLessThan(3);
  expect(Math.abs(one!.y - at.y)).toBeLessThan(3);

  // One undo takes it off; redo puts it back.
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await texts(page)).length).toBe(0);
  await page.keyboard.press("Control+Shift+z");
  await expect.poll(async () => (await texts(page)).length).toBe(1);

  // Drag: where it is let go.
  await openTray(page);
  const t = (await today.boundingBox())!;
  await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
  await page.mouse.down();
  await page.mouse.move(800, 600, { steps: 8 });
  await page.mouse.move(900, 650, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await texts(page)).length).toBe(2);
  const dropped = (await texts(page)).find((x) => x.id !== one!.id)!;
  const drop = await page.evaluate(() => (window as any).editor.screenToPage({ x: 900, y: 650 }));
  expect(dropped.text).toBe("5/11");
  expect(Math.abs(dropped.x - drop.x)).toBeLessThan(3);
  expect(Math.abs(dropped.y - drop.y)).toBeLessThan(3);

  // Editable like any text.
  // Enter right after the drop types in it (the keys reach the page, not the toolbar's Stamps button).
  await page.keyboard.press("Enter");
  await expect.poll(() => page.evaluate(() => (window as any).editor.getEditingShapeId())).toBe(dropped.id);
  await page.keyboard.press("Control+a");
  await page.keyboard.type("5/11 Lakers");
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await texts(page)).find((x) => x.id === dropped.id)?.text).toBe("5/11 Lakers");

  // A day later: the tray shows the new date once reopened; the texts on the page stay as they were, also after a reload.
  await page.clock.setFixedTime(new Date("2026-11-06T15:00:00Z"));
  await openTray(page);
  await expect(today).toContainText("6/11");
  await whiteboardSaved(page);
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect.poll(async () => (await texts(page)).map((x) => x.text).sort()).toEqual(["5/11", "5/11 Lakers"]);
});

test("GT-3: just before midnight in São Paulo it is still that day there (already the next day in UTC)", async ({ page }) => {
  // 23:55 on 4 Nov in São Paulo = 02:55 UTC on the 5th.
  await page.clock.setFixedTime(new Date("2026-11-05T02:55:00Z"));
  await open(page);
  await openTray(page);
  await tray(page).getByTestId("stamp-today").click();
  await expect.poll(async () => (await texts(page)).map((x) => x.text)).toEqual(["4/11"]);
});

test("GT-114: right-click a picture that is not selected: \"Add to stamps\" is first in the menu, and a click puts the picture in the tray; on a text it is there too", async ({ page }) => {
  await open(page);
  await page.evaluate((b64) => {
    const e = (window as any).editor;
    e.createAssets([{ id: "asset:pic", type: "image", typeName: "asset", props: { name: "logo.png", src: `data:image/png;base64,${b64}`, w: 8, h: 8, mimeType: "image/png", isAnimated: false }, meta: {} }]);
    e.createShape({ id: "shape:pic", type: "image", x: 300, y: 300, props: { assetId: "asset:pic", w: 200, h: 150 } });
    e.createShape({ id: "shape:words", type: "text", x: 700, y: 300, props: { richText: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Lakers" }] }] } } });
    e.selectNone();
  }, PNG);
  const menu = page.getByTestId("context-menu");
  const stamp = menu.getByRole("menuitem", { name: "Add to stamps" });

  await page.locator('[data-shape-id="shape:pic"]').click({ button: "right" });
  await expect(menu.getByRole("menuitem").first()).toHaveText("Add to stamps");
  await expect(stamp).toHaveCount(1);
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds())).toEqual(["shape:pic"]);
  await stamp.click();
  await noCategory(page);
  await openTray(page);
  await expect(stickers(page)).toHaveCount(1);
  await expect(stickers(page).locator("img")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.locator('[data-shape-id="shape:words"]').click({ button: "right" });
  await expect(stamp).toHaveCount(1);
  await stamp.click();
  await noCategory(page);
  await openTray(page);
  await expect(stickers(page)).toHaveCount(2);
  await page.keyboard.press("Escape");

  // nothing under the pointer: nothing to make a stamp of
  await page.mouse.click(900, 700, { button: "right" });
  await expect(menu).toBeVisible();
  await expect(stamp).toHaveCount(0);
});
