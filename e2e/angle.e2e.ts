import { bet, realBets } from "./betsReal";
import { standIn } from "./betsStandIn";
import { whiteboardSaved } from "./helpers";
import { DAY, GAME, GAME_DB, openGameBoard } from "./rostersStandIn";
import { useTestFolder } from "./savedDays";
import { expect, test, type Page } from "./test";

/**
 * GT-111: the Angle card (src/angle/) on a game's board (Knicks @ Cavaliers, 21 Dec 2026): a team, the reason, the four
 * outcomes, and the picks it puts on bettracker's plan. bettracker is a stand-in, but for the last test: the real local
 * one, with throwaway picks and a bet made and deleted.
 */
test.use({ viewport: { width: 1600, height: 1000 }, timezoneId: "America/Sao_Paulo" });

const NAME = "Knicks @ Cavaliers";
const NOTE = "Brunson is out,\nCavs had two days off";
const w = (page: Page) => page.getByTestId("angle-widget");
const at = (page: Page, id: string) => w(page).getByTestId(`angle-${id}`);
const lines = (page: Page) => w(page).getByTestId("angle-line");
const shapes = (page: Page) => page.evaluate(() => (window as any).editor.getCurrentPageShapes().filter((s: any) => s.type === "angle")) as Promise<any[]>;
const tabBack = (page: Page) => page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));

/** The schedule with the game still to come, the bar's odds and a note in the bar. */
async function game(page: Page) {
  const raw = await (await page.request.get("/calendar/data/schedule.json")).json();
  const g = raw.leagueSchedule.gameDates.flatMap((d: any) => d.games).find((x: any) => x.gameId === GAME);
  Object.assign(g, { gameStatus: 1, gameStatusText: "7:00 pm ET" });
  g.awayTeam.score = g.homeTeam.score = 0;
  await page.context().route("**/calendar/data/schedule.json**", (r) => r.fulfill({ json: raw }));
  await page.context().route("**/calendar/api/odds**", (r) =>
    r.fulfill({ json: { date: DAY, games: { "NYK@CLE": { away: 2.15, home: 1.72, provider: "Test" } }, finals: {}, live: false } }),
  );
  await page.goto("/library/");
  await page.evaluate(([id, pre]) => localStorage.setItem("ck:notes:v1", JSON.stringify({ [id!]: { pre, live: "", post: "", shown: "pre" } })), [GAME, NOTE]);
}

type Plan = { id: string; selection: string; odds: number | null; date: string; game: string; reason: string; choice: string; confidence: number | null; board: string };
/** bettracker's plan (its /api/planned-bets, and /api/planned?pick=). */
async function planOf(page: Page) {
  const s = await standIn(page);
  const p = { puts: [] as Plan[], plan: new Map<string, Plan>(), deleted: [] as string[], asked: [] as string[], said: {} as Record<string, object>, down: false, downAfter: Infinity, status: 0, page: s };
  await page.context().route("**/bets/api/planned-bets", async (r) => {
    const body = r.request().postDataJSON();
    if (r.request().method() === "PUT") p.puts.push(body);
    if (p.status) return r.fulfill({ status: p.status, json: { error: "No" } });
    if (p.down || (r.request().method() === "PUT" && p.puts.length > p.downAfter)) return r.abort("connectionrefused");
    if (r.request().method() === "DELETE") {
      p.deleted.push(body.id);
      p.plan.delete(body.id);
      return r.fulfill({ json: { id: body.id } });
    }
    p.plan.set(body.id, body);
    return r.fulfill({ json: body });
  });
  await page.context().route("**/bets/api/planned?pick=*", (r) => {
    const id = new URL(r.request().url()).searchParams.get("pick")!;
    p.asked.push(id);
    if (p.down) return r.abort("connectionrefused");
    const said = p.said[id] ?? (p.plan.has(id) ? { state: "waiting", bets: [] } : null);
    return said ? r.fulfill({ json: { api: 1, id, ...said } }) : r.fulfill({ status: 404, json: { error: "Pick not found" } });
  });
  return p;
}
const placed = (id: string, result: string) => ({ state: "placed", bets: [{ id: `b-${id}`, text: "Cavs ML", odds: 1.8, stake: 10, money: "real", result, profit: null, url: `/bets?sel=bet%3Ab-${id}` }] });

