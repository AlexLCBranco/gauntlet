import { box } from "./helpers";
import { boardMenu, menu, rightClick, rules } from "./rightClick";
import { addOnGameBoard, DAY, feed, line, shapes, w } from "./rostersStandIn";
import { expect, test, type Page } from "./test";

/** GT-84, GT-85: right-click menus inside live widgets (src/widgets/rightClick.tsx). */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const items = (page: Page) => menu(page).locator("a, button");
const boardItem = (page: Page, id: string) => boardMenu(page).getByTestId(`context-menu.widget-${id}`);

test("Rosters: the rules of a right-click", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  await rules(page, { thing: line(page, "Hart"), title: "Josh Hart", other: line(page, "Mobley"), head: w(page).locator(".gro-team > b").first(), first: "Full", empty: { x: 60, y: 900 } });
});

test("Rosters: a player's menu: his links, Playing / Questionable / Out, back to the list's, Hide; the left click as before", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  await page.keyboard.press("Escape");
  const hart = line(page, "Hart");
  await rightClick(page, hart);
  await expect(items(page)).toHaveText(["StatMuse builder ↗", "Hoop Rotations ↗", "Hart without Brunson ↗", "Playing", "Questionable", "Out", "Hide"]);
  await expect(menu(page).locator("[aria-checked=true]")).toHaveText("Playing");
  await page.getByTestId("thing-out").click();
  await expect(menu(page)).toHaveCount(0);
  await expect(hart).toHaveAttribute("data-status", "out");
  await expect(hart).toHaveAttribute("data-mine", "true");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("gauntlet:player-marks")!))).toEqual({ [DAY]: { "josh hart": { status: "out", full: "Josh Hart", team: "NYK" } } });

  // the gap between his name and his minutes is his too
  const b = await box(hart);
  await page.mouse.click(b.x + b.width * 0.6, b.y + b.height / 2, { button: "right" });
  await expect(menu(page).locator("[aria-checked=true]")).toHaveText("Out");
  await page.getByTestId("thing-unmark").click();
  await expect(hart).toHaveAttribute("data-status", "playing");
  await rightClick(page, hart);
  await expect(page.getByTestId("thing-unmark")).toHaveCount(0);
  await page.getByTestId("thing-hide").click();
  await expect(hart).toHaveCount(0);

  // a link opens in a new tab and closes the menu
  await page.context().route(/^https:\/\/rotationkit\.vercel\.app\//, (r) => r.fulfill({ contentType: "text/html", body: "<title>out</title>" }));
  await rightClick(page, line(page, "Towns"));
  const [tab] = await Promise.all([page.context().waitForEvent("page"), page.getByTestId("thing-rotations").click()]);
  await tab.waitForLoadState("commit");
  expect(tab.url()).toBe("https://rotationkit.vercel.app/player?name=Karl-Anthony%20Towns");
  await tab.close();
  await expect(menu(page)).toHaveCount(0);

  // never the left click's menu and this one together
  const name = line(page, "Towns").getByTestId("rosters-name");
  await name.click();
  await expect(page.getByTestId("rosters-menu-player")).toBeVisible();
  await name.click({ button: "right" });
  await expect(menu(page)).toBeVisible();
  await expect(page.getByTestId("rosters-menu-player")).toHaveCount(0);
  await name.click();
  await expect(menu(page)).toHaveCount(0);
  await expect(page.getByTestId("rosters-menu-player")).toBeVisible();
});

test("Rosters: the widget's menu: Small / Full, Hide under 10 min, Show hidden, then copy and paste, which work", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  const head = w(page).locator(".gro-team > b").first();
  await rightClick(page, head);
  await expect(boardItem(page, "show-hidden")).toHaveCount(0);
  await boardItem(page, "size").click();
  await expect(w(page)).toHaveAttribute("data-size", "full");
  await rightClick(page, head);
  await expect(boardItem(page, "size")).toHaveText("Small");
  await boardItem(page, "hide-under").click();
  await expect(w(page).getByTestId("rosters-hidden-away")).toHaveText("5 hidden");
  await rightClick(page, head);
  await expect(boardItem(page, "hide-under")).toHaveCount(0); // none left
  await boardItem(page, "show-hidden").click();
  await expect(w(page).getByTestId("rosters-show")).toHaveCount(10);
  // a hidden player's menu brings him back
  await rightClick(page, line(page, "Akins"));
  await page.getByTestId("thing-show").click();
  await expect(w(page).getByTestId("rosters-hidden-away")).toHaveText("4 hidden");
  await rightClick(page, head);
  await boardMenu(page).getByTestId("context-menu.duplicate").click();
  await expect(w(page)).toHaveCount(2);
});

test("a right-drag from a player moves the page and opens no menu; a text over a roster keeps the whiteboard's menu; the menu goes with its widget", async ({ page }) => {
  await feed(page);
  await addOnGameBoard(page);
  await page.keyboard.press("Escape");
  const zoomed = await page.evaluate(() => {
    const e = (window as any).editor;
    e.zoomIn(undefined, { immediate: true });
    return e.getZoomLevel();
  });
  expect(zoomed).toBeGreaterThan(1);
  await page.waitForTimeout(300);
  const cam = () => page.evaluate(() => (window as any).editor.getCamera().y as number);
  const y = await cam();
  const b = await box(line(page, "Hart"));
  await page.mouse.move(b.x + 10, b.y + 8);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(b.x + 10, b.y - 60, { steps: 6 });
  await page.mouse.up({ button: "right" });
  await page.waitForTimeout(300);
  expect(await cam()).toBeLessThan(y - 20);
  await expect(menu(page)).toHaveCount(0);
  await expect(boardMenu(page)).toHaveCount(0);

  // a box drawn over the line: the click is the box's
  const [s] = await shapes(page);
  await page.evaluate((s) => void (window as any).editor.createShape({ id: "shape:over", type: "geo", x: s.x + 10, y: s.y + 60, props: { w: 200, h: 60, fill: "solid" } }), s);
  await rightClick(page, page.locator('[data-shape-id="shape:over"]'));
  await expect(boardMenu(page)).toBeVisible();
  await expect(menu(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.evaluate(() => void (window as any).editor.deleteShape("shape:over"));

  await rightClick(page, line(page, "Hart"));
  await expect(menu(page)).toBeVisible();
  await page.evaluate((id) => void (window as any).editor.deleteShape(id), s.id);
  await expect(menu(page)).toHaveCount(0);
});
