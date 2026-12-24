import { readFile } from "node:fs/promises";

import { expect, test, type Locator, type Page } from "./test";

/**
 * GT-120: stamps have categories, names and pins, and "All stamps" is a big
 * library to look after them (src/stamps/). Fresh profile, 1600 × 1000.
 */

test.use({ viewport: { width: 1600, height: 1000 } });

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
}

/** A box with a word in it, selected. */
const wordBox = (page: Page, word: string) =>
  page.evaluate((word) => {
    const e = (window as any).editor;
    e.createShape({ id: `shape:${word}`, type: "geo", x: 300, y: 300, props: { w: 80, h: 40, richText: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: word }] }] } } });
    e.select(`shape:${word}`);
  }, word);
/** Every box with that word: its middle. */
const boxes = (page: Page, word: string) =>
  page.evaluate((word) => {
    const e = (window as any).editor;
    return (e.getCurrentPageShapes() as any[])
      .filter((s) => s.type === "geo" && s.props.richText?.content?.[0]?.content?.[0]?.text === word)
      .map((s) => {
        const b = e.getShapePageBounds(s.id);
        const p = e.pageToScreen({ x: b.midX, y: b.midY });
        return { x: p.x as number, y: p.y as number };
      });
  }, word);

const tray = (page: Page) => page.getByTestId("stamps-tray");
const ask = (page: Page) => page.getByTestId("stamp-category");
const library = (page: Page) => page.getByTestId("stamps-library");
const part = (page: Page, name: string) => library(page).getByRole("region", { name, exact: true });
const tiles = (at: Locator) => at.getByTestId("library-stamp");
const nav = (page: Page, name: string) => library(page).getByTestId("library-category").filter({ has: page.locator(`button[title="${name}"]`) });
const menu = (page: Page) => page.getByTestId("library-menu");

/** The word's box as a new stamp, by a right-click; the category box is open after it. */
async function add(page: Page, word: string) {
  await wordBox(page, word);
  const [b] = await boxes(page, word);
  await page.mouse.click(b!.x, b!.y, { button: "right" });
  await page.getByTestId("context-menu").getByRole("menuitem", { name: "Add to stamps" }).click();
  await expect(ask(page)).toBeVisible();
  await page.evaluate((id) => (window as any).editor.deleteShapes([id]), `shape:${word}`);
}
async function addTo(page: Page, word: string, category: string) {
  await add(page, word);
  await page.getByTestId("category-new").fill(category);
  await page.keyboard.press("Enter");
  await expect(ask(page)).toHaveCount(0);
}
async function openLibrary(page: Page) {
  await page.getByTestId("tools.stamps").click();
  await tray(page).getByTestId("stamps-all").click();
  await expect(library(page)).toBeVisible();
}
const middle = async (l: Locator) => {
  const b = (await l.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width };
};
async function drag(page: Page, from: Locator, to: { x: number; y: number }) {
  const a = await middle(from);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + to.x) / 2, (a.y + to.y) / 2, { steps: 6 });
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
}
const ids = (l: Locator) => tiles(l).evaluateAll((els) => els.map((e) => e.getAttribute("data-tile")));

test("adding asks for the category: the last one is picked already, Enter or one click takes it, a new one can be typed, a click elsewhere leaves it in Unsorted", async ({ page }) => {
  await open(page);
  await add(page, "one");
  // none yet: Unsorted is the only one, and picked
  await expect(ask(page).getByTestId("category-choice")).toHaveText(["Unsorted"]);
  await expect(page.getByTestId("category-new")).toBeFocused();
  await page.keyboard.type("Logos");
  await page.keyboard.press("Enter");
  await expect(ask(page)).toHaveCount(0);
  // the last one used is picked: Enter
  await add(page, "two");
  await expect(ask(page).getByTestId("category-choice")).toHaveText(["Logos", "Unsorted"]);
  await expect(ask(page).getByTestId("category-choice").first()).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Enter");
  await expect(ask(page)).toHaveCount(0);
  // one click on another
  await add(page, "three");
  await ask(page).getByRole("button", { name: "Unsorted" }).click();
  await expect(ask(page)).toHaveCount(0);
  // the app's own word is refused; a click elsewhere leaves the stamp in Unsorted
  await add(page, "four");
  await page.getByTestId("category-new").fill("pinned");
  await expect(ask(page)).toContainText("The app uses that word already");
  await expect(page.getByTestId("category-ok")).toBeDisabled();
  await page.mouse.click(1200, 800);
  await expect(ask(page)).toHaveCount(0);

  await openLibrary(page);
  await expect(library(page).getByTestId("library-category")).toHaveText([/^Pinned0/, /^Logos2/, /^Unsorted2/]);
  await expect(tiles(part(page, "Logos"))).toHaveCount(2);
  await expect(tiles(part(page, "Unsorted"))).toHaveCount(2);
  await expect(tiles(part(page, "Pinned"))).toHaveCount(0);
});

