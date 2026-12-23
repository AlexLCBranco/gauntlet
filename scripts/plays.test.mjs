import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { eventOf, handlePlays, scoreboardUrl, shortenPlays, shotWords, summaryUrl } from "../api/_lib/plays.js";

// GT-92: ESPN's plays of a game made short, from two whole saved games (asked 2026-12-23; only the fields that are read).
const saved = (id) => JSON.parse(readFileSync(new URL(`../src/plays/fixtures/espn-${id}.json`, import.meta.url), "utf8"));
const GAMES = ["401910160", "401910171"];
const res = () => {
  const r = { headers: {}, statusCode: 0, body: "", setHeader: (k, v) => void (r.headers[k] = v), end: (b) => void (r.body = b) };
  return r;
};
const of = (g, name, stat) => {
  const p = [...g.away.players, ...g.home.players].find((x) => x.full === name);
  return g.plays.filter((x) => x.who === p.id && x.stat === stat).map((x) => `Q${x.q} ${x.clock} ${x.what}`);
};

test("in both games every player's assists, rebounds, steals and blocks are as many as in the box score", () => {
  for (const id of GAMES) {
    const g = shortenPlays(saved(id));
    assert.equal(g.state, "final");
    assert.equal(g.event, id);
    for (const p of [...g.away.players, ...g.home.players])
      for (const stat of ["ast", "reb", "stl", "blk"]) assert.equal(g.plays.filter((x) => x.who === p.id && x.stat === stat).length, p.n[stat], `${p.full} ${stat}`);
    assert.ok(g.plays.every((x) => x.at > 0 && x.what && x.what !== "Rebound"));
    assert.ok(JSON.stringify(g).length < 30_000);
  }
});

test("the copy the widget's own tests read is what is made now", () => {
  assert.deepEqual(JSON.parse(readFileSync(new URL("../src/plays/fixtures/answer-401910160.json", import.meta.url), "utf8")), { ...shortenPlays(saved(GAMES[0])), read: 1 });
});

test("steals, blocks and rebounds say what happened", () => {
  const g = shortenPlays(saved(GAMES[0]));
  assert.equal(of(g, "Sam Merrill", "stl")[0], "Q1 8:47 Bad pass by Kolek");
  assert.equal(of(g, "James Harden", "blk")[0], "Q1 6:34 Knecht's layup, 2 ft");
  const rebounds = of(g, "Evan Mobley", "reb");
  assert.match(rebounds[0], /^Q1 11:35 \w+'s missed /);
  // ESPN's own order, not the clock's or the time of day's
  const order = saved(GAMES[0]).plays.map((p) => p.id);
  assert.deepEqual(g.plays.map((p) => order.indexOf(p.id)), g.plays.map((p) => order.indexOf(p.id)).sort((a, b) => a - b));
});

test("shots in plain words", () => {
  assert.equal(shotWords("A makes 24-foot three point jumper (B assists)"), "3-pointer, 24 ft");
  assert.equal(shotWords("A makes 3-foot alley oop dunk"), "dunk, 3 ft");
  assert.equal(shotWords("A misses 12-foot step back jumpshot"), "2-pointer, 12 ft");
  assert.equal(shotWords("A misses free throw 2 of 2"), "free throw");
  assert.equal(shotWords("A misses heave jump shot"), "2-pointer");
});

test("before the start, live, put off; an answer that lost its plays is no answer", () => {
  const as = (type, more = {}) => {
    const j = { ...saved(GAMES[0]), ...more };
    j.header.competitions[0].status.type = type;
    return shortenPlays(j);
  };
  const before = as({ state: "pre", completed: false }, { plays: undefined, boxscore: {} });
  assert.deepEqual([before.state, before.plays, before.away.players], ["before", [], []]);
  assert.equal(before.tip, Date.parse("2026-12-22T00:00Z"));
  assert.equal(as({ state: "in", completed: false }).state, "live");
  assert.equal(as({ state: "post", completed: false }, { plays: [], boxscore: {} }).state, "off");
  assert.equal(as({ state: "in", completed: false }, { plays: [] }), null);
  assert.equal(shortenPlays({}), null);
  assert.equal(shortenPlays(null), null);
});

test("the address finds ESPN's game by the day and the teams, asks it straight once its id is known, and says how long to keep it", async () => {
  const board = { events: [{ id: "1", competitions: [{ competitors: [{ homeAway: "home", team: { abbreviation: "NY" } }, { homeAway: "away", team: { abbreviation: "CLE" } }] }] }, { id: GAMES[0], competitions: saved(GAMES[0]).header.competitions }] };
  assert.equal(eventOf(board, "NY", "CLE"), GAMES[0]);
  assert.equal(eventOf(board, "NY", "BOS"), "");
  const asked = [];
  const game = saved(GAMES[0]);
  const fetchImpl = async (url) => (asked.push(url), { ok: true, json: async () => (url.includes("scoreboard") ? board : game) });
  const ask = async (q, f = fetchImpl) => {
    const r = res();
    await handlePlays({ url: `/api/plays?${q}` }, r, { fetchImpl: f, now: () => 77 });
    return [r.statusCode, JSON.parse(r.body), r.headers["cache-control"]];
  };
  const [status, body, cache] = await ask("day=2026-12-21&away=NY&home=CLE");
  assert.deepEqual([status, body.event, body.read, cache], [200, GAMES[0], 77, "public, max-age=0, s-maxage=600"]);
  assert.deepEqual(asked, [scoreboardUrl("2026-12-21"), summaryUrl(GAMES[0])]);
  assert.match(asked[0], /dates=20261221$/);

  asked.length = 0;
  game.header.competitions[0].status.type = { state: "in", completed: false };
  assert.equal((await ask(`day=2026-12-21&away=NY&home=CLE&event=${GAMES[0]}`))[2], "public, max-age=0, s-maxage=20");
  assert.deepEqual(asked, [summaryUrl(GAMES[0])]);

  assert.equal((await ask("day=2026-12-21&away=NY&home=BOS"))[0], 404);
  // another game than the one asked for is never passed off as it
  assert.equal((await ask(`day=2026-12-21&away=NY&home=BOS&event=${GAMES[0]}`))[0], 502);
  assert.equal((await ask("day=2026-12-21&away=ny&home=CLE"))[0], 400);
  assert.equal((await ask("day=2026-12-21&away=NY&home=CLE&event=../x"))[0], 400);
  for (const f of [async () => ({ ok: false, status: 503 }), async () => Promise.reject(new Error("down"))]) assert.deepEqual((await ask("day=2026-12-21&away=NY&home=CLE", f)).slice(0, 3).filter((x) => typeof x !== "object"), [502, "no-store"]);
});