async function add(page: Page) {
  await page.getByTestId("tools.angle").click();
  await expect(w(page)).toBeVisible({ timeout: 20_000 });
  await page.mouse.click(150, 800);
}
async function why(page: Page, text: string) {
  await at(page, "reason").click();
  await page.keyboard.type(text);
  await page.keyboard.press("Enter");
}

test("GT-111: a team, its odds from the bar, the note as the reason, how sure; ML puts one pick on the plan and it shows on the card, through to won", async ({ page, context }) => {
  await game(page);
  const p = await planOf(page);
  await openGameBoard(page);
  await add(page);
  await expect(at(page, "title")).toHaveText(`Angle · ${NAME}`);
  for (const b of ["ml", "edge", "both"]) await expect(at(page, b)).toBeDisabled();
  await expect(at(page, "message")).toHaveText("Pick the team you like.");
  await at(page, "home").click();
  await expect(at(page, "odds")).toHaveText("1.72", { timeout: 20_000 });
  await expect(w(page).getByTestId("angle-cell")).toHaveText(["ML and Edge pay", "Only Edge pays", "Only ML pays", "Nothing pays"]);
  await expect(at(page, "grid")).toContainText("Cavaliers wins");
  await at(page, "away").click();
  await expect(at(page, "odds")).toHaveText("2.15");
  await expect(at(page, "grid")).toContainText("Knicks loses");
  await at(page, "home").click();
  await expect(at(page, "ml")).toBeEnabled();
  await expect(at(page, "both")).toBeDisabled();
  await at(page, "note").click();
  await expect(at(page, "reason")).toHaveText("Brunson is out, Cavs had two days off");
  await at(page, "sure-4").click();
  // odds typed over the bar's
  await at(page, "odds").click();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("1,85");
  await page.keyboard.press("Enter");
  await expect(at(page, "odds")).toHaveText("1.85");
  if (process.env.SHOT) await w(page).screenshot({ path: `${process.env.SHOT}-angle-1.png` });
  // a click in it never picks the card, and no key was taken for a tool
  expect(await page.evaluate(() => (window as any).editor.getSelectedShapeIds())).toEqual([]);

  await at(page, "ml").click();
  await expect(lines(page)).toHaveText([/ML.*Cavaliers ML.*1\.85.*Planned/]);
  expect(p.puts).toHaveLength(1);
  const id = p.puts[0]!.id;
  expect(p.puts[0]).toMatchObject({ selection: "Cavaliers ML", odds: 1.85, date: DAY, game: NAME, reason: "Brunson is out, Cavs had two days off", choice: "ML", confidence: 4 });
  expect(p.puts[0]!.board).toBe(`${new URL(page.url()).origin}/?game=${GAME}`);
  expect(context.pages()).toHaveLength(1);
  // the same one twice: not while it waits
  await expect(at(page, "ml")).toBeDisabled();
  await expect(lines(page).getByTestId("angle-link")).toHaveAttribute("href", `/bets?place=${id}`);

  // placed, then the game starts, then won: seen when the tab comes back
  const says = async (what: object, label: string) => {
    p.said[id] = what;
    await page.clock.fastForward(31_000);
    await tabBack(page);
    await expect(lines(page).getByTestId("angle-state")).toHaveText([label]);
  };
  await says(placed(id, "pending"), "Open");
  await expect(lines(page).getByTestId("angle-link")).toHaveAttribute("href", `/bets?sel=bet%3Ab-${id}`);
  // an undo of what was typed before leaves the bet as bettracker has it
  await page.keyboard.press("Control+z");
  await expect(at(page, "odds")).toHaveText("1.72");
  await expect(lines(page).getByTestId("angle-state")).toHaveText(["Open"]);
  await page.clock.fastForward("08:00:00");
  await expect(lines(page).getByTestId("angle-state")).toHaveText(["LIVE"]);
  await says(placed(id, "won"), "Won");

  // over: a reload shows it and asks nothing; ⟳ does
  await whiteboardSaved(page, GAME_DB);
  p.asked.length = 0;
  await page.reload();
  await expect(lines(page).getByTestId("angle-state")).toHaveText(["Won"], { timeout: 20_000 });
  expect(p.asked).toEqual([]);
  await at(page, "refresh").click();
  await expect.poll(() => p.asked).toEqual([id]);
  if (process.env.SHOT) await w(page).screenshot({ path: `${process.env.SHOT}-angle-2.png` });
});

