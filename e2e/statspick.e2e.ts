import { openBoard } from "./betsStandIn";
import { choices, pickIn } from "./statsPick";
import { expect, test, type Page } from "./test";

/**
 * GT-147: the boxes of the Stats window: type any part of a name. ESPN is a stand-in with a short list of players, one
 * player only its search knows, and a team of three.
 */

test.use({ viewport: { width: 1600, height: 1000 } });

const headers = { "Access-Control-Allow-Origin": "*" };
async function espn(page: Page) {
  await page.route(/^https:\/\/sports\.core\.api\.espn\.com\//, (r) =>
    r.fulfill({
      headers,
      json: { items: [["1", "Victor Wembanyama"], ["2", "Robert Williams III"], ["3", "Luka Dončić"], ["4", "Jalen Williams"], ["5", "Damian Lillard"]].map(([id, displayName]) => ({ id, displayName })) },
    }),
  );
  await page.route(/^https:\/\/site\.web\.api\.espn\.com\//, (r) => {
    const url = new URL(r.request().url());
    if (url.pathname.endsWith("/search")) return r.fulfill({ headers, json: { items: url.searchParams.get("query") === "pippen" ? [{ id: "9", displayName: "Scottie Pippen", type: "player", league: "nba" }] : [] } });
    if (/\/teams\/por\/roster$/.test(url.pathname)) return r.fulfill({ headers, json: { athletes: [{ id: "2", displayName: "Robert Williams III" }, { id: "5", displayName: "Damian Lillard" }, { id: "7", displayName: "Deni Avdija" }] } });
    return r.fulfill({ status: 404, body: "", headers });
  });
}
async function open(page: Page) {
  await espn(page);
  await openBoard(page);
  await page.getByTestId("tools.stats").click();
}

test("a team: a click shows all 30, 'blaz' and 'port' only the Trail Blazers; the missing player by his last name", async ({ page }, info) => {
  await open(page);
  await page.getByTestId("stats-kind-games").click();
  const team = page.getByTestId("stats-team");
  await team.click();
  expect(await choices(page, "team")).toHaveLength(30);
  await page.screenshot({ path: info.outputPath("list.png") });
  for (const typed of ["blaz", "port", "POR"]) {
    await team.fill(typed);
    expect(await choices(page, "team")).toEqual(["Portland Trail Blazers"]);
  }
  await page.screenshot({ path: info.outputPath("typed.png") });
  await page.getByTestId("stats-team-option").click();
  await expect(team).toHaveValue("Portland Trail Blazers");

  const out = page.getByTestId("stats-out");
  await expect(out).toBeEnabled();
  await expect(out).toHaveValue("Nobody: count every game");
  await out.click();
  expect(await choices(page, "out")).toEqual(["Nobody: count every game", "Damian Lillard", "Deni Avdija", "Robert Williams III"]);
  await out.fill("williams");
  expect(await choices(page, "out")).toEqual(["Robert Williams III"]);
  await page.keyboard.press("Enter");
  await expect(out).toHaveValue("Robert Williams III");
  await expect(page.getByTestId("stats-add")).toBeEnabled();
});

test("a player: the whole list, his last name, no accents needed; one who is not in it comes from ESPN's search", async ({ page }) => {
  await open(page);
  const player = page.getByTestId("stats-player");
  await expect(player).toBeFocused();
  await expect(page.getByTestId("stats-player-list")).toHaveCount(0);
  await player.click();
  await expect.poll(() => choices(page, "player")).toHaveLength(5);
  await player.fill("williams");
  expect(await choices(page, "player")).toEqual(["Jalen Williams", "Robert Williams III"]);
  await player.fill("doncic");
  expect(await choices(page, "player")).toEqual(["Luka Dončić"]);
  await player.fill("pippen");
  await expect.poll(() => choices(page, "player")).toEqual(["Scottie Pippen"]);
  await player.fill("nobody");
  await expect(page.getByTestId("stats-player-note")).toHaveText("No NBA player with that name.");
  await pickIn(page, "player", "Robert Williams III", "rob");
  await expect(page.getByTestId("stats-add")).toBeEnabled();
});

test("arrows and Enter pick; Esc closes only the list; clicking away keeps what was there; 'Any team' is first", async ({ page }) => {
  await open(page);
  const opp = page.getByTestId("stats-opp");
  await expect(opp).toHaveValue("Any team");
  await opp.click();
  expect((await choices(page, "opp")).slice(0, 3)).toEqual(["Any team", "Atlanta Hawks", "Boston Celtics"]);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(opp).toHaveValue("Boston Celtics");
  // still in the box: typing starts a new search
  await page.keyboard.type("knick");
  expect(await choices(page, "opp")).toEqual(["New York Knicks"]);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("stats-opp-list")).toHaveCount(0);
  await expect(page.getByTestId("stats-picker")).toBeVisible();
  await expect(opp).toHaveValue("Boston Celtics");
  // clicking away: the click does what it was for, too
  await opp.fill("xyz");
  await expect(page.getByTestId("stats-opp-note")).toHaveText("No name has those letters.");
  await page.getByTestId("stats-pick-STL").click();
  await expect(page.getByTestId("stats-pick-STL")).toHaveAttribute("aria-pressed", "true");
  await expect(opp).toHaveValue("Boston Celtics");
  await opp.click();
  await page.getByTestId("stats-opp-option").first().click();
  await expect(opp).toHaveValue("Any team");
  // with the list closed Esc is the window's again
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("stats-picker")).toHaveCount(0);
});