test("stamps from before are in Unsorted, not pinned", async ({ page }) => {
  await open(page);
  await addTo(page, "old", "Logos");
  // as the code before GT-120 left it: the stamps alone
  await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((r) => { const o = indexedDB.open("gauntlet-stamps", 1); o.onsuccess = () => r(o.result); });
    const tx = db.transaction("tray", "readwrite");
    tx.objectStore("tray").delete("shelf");
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  });
  await open(page);
  await openLibrary(page);
  await expect(library(page).getByTestId("library-category")).toHaveText([/^Pinned0/, /^Unsorted1/]);
});

test("the library: pin, name, search, move by drag and by the menu, another order, rename and delete a category, delete a stamp", async ({ page }) => {
  await open(page);
  await addTo(page, "one", "Logos");
  await addTo(page, "two", "Logos");
  await addTo(page, "three", "Icons");
  await openLibrary(page);
  const [one, two] = await ids(part(page, "Logos"));
  const [three] = await ids(part(page, "Icons"));

  // pin: in Pinned too, and it stays in its category
  await tiles(part(page, "Logos")).nth(1).hover();
  await tiles(part(page, "Logos")).nth(1).getByTestId("library-pin").click();
  await expect.poll(() => ids(part(page, "Pinned"))).toEqual([two]);
  await expect.poll(() => ids(part(page, "Logos"))).toEqual([one, two]);
  // a drag onto Pinned pins as well, before the one there
  const pin = await middle(tiles(part(page, "Pinned")).first());
  await drag(page, tiles(part(page, "Icons")).first(), { x: pin.x - 30, y: pin.y });
  await expect.poll(() => ids(part(page, "Pinned"))).toEqual([three, two]);
  await expect.poll(() => ids(part(page, "Icons"))).toEqual([three]);
  // unpin, from the menu
  await tiles(part(page, "Pinned")).first().click({ button: "right" });
  await menu(page).getByRole("menuitem", { name: "Unpin" }).click();
  await expect.poll(() => ids(part(page, "Pinned"))).toEqual([two]);

  // another order: the second before the first
  const first = await middle(tiles(part(page, "Logos")).first());
  await drag(page, tiles(part(page, "Logos")).nth(1), { x: first.x - 30, y: first.y });
  await expect.poll(() => ids(part(page, "Logos"))).toEqual([two, one]);

  // onto a category at the left
  await drag(page, tiles(part(page, "Logos")).nth(1), await middle(nav(page, "Icons")));
  await expect.poll(() => ids(part(page, "Icons"))).toEqual([one, three]);
  // and by the menu, to a new one
  await tiles(part(page, "Icons")).first().hover();
  await tiles(part(page, "Icons")).first().getByTestId("library-more").click();
  await menu(page).getByRole("menuitem", { name: "Move to…" }).click();
  await page.getByTestId("category-new").fill("Teams");
  await page.getByTestId("category-ok").click();
  await expect.poll(() => ids(part(page, "Teams"))).toEqual([one]);

  // a name, found by the search; a category's name is found too
  await tiles(part(page, "Teams")).first().click({ button: "right" });
  await menu(page).getByRole("menuitem", { name: "Rename…" }).click();
  await page.getByTestId("library-rename").fill("Lakers");
  await page.keyboard.press("Enter");
  await expect(tiles(part(page, "Teams")).first()).toContainText("Lakers");
  await page.getByTestId("library-search").fill("laker");
  await expect(tiles(library(page))).toHaveCount(1);
  await page.getByTestId("library-search").fill("icons");
  await expect.poll(() => ids(library(page))).toEqual([three]);
  await page.getByTestId("library-search").fill("zzz");
  await expect(library(page)).toContainText("No stamp has “zzz”");
  await page.getByTestId("library-search").fill("");

  // a category: another name (not one in use), then deleted: its stamps go to Unsorted
  await nav(page, "Icons").click({ button: "right" });
  await menu(page).getByRole("menuitem", { name: "Rename…" }).click();
  await page.getByTestId("library-rename").fill("teams");
  await expect(menu(page)).toContainText("That name is used already");
  await page.getByTestId("library-rename").fill("Small icons");
  await page.keyboard.press("Enter");
  await expect.poll(() => ids(part(page, "Small icons"))).toEqual([three]);
  await nav(page, "Small icons").hover();
  await nav(page, "Small icons").getByTestId("library-category-more").click();
  await expect(menu(page)).toContainText("Its stamps go to Unsorted.");
  await menu(page).getByRole("menuitem", { name: "Delete" }).click();
  await expect(nav(page, "Small icons")).toHaveCount(0);
  await expect.poll(() => ids(part(page, "Unsorted"))).toEqual([three]);

  // a stamp deleted, pin and all; the page under it keeps its things (Delete is the library's key here, not the page's)
  await wordBox(page, "page");
  await tiles(part(page, "Pinned")).first().click({ button: "right" });
  await menu(page).getByRole("menuitem", { name: "Delete" }).click();
  await expect.poll(() => ids(part(page, "Pinned"))).toEqual([]);
  await expect(tiles(part(page, "Logos"))).toHaveCount(0);
  await page.keyboard.press("Delete");
  expect(await boxes(page, "page")).toHaveLength(1);

  // all of it is there after a reload; Escape closes
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await openLibrary(page);
  await expect.poll(() => ids(part(page, "Teams"))).toEqual([one]);
  await expect(tiles(part(page, "Teams")).first()).toContainText("Lakers");
  await page.keyboard.press("Escape");
  await expect(library(page)).toHaveCount(0);
});