test("GT-111: Edge puts the reason on the plan and opens the plan in a new tab; Both makes two picks apart; two cards on a board, a copy starts with no bets", async ({ page, context }) => {
  await game(page);
  const p = await planOf(page);
  await openGameBoard(page);
  await add(page);
  await at(page, "home").click();
  await why(page, "Mitchell drives free");
  const opened = context.waitForEvent("page");
  await at(page, "edge").click();
  const tab = await opened;
  expect(tab.url()).toMatch(/\/bets\?tab=planned$/);
  await tab.close();
  await expect(lines(page)).toHaveText([/Edge.*Mitchell drives free.*Planned/]);
  expect(p.puts.map((x) => [x.selection, x.odds, x.choice, x.reason, x.confidence])).toEqual([["Mitchell drives free", null, "Edge", "Mitchell drives free", null]]);
  await expect(at(page, "both")).toBeDisabled();

  // a copy: the same words, no bets
  await page.evaluate(() => {
    const e = (window as any).editor;
    const s = e.getCurrentPageShapes()[0];
    e.duplicateShapes([s.id], { x: 420, y: 0 });
    e.selectNone();
  });
  await expect(w(page)).toHaveCount(2);
  const copy = w(page).filter({ hasNot: page.getByTestId("angle-line") });
  await expect(copy).toHaveCount(1);
  p.puts.length = 0;
  await copy.getByTestId("angle-both").click();
  await expect(lines(page)).toHaveCount(3);
  expect(p.puts.map((x) => [x.selection, x.choice])).toEqual([["Cavaliers ML", "Both"], ["Mitchell drives free", "Both"]]);
  expect(new Set(p.puts.map((x) => x.id)).size).toBe(2);
  expect(context.pages()).toHaveLength(1);
  // a card deleted and brought back has its bets
  await page.evaluate(() => {
    const e = (window as any).editor;
    e.markHistoryStoppingPoint("delete");
    e.deleteShapes(e.getCurrentPageShapes().map((s: any) => s.id));
  });
  await expect(w(page)).toHaveCount(0);
  await page.keyboard.press("Control+z");
  await expect(lines(page)).toHaveCount(3);
  // taken off the plan in bettracker
  p.plan.clear();
  await page.clock.fastForward(31_000);
  await tabBack(page);
  await expect(lines(page).getByTestId("angle-state")).toHaveText(["Taken off", "Taken off", "Taken off"]);
});

test("GT-111: bettracker silent, or silent half way through Both: it says so and nothing stays on the plan; logged out it says that", async ({ page }) => {
  await game(page);
  const p = await planOf(page);
  await openGameBoard(page);
  await add(page);
  await at(page, "home").click();
  await why(page, "Mitchell drives free");
  p.down = true;
  await at(page, "ml").click();
  await expect(at(page, "message")).toHaveText("bettracker did not answer, so nothing was planned. Try again.");
  await expect(lines(page)).toHaveCount(0);

  // the first pick arrives, the second does not
  p.down = false;
  p.puts.length = 0;
  p.downAfter = 1;
  await at(page, "both").click();
  await expect(at(page, "message")).toContainText("nothing was planned");
  await expect(lines(page)).toHaveCount(0);
  expect(p.puts).toHaveLength(2);
  await expect.poll(() => [...p.plan.keys()]).toEqual([]);
  expect(p.deleted).toEqual(expect.arrayContaining(p.puts.map((x) => x.id)));
  await expect.poll(() => page.evaluate(() => localStorage.getItem("gauntlet:angle:take-back"))).toBe("[]");

  // silent for the taking back too: done when the tab comes back
  p.puts.length = 0;
  p.deleted.length = 0;
  p.downAfter = 1;
  await page.context().route("**/bets/api/planned-bets", (r) => (r.request().method() === "DELETE" ? r.abort("connectionrefused") : r.fallback()));
  await at(page, "both").click();
  await expect(at(page, "message")).toContainText("nothing was planned");
  expect([...p.plan.keys()]).toHaveLength(1);
  await page.context().route("**/bets/api/planned-bets", async (r) => {
    if (r.request().method() !== "DELETE") return r.fallback();
    p.plan.delete(r.request().postDataJSON().id);
    return r.fulfill({ json: {} });
  });
  await tabBack(page);
  await expect.poll(() => [...p.plan.keys()]).toEqual([]);

  p.status = 401;
  await at(page, "ml").click();
  await expect(at(page, "message")).toContainText("wants your password first");
  await expect(at(page, "login")).toHaveAttribute("href", "/bets/login");
  p.status = 0;
  p.downAfter = Infinity;
  await at(page, "both").click();
  await expect(lines(page)).toHaveCount(2);
  await expect(at(page, "message")).toHaveCount(0);
});

