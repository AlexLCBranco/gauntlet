import { expect, test, type Page } from "./test";

/**
 * GT-26: bettracker opens at /bets, like /calendar and /football
 * (vercel.json's rewrites; locally scripts/dev-proxy.mjs sends them to
 * bettracker's own build, started by scripts/local-e2e.mjs on an empty
 * database with a test password). Its login must work through the rewrite
 * and last: the Bets widget (GT-27) reads the bets with that login.
 * Nothing is created: the test only logs in, in its own fresh browser profile.
 */

/** The local bettracker's test password (scripts/local-e2e.mjs passes it); none on the live site. */
const PASSWORD = process.env.BETS_PASSWORD;

const origin = (page: Page) => new URL(page.url()).origin;
const path = (page: Page) => new URL(page.url()).pathname;

/** What this site's address holds in the browser: storage keys and database names. */
const stored = (page: Page) =>
  page.evaluate(async () => ({
    local: Object.keys(localStorage).sort(),
    session: Object.keys(sessionStorage).sort(),
    databases: (await indexedDB.databases()).map((d) => d.name ?? "").sort(),
  }));

test("/bets opens bettracker on this site's own address", async ({ page, baseURL, request }) => {
  for (const address of ["/bets", "/bets/"]) {
    await page.goto(address);
    // not logged in: bettracker sends the browser to its login page, still under this site
    await expect(page.getByLabel("Password")).toBeVisible();
    expect(origin(page)).toBe(baseURL);
    expect(path(page)).toBe("/bets/login");
  }
  // a file of bettracker's, through the same rewrite
  const version = await request.get("/bets/version.json");
  expect(version.status()).toBe(200);
  expect((await version.json()).version).toMatch(/^\d+\.\d+\.\d+$/);
});

test("logging in at /bets works and stays logged in; the whiteboard and the backup page are untouched", async ({ page, context, baseURL }) => {
  test.skip(!PASSWORD, "needs the local bettracker's test password (npm run e2e)");

  // the whiteboard first, so its own storage is there to compare with
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  await page.waitForTimeout(700); // tldraw saves 350 ms after a change

  await page.goto("/bets");
  await expect(page.getByLabel("Password")).toBeVisible();
  // taken here, not on the whiteboard: tldraw writes its tab's id as its page is left
  const before = await stored(page);
  expect(before.local.length).toBeGreaterThan(0);
  // typed again if the page was still starting up: until then it empties the box and an empty password goes out
  await expect(async () => {
    await page.getByLabel("Password").fill(PASSWORD!);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("link", { name: "Bets", exact: true })).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 30_000 });
  expect(origin(page)).toBe(baseURL);
  expect(path(page)).toBe("/bets");

  // the login cookie came back through the rewrite, for this site, under /bets only
  const cookie = (await context.cookies(baseURL + "/bets")).find((c) => c.name === "bt_session");
  expect(cookie?.path).toBe("/bets");
  expect(cookie?.domain).toBe(new URL(baseURL!).hostname);
  expect((await context.cookies(baseURL + "/")).some((c) => c.name === "bt_session")).toBe(false);

  // still logged in after a reload, and in another tab
  await page.reload();
  await expect(page.getByRole("link", { name: "Bets", exact: true })).toBeVisible();
  expect(path(page)).toBe("/bets");
  const tab = await context.newPage();
  await tab.goto("/bets/");
  await expect(tab.getByRole("link", { name: "Bets", exact: true })).toBeVisible();
  // bettracker's own data read answers with that login (what the Bets widget will ask, GT-27)
  const cards = await tab.request.get("/bets/api/cards?date=2026-12-07");
  expect(cards.status()).toBe(200);
  await tab.close();

  // bettracker kept nothing in this site's browser storage
  expect(await stored(page)).toEqual(before);

  // the whiteboard and the backup page still open as before
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("sheet")).toBeVisible();
  const backup = await page.goto("/backup/");
  expect(backup?.status()).toBe(200);
  expect(path(page)).toBe("/backup/");
});

test("the other apps still open at their own addresses", async ({ request }) => {
  for (const address of ["/calendar/", "/football/", "/boardkit/", "/linkkit/"]) {
    const res = await request.get(address);
    expect(res.status(), address).toBe(200);
    expect(await res.text(), address).toMatch(/<html/i);
  }
});
