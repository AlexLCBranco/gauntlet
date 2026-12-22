import { box } from "./helpers";
import { expect, type Locator, type Page } from "./test";

/**
 * GT-84: what holds for a right-click in every live widget (src/widgets/rightClick.tsx), run on each of them by
 * rightclick.e2e.ts. A thing's menu opens at the pointer and nothing else on the whiteboard answers; it always goes
 * away; the widget's title gives the whiteboard's menu with the widget's items on top.
 */
export const menu = (page: Page) => page.getByTestId("thing-menu");
export const boardMenu = (page: Page) => page.getByTestId("context-menu");
const ed = <T>(page: Page, f: (e: any) => T) => page.evaluate(`(${f.toString()})(window.editor)`) as Promise<T>;
const picked = (page: Page) => ed(page, (e) => e.getSelectedShapeIds().length as number);
const places = (page: Page) => ed(page, (e) => JSON.stringify(e.getCurrentPageShapes().map((s: any) => [s.id, s.x, s.y, s.props.w, s.props.h])));

/** Watches every change of the page for the style box, the whiteboard's menu, and two menus at once. */
async function watch(page: Page) {
  await page.evaluate(() => {
    const w = window as any;
    w.__seen = new Set<string>();
    w.__obs?.disconnect();
    const look = () => {
      if (document.querySelector('[data-testid="style-panel"], [data-testid="style-panel-tab"]')) w.__seen.add("style box");
      if (document.querySelector('[data-testid="context-menu"]')) w.__seen.add("whiteboard menu");
      if (document.querySelectorAll('[data-testid="thing-menu"], [data-testid="context-menu"]').length > 1) w.__seen.add("two menus");
    };
    w.__obs = new MutationObserver(look);
    w.__obs.observe(document.body, { childList: true, subtree: true });
    look();
  });
}
const seen = (page: Page) => page.evaluate(() => [...((window as any).__seen as Set<string>)]);

/** A right-click a little inside `l`; where it was. */
export async function rightClick(page: Page, l: Locator) {
  await expect(l).toBeVisible();
  const b = await box(l);
  const at = { x: Math.round(b.x + Math.min(8, b.width / 2)), y: Math.round(b.y + b.height / 2) };
  await page.mouse.click(at.x, at.y, { button: "right" });
  return at;
}

export interface Rules {
  /** A thing in the widget, and what its menu is called. */
  thing: Locator;
  title: string | RegExp;
  /** A second thing (none: the widget has one). */
  other?: Locator;
  /** The widget's title, and the first of its own items. */
  head: Locator;
  first: string;
  /** A place on the page with nothing on it. */
  empty: { x: number; y: number };
}
export async function rules(page: Page, r: Rules) {
  await ed(page, (e) => void e.selectNone());
  await page.mouse.move(r.empty.x, r.empty.y);
  await expect(page.getByTestId("style-panel")).toHaveCount(0);
  const before = await places(page);
  await watch(page);

  // the thing's own menu, its corner at the pointer (or its other edge, where there is no room)
  const at = await rightClick(page, r.thing);
  await expect(menu(page)).toBeVisible();
  await expect(menu(page).locator("p").first()).toHaveText(r.title);
  const b = await box(menu(page));
  const win = page.viewportSize()!;
  expect(Math.abs(b.x - Math.min(at.x, win.width - b.width - 8))).toBeLessThanOrEqual(1);
  expect(Math.min(Math.abs(b.y - at.y), Math.abs(b.y + b.height - at.y), Math.abs(b.y - 8))).toBeLessThanOrEqual(1);
  await page.waitForTimeout(300);
  expect(await seen(page), "nothing else answers").toEqual([]);
  expect(await picked(page)).toBe(0);

  // Escape; a click elsewhere; another thing; a scroll; another page
  await page.keyboard.press("Escape");
  await expect(menu(page)).toHaveCount(0);
  await rightClick(page, r.thing);
  await expect(menu(page)).toBeVisible();
  await page.mouse.click(r.empty.x, r.empty.y);
  await expect(menu(page)).toHaveCount(0);
  await rightClick(page, r.thing);
  await expect(menu(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await rightClick(page, r.other ?? r.thing);
  await expect(menu(page)).toHaveCount(1);
  if (r.other) await expect(menu(page).locator("p").first()).not.toHaveText(r.title);
  await page.mouse.move(r.empty.x, r.empty.y);
  await page.mouse.wheel(0, 60);
  await expect(menu(page)).toHaveCount(0);
  await page.mouse.wheel(0, -200);
  await page.waitForTimeout(300);
  await rightClick(page, r.thing);
  await expect(menu(page)).toBeVisible();
  const [home, away] = await ed(page, (e) => {
    const [a, b] = [e.getCurrentPageId(), "page:right-click"];
    if (!e.getPage(b)) e.createPage({ id: b, name: "other" });
    e.setCurrentPage(b);
    return [a, b];
  });
  await expect(menu(page)).toHaveCount(0);
  await page.evaluate((id) => void (window as any).editor.setCurrentPage(id), home);
  await page.waitForTimeout(400);
  await expect(menu(page)).toHaveCount(0);
  expect(away).toBe("page:right-click");
  expect(await seen(page), "nothing else answered").toEqual([]);
  expect(await picked(page)).toBe(0);
  expect(await places(page), "nothing moved").toBe(before);

  // the empty page: the whiteboard's menu, with nothing of the widget
  await page.mouse.click(r.empty.x, r.empty.y, { button: "right" });
  await expect(boardMenu(page)).toBeVisible();
  await expect(boardMenu(page).locator('[data-testid^="context-menu.widget-"]')).toHaveCount(0);
  await expect(menu(page)).toHaveCount(0);
  // from that menu straight to a thing's: one menu, the thing's
  await rightClick(page, r.thing);
  await expect(menu(page)).toBeVisible();
  await expect(boardMenu(page)).toHaveCount(0);
  await page.keyboard.press("Escape");

  // the title: the widget's items first, then copy and paste
  await rightClick(page, r.head);
  await expect(boardMenu(page).getByRole("menuitem").first()).toHaveText(r.first);
  await expect(boardMenu(page).getByTestId("context-menu.copy")).toBeVisible();
  await expect(boardMenu(page).getByTestId("context-menu.paste")).toBeVisible();
  await expect(menu(page)).toHaveCount(0);
  await page.mouse.wheel(0, 60);
  await expect(boardMenu(page)).toHaveCount(0);
  await page.mouse.wheel(0, -200);
  await page.waitForTimeout(300);
  expect(await seen(page)).not.toContain("two menus");
  await page.keyboard.press("Escape");
  await ed(page, (e) => void e.selectNone());
}