test("GT-111: the button is on game boards only, the box follows the words, and a saved board shows the card as it was", async ({ page }) => {
  await game(page);
  const p = await planOf(page);
  await page.goto("/");
  await page.waitForFunction(() => "editor" in window);
  await expect(page.getByTestId("tools.plays")).toBeVisible();
  await expect(page.getByTestId("tools.angle")).toHaveCount(0);
  await openGameBoard(page);
  await useTestFolder(page);
  await add(page);
  const boxed = async () => {
    const [s] = await shapes(page);
    const b = (await w(page).boundingBox())!;
    return Math.max(Math.abs(b.width - s.props.w), Math.abs(b.height - s.props.h));
  };
  await expect.poll(boxed).toBeLessThan(1);
  await at(page, "away").click();
  await why(page, "The Knicks move the ball better without one man holding it, and the Cavs can not guard five shooters at once. ".repeat(2).trim());
  await expect.poll(boxed).toBeLessThan(1);
  expect(await w(page).evaluate((el) => [...el.querySelectorAll("*")].filter((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== "inline").map((x) => x.className))).toEqual([]);
  await at(page, "ml").click();
  await expect(lines(page)).toHaveCount(1);
  // a drag that starts on a button moves the card
  const [from] = await shapes(page);
  const b = (await at(page, "both").boundingBox())!;
  await page.mouse.move(b.x + 20, b.y + 8);
  await page.mouse.down();
  await page.mouse.move(b.x + 90, b.y + 48, { steps: 6 });
  await page.mouse.up();
  const [to] = await shapes(page);
  expect(to.x - from.x).toBeGreaterThan(40);
  expect(p.puts).toHaveLength(1);

  // read only, as Saved boards draws it: the words and the bets, nothing to press, nothing asked
  p.asked.length = 0;
  await page.evaluate(() => (window as any).editor.updateInstanceState({ isReadonly: true }));
  await expect(at(page, "both")).toHaveCount(0);
  await expect(at(page, "home")).toBeDisabled();
  await expect(lines(page)).toHaveText([/Knicks ML.*Planned/]);
  await page.clock.fastForward(31_000);
  await tabBack(page);
  await page.waitForTimeout(300);
  expect(p.asked).toEqual([]);
});

test("GT-111: with the real bettracker: Both puts two picks on its plan; one placed there is Open on the card", async ({ page }) => {
  test.skip(!process.env.BETS_PASSWORD, "needs the local bettracker's test password (npm run e2e)");
  await game(page);
  const real = await realBets(page);
  await openGameBoard(page);
  await add(page);
  const reason = `GT111 ${Date.now()}`;
  let ids: string[] = [];
  try {
    await at(page, "home").click();
    await why(page, reason);
    await at(page, "sure-3").click();
    await at(page, "both").click();
    await expect(lines(page)).toHaveCount(2, { timeout: 20_000 });
    ids = (await shapes(page))[0].props.picks.map((x: any) => x.id);
    const day = (await (await page.request.get(`/bets/api/planned?date=${DAY}`)).json()) as { picks: { id: string; text: string; odds: string }[] };
    expect(day.picks.filter((x) => ids.includes(x.id)).map((x) => x.text)).toEqual(["Cavaliers ML", reason]);
    // placed as bettracker's own form does: the bet carries the pick's id
    const [bet1] = await real.make([bet(DAY, "Cavaliers ML", { angle: { pick: ids[0], reason, choice: "Both" }, confidence: 3 })]);
    await page.request.delete("/bets/api/planned-bets", { data: { id: ids[0], bet: bet1 } });
    await page.clock.fastForward(31_000);
    await tabBack(page);
    // the server goes by the real day: once the game day is past, the one still on the plan is "Not placed"
    await expect(lines(page).getByTestId("angle-state")).toHaveText(["Open", /^(Planned|Not placed)$/], { timeout: 20_000 });
  } finally {
    for (const id of ids) await page.request.delete("/bets/api/planned-bets", { data: { id } });
    await real.cleanUp();
  }
});