test("a click puts the stamp on the page and closes the library; a drag off the panel puts it where it is let go, also where the panel was", async ({ page }) => {
  await open(page);
  await addTo(page, "one", "Logos");
  await openLibrary(page);
  await tiles(part(page, "Logos")).first().click();
  await expect(library(page)).toHaveCount(0);
  await expect.poll(async () => (await boxes(page, "one")).length).toBe(1);
  await page.evaluate(() => { const e = (window as any).editor; e.deleteShapes(e.getSelectedShapeIds()); });

  await openLibrary(page);
  const from = await middle(tiles(part(page, "Logos")).first());
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(120, 500, { steps: 10 });
  await page.mouse.move(800, 640, { steps: 10 });
  await page.mouse.up();
  await expect(library(page)).toHaveCount(0);
  await expect.poll(async () => (await boxes(page, "one")).length).toBe(1);
  const [b] = await boxes(page, "one");
  expect(Math.abs(b!.x - 800)).toBeLessThan(3);
  expect(Math.abs(b!.y - 640)).toBeLessThan(3);
  // one undo takes it off
  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await boxes(page, "one")).length).toBe(0);
});

test("two tabs: a stamp added in one is in the other, and neither loses the other's", async ({ page, context }) => {
  await open(page);
  await addTo(page, "one", "Logos");
  const other = await context.newPage();
  await open(other);
  await addTo(other, "two", "Icons");
  await addTo(page, "three", "Logos");
  for (const p of [page, other]) {
    await p.bringToFront();
    await openLibrary(p);
    await expect(p.getByTestId("library-category")).toHaveText([/^Pinned0/, /^Logos2/, /^Icons1/, /^Unsorted0/]);
  }
});

test("a backup and a restore bring a stamp back with its picture, category, name and pin", async ({ page, browser, baseURL }) => {
  await open(page);
  await addTo(page, "one", "Logos");
  await openLibrary(page);
  await tiles(part(page, "Logos")).first().click({ button: "right" });
  await menu(page).getByRole("menuitem", { name: "Rename…" }).click();
  await page.getByTestId("library-rename").fill("Lakers");
  await page.keyboard.press("Enter");
  await tiles(part(page, "Logos")).first().click({ button: "right" });
  await menu(page).getByRole("menuitem", { name: "Pin" }).click();
  await expect(tiles(part(page, "Pinned"))).toHaveCount(1);

  await page.goto("/backup/");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a backup" }).click()]);
  const file = await readFile((await download.path())!, "utf-8");
  const ctx = await browser.newContext({ baseURL, viewport: { width: 1600, height: 1000 } });
  const fresh = await ctx.newPage();
  await fresh.goto("/backup/");
  await fresh.getByLabel("Backup file").setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(file) });
  const dialog = fresh.getByRole("dialog", { name: "Replace what's here with this backup?" });
  await Promise.all([fresh.waitForEvent("download"), dialog.getByRole("button", { name: "Replace with this backup" }).click()]);
  await expect(fresh.getByRole("status")).toContainText("Restored");
  await open(fresh);
  await openLibrary(fresh);
  await expect(tiles(part(fresh, "Pinned"))).toHaveText(/Lakers/);
  await expect(tiles(part(fresh, "Logos"))).toHaveText(/Lakers/);
  await expect.poll(() => tiles(part(fresh, "Logos")).locator("img").evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  await ctx.close();
});

