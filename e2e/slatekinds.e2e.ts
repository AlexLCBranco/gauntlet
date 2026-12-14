import { expect, test, type Page } from "./test";

/**
 * The Slate button asks which Slate (owner, 2026-12-06; src/slate/SlateKinds.tsx,
 * slateMemory.ts): S or a click opens a four-row list (1 NBA, 2 Football,
 * 3 NBA + Football), the kind placed last lit; a number, Enter or a click
 * places it. Each kind arrives at the size the owner last gave one of it.
 * Fresh browser profile per test; the page's clock is noon on footykit's
 * busiest recorded day, so a Football Slate has cards.
 */

const TZ = "America/Sao_Paulo";
test.use({ timezoneId: TZ, viewport: { width: 1600, height: 1000 } });

const slateDay = (t: string) => new Date(Date.parse(t) - 8 * 3_600_000).toISOString().slice(0, 10);

async function open(page: Page) {
  await page.route("**/football/api/day**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/calendar/api/odds**", (r) => r.fulfill({ status: 404, body: "" }));
  const snap = (await (await page.request.get("/football/data/snapshot.json")).json()) as { matches: { t: string; tbd?: boolean }[] };
  const by: Record<string, number> = {};
  for (const m of snap.matches) if (!m.tbd) by[slateDay(m.t)] = (by[slateDay(m.t)] ?? 0) + 1;
  const date = Object.keys(by).sort((a, b) => by[b]! - by[a]! || a.localeCompare(b))[0]!;
  await page.clock.install({ time: new Date(`${date}T15:00:00Z`) });
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  return date;
}

type S = { id: string; kind: string; date: string; scale: number; x: number; y: number };
const slates = (page: Page) =>
  page.evaluate(() =>
    ((window as any).editor.getCurrentPageShapes() as any[])
      .filter((s) => s.type === "calendarkit-slate" || s.type === "sport-slate")
      .sort((a, b) => (a.index < b.index ? -1 : 1))
      .map((s) => ({ id: s.id, kind: s.type === "calendarkit-slate" ? "nba" : s.props.sports, date: s.props.date, scale: s.props.scale, x: s.x, y: s.y })),
  ) as Promise<S[]>;
const kinds = async (page: Page) => (await slates(page)).map((s) => s.kind);
const list = (page: Page) => page.getByTestId("slate-kinds");
const lit = (page: Page) => list(page).locator("[data-lit]").getAttribute("data-kind");