test("300 stamps: the library opens and scrolls with no wait, never sideways, and no tile is cut", async ({ page }) => {
  await open(page);
  await addTo(page, "one", "Logos");
  await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((r) => { const o = indexedDB.open("gauntlet-stamps", 1); o.onsuccess = () => r(o.result); });
    const get = db.transaction("tray").objectStore("tray").get("stamps");
    const one = (await new Promise((r) => (get.onsuccess = () => r(get.result))) as any[])[0];
    // each its own picture
    const many = [];
    for (let i = 0; i < 300; i++) {
      const c = new OffscreenCanvas(256, 256);
      const x = c.getContext("2d")!;
      x.fillStyle = `hsl(${i * 7} 80% 50%)`;
      x.fillRect(0, 0, 256, 256);
      x.fillStyle = "#fff";
      x.font = "90px sans-serif";
      x.fillText(String(i), 40, 160);
      many.push({ ...one, id: `stamp-many-${i}`, thumb: await c.convertToBlob({ type: "image/png" }) });
    }
    const tx = db.transaction("tray", "readwrite");
    tx.objectStore("tray").put(many, "stamps");
    tx.objectStore("tray").put({ categories: ["Logos", "A very long category name that goes on"], last: "", pins: [], of: Object.fromEntries(many.map((s, i) => [s.id, { category: i % 3 ? "Logos" : undefined, name: i % 5 ? "" : `A long name for stamp ${i}` }])) }, "shelf");
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  });
  await open(page);
  await page.getByTestId("tools.stamps").click();
  await expect(tray(page).getByTestId("stamps-all")).toBeVisible();
  const openMs = await page.evaluate(async () => {
    const t0 = performance.now();
    document.querySelector<HTMLElement>('[data-testid="stamps-all"]')!.click();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return performance.now() - t0;
  });
  await expect(tiles(library(page))).toHaveCount(300);
  const list = page.getByTestId("library-list");
  const gaps = await list.evaluate(async (el) => {
    const gaps: number[] = [];
    let last = performance.now();
    for (let i = 0; i < 60; i++) {
      el.scrollTop += 100;
      await new Promise(requestAnimationFrame);
      const now = performance.now();
      gaps.push(now - last);
      last = now;
    }
    return gaps.sort((a, b) => a - b);
  });
  const p95 = gaps[Math.floor(gaps.length * 0.95)]!;
  test.info().annotations.push({ type: "stamps", description: JSON.stringify({ openMs, p95 }) });
  console.log("library 300", JSON.stringify({ openMs, p95 }));
  expect(openMs).toBeLessThan(400);
  expect(p95).toBeLessThan(50);
  // the wheel scrolls it, and the page under it stays
  const camera = () => page.evaluate(() => JSON.stringify((window as any).editor.getCamera()));
  const before = await camera();
  await list.evaluate((el) => (el.scrollTop = 0));
  const m = await middle(list);
  await page.mouse.move(m.x, m.y);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
  expect(await camera()).toBe(before);

  for (const width of [1600, 900, 600]) {
    await page.setViewportSize({ width, height: 800 });
    const cut = await library(page).evaluate((panel) => {
      const bad: string[] = [];
      for (const el of [panel, ...panel.querySelectorAll(".gs-library-nav, .gs-library-list")]) if (el.scrollWidth > el.clientWidth) bad.push(`${el.className} scrolls sideways`);
      const list = panel.querySelector(".gs-library-list")!.getBoundingClientRect();
      for (const t of panel.querySelectorAll("[data-tile]")) {
        const r = t.getBoundingClientRect();
        if (r.left < list.left || r.right > list.left + panel.querySelector(".gs-library-list")!.clientWidth || r.width !== 120) bad.push(`tile ${r.left}-${r.right}`);
      }
      const p = panel.getBoundingClientRect();
      if (p.left < 0 || p.right > innerWidth || p.bottom > innerHeight) bad.push("panel outside the window");
      return bad;
    });
    expect(cut, `at ${width} px`).toEqual([]);
  }
});