test("The Slate button asks which Slate: a number, Enter or a click places it, the kind placed last is lit; Esc or a press elsewhere places nothing", async ({ page }) => {
  const date = await open(page);
  // by the button: the list under it, NBA lit the first time
  await page.getByTestId("tools.slate").click();
  await expect(list(page)).toBeVisible();
  await expect(list(page)).toHaveAttribute("data-corner", "middle");
  await expect(list(page).getByTestId("slate-kind")).toHaveText(["1NBA", "2Football", "3NBA + Football", "4My Slate (starred football)", "5NBA + My Slate"]);
  expect(await lit(page)).toBe("nba");
  const button = (await page.getByTestId("tools.slate").boundingBox())!;
  const box = (await list(page).boundingBox())!;
  expect(box.y).toBeGreaterThan(button.y + button.height);
  expect(Math.abs(box.x + box.width / 2 - (button.x + button.width / 2))).toBeLessThan(2);
  expect(await kinds(page)).toEqual([]);

  // 2: a Football Slate for today, the list gone
  await page.keyboard.press("2");
  await expect(list(page)).toHaveCount(0);
  await expect.poll(() => kinds(page)).toEqual(["football"]);
  expect((await slates(page))[0]!.date).toBe(date);

  // again: Football is lit, Enter places another
  await page.getByTestId("tools.slate").click();
  expect(await lit(page)).toBe("football");
  await page.keyboard.press("Enter");
  await expect.poll(() => kinds(page)).toEqual(["football", "football"]);

  // by the key over the page: the list at the cursor, the Slate's corner there
  await page.evaluate(() => void (window as any).editor.selectNone());
  await page.mouse.move(300, 600, { steps: 3 });
  await page.keyboard.press("s");
  await expect(list(page)).toBeVisible();
  const at = (await list(page).boundingBox())!;
  expect([Math.round(at.x), Math.round(at.y)]).toEqual([300, 600]);
  const corner = await page.evaluate(() => {
    const p = (window as any).editor.screenToPage({ x: 300, y: 600 });
    return { x: p.x, y: p.y };
  });
  // ↓ moves the light on (Football → NBA + Football); a click on a row places that row
  await page.keyboard.press("ArrowDown");
  expect(await lit(page)).toBe("nba+football");
  await list(page).locator('[data-kind="nba"]').click();
  await expect(list(page)).toHaveCount(0);
  await expect.poll(() => kinds(page)).toEqual(["football", "football", "nba"]);
  await expect.poll(async () => (await slates(page))[2]!.scale).toBeGreaterThan(0);
  const nba = (await slates(page))[2]!;
  expect(Math.abs(nba.x - corner.x)).toBeLessThan(40);
  expect(Math.abs(nba.y - corner.y)).toBeLessThan(40);

  // 3: both sports
  await page.evaluate(() => void (window as any).editor.selectNone());
  await page.keyboard.press("s");
  await page.keyboard.press("3");
  await expect.poll(() => kinds(page)).toEqual(["football", "football", "nba", "nba+football"]);

  // Esc, the button again, or a press elsewhere: closed, nothing placed; the tool keys 1-3 are not taken while it is closed
  await page.evaluate(() => void (window as any).editor.selectNone());
  await page.keyboard.press("s");
  await expect(list(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list(page)).toHaveCount(0);
  await page.getByTestId("tools.slate").click();
  await expect(list(page)).toBeVisible();
  await page.getByTestId("tools.slate").click();
  await expect(list(page)).toHaveCount(0);
  await page.getByTestId("tools.slate").click();
  await page.mouse.click(1300, 800);
  await expect(list(page)).toHaveCount(0);
  await page.keyboard.press("2");
  expect(await page.evaluate(() => (window as any).editor.getCurrentToolId())).toBe("geo");
  expect(await kinds(page)).toEqual(["football", "football", "nba", "nba+football"]);
});

test("Each kind of Slate arrives at the size its kind was last given by hand: a Football Slate shrunk once keeps arriving small, an NBA one keeps its own size, also after a reload", async ({ page }) => {
  await open(page);
  const place = async (key: string) => {
    const n = (await slates(page)).length;
    await page.evaluate(() => void (window as any).editor.selectNone());
    await page.mouse.move(200 + n * 40, 150 + n * 40, { steps: 2 });
    await page.keyboard.press("s");
    await page.keyboard.press(key);
    await expect.poll(async () => (await slates(page)).length).toBe(n + 1);
    await expect.poll(async () => (await slates(page)).at(-1)!.scale).toBeGreaterThan(0);
    return (await slates(page)).at(-1)!;
  };
  const first = await place("2");
  const nbaBefore = await place("1");

  // shrink the Football Slate by its corner, by hand
  await page.evaluate((id) => void (window as any).editor.select(id), first.id);
  // a press on its bottom-right corner and a drag half-way to its top-left one
  const { from, corner } = await page.evaluate((id) => {
    const e = (window as any).editor;
    const b = e.getShapePageBounds(id);
    const p = e.pageToScreen({ x: b.minX, y: b.minY });
    const q = e.pageToScreen({ x: b.maxX, y: b.maxY });
    return { from: { x: q.x, y: q.y }, corner: { x: p.x, y: p.y } };
  }, first.id);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + corner.x) / 2, (from.y + corner.y) / 2, { steps: 8 });
  await page.mouse.up();
  const small = (await slates(page)).find((s) => s.id === first.id)!.scale;
  expect(small).toBeLessThan(first.scale * 0.7);
  expect(small).toBeGreaterThan(first.scale * 0.3);

  // the next Football Slate arrives that small; the next NBA one at NBA's own size
  expect((await place("2")).scale).toBeCloseTo(small, 5);
  expect((await place("1")).scale).toBeCloseTo(nbaBefore.scale, 5);
  expect(Object.keys(await page.evaluate(() => JSON.parse(localStorage.getItem("gauntlet:slate-size")!)))).toEqual(["football"]);

  // kept on this PC: the same after a reload
  await page.reload();
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  expect((await place("2")).scale).toBeCloseTo(small, 5);
});
