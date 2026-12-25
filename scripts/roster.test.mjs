import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { handleRoster, rosterAnswer, shortNames, teamRoster } from "../api/_lib/roster.js";

// GT-81: Hoop Rotations' team file made short, by its own roster panel's rules. The saved copy: the Knicks' and the
// Cavaliers' files of 2026-12-22, only their own players and the fields that are read.
const saved = JSON.parse(readFileSync(new URL("../src/rosters/fixtures/rotations.json", import.meta.url), "utf8"));
const pl = (id, team, min = 600, played = true) => ({ id, name: `P${id} Last${id}`, team, played, min: played ? min : 0 });

test("the same answers as rotationkit's own roster test (its tests/roster.test.ts)", () => {
  // 1 stays with AAA; 2 is traded AAA → BBB; 3 joins AAA from BBB; 4 is only ever inactive for AAA; 5 never plays
  const inactive = [{ id: 4, name: "P4 Last4", team: "AAA" }];
  const games = [
    { id: "0022500001", players: [pl(1, "AAA", 1800), pl(2, "AAA", 1200), pl(3, "BBB", 900), pl(5, "AAA", 0, false)], inactive },
    { id: "0022500002", players: [pl(1, "AAA", 2000), pl(2, "BBB", 1500), pl(3, "AAA", 600)], inactive },
    // the play-offs don't count
    { id: "0042500001", players: [pl(5, "AAA", 2400)], inactive },
  ];
  const teams = { 1: ["AAA"], 2: ["AAA", "BBB"], 3: ["BBB", "AAA"], 5: ["AAA"] };
  const r = teamRoster(games, "AAA", (id) => teams[id] ?? []);
  assert.deepEqual(r.map((x) => x.id), [1, 3, 4, 5]);
  assert.deepEqual(r[0], { id: 1, name: "Last1", full: "P1 Last1", gp: 2, min: 31.667 });
  assert.deepEqual([r[3].gp, r[3].min], [0, 0]);
});

test("short names: the family name, the initial when two share it, the full name when that is still two", () => {
  const of = (...full) => [...shortNames(full.map((name, id) => ({ id, name }))).values()];
  assert.deepEqual(of("Franz Wagner", "Moritz Wagner", "Paolo Banchero"), ["F. Wagner", "M. Wagner", "Banchero"]);
  assert.deepEqual(of("Jalen Williams", "Jaylin Williams"), ["Jalen Williams", "Jaylin Williams"]);
  assert.deepEqual(of("Craig Porter Jr.", "Jalen Brunson"), ["Porter", "Brunson"]);
});

test("the saved Knicks and Cavaliers: 17 and 19 players, Brunson on top with 35.3 minutes over 28 games", () => {
  const nyk = rosterAnswer(saved.teams.NYK, saved.players, "2026-27", "NYK").players;
  const cle = rosterAnswer(saved.teams.CLE, saved.players, "2026-27", "CLE").players;
  assert.deepEqual([nyk.length, cle.length], [17, 19]);
  assert.deepEqual([nyk[0].name, nyk[0].gp, nyk[0].min.toFixed(1)], ["Brunson", 28, "35.3"]);
  assert.equal(cle.at(-1).full, "Nae'Qwan Tomlin");
  assert.ok(nyk.some((p) => p.full === "Pacôme Dadiet"));
});

test("GT-87: the team's games go with it: day, away and home team; no preseason", () => {
  const nyk = rosterAnswer(saved.teams.NYK, saved.players, "2026-27", "NYK").games;
  assert.equal(nyk.length, 29);
  assert.deepEqual(
    nyk.filter((g) => g.includes("CLE")).map((g) => g[1]),
    ["2026-11-07", "2026-11-11", "2026-11-25", "2026-12-21"],
  );
  assert.deepEqual(nyk.at(-1), ["0022600411", "2026-12-21", "NYK", "CLE"]);
  const pre = { id: "0012600001", date: "2026-10-05", away: { tri: "NYK" }, home: { tri: "CLE" }, players: [] };
  assert.deepEqual(rosterAnswer([pre, { id: "0022600009", players: [] }], [], "2026-27", "NYK").games, []);
});

const ask = async (url, fetchImpl) => {
  const r = { headers: {}, setHeader: (k, v) => void (r.headers[k] = v), end: (b) => void (r.body = JSON.parse(b)) };
  await handleRoster({ url }, r, { fetchImpl });
  return r;
};
test("the site's answer: two files read, kept 10 minutes; no answer or another kind of answer is a 502 that is not kept", async () => {
  const asked = [];
  const ok = await ask("/api/roster?season=2026-27&team=NYK", async (u) => (asked.push(u), Response.json(u.endsWith("players.json") ? saved.players : saved.teams.NYK)));
  assert.equal(ok.statusCode, 200);
  assert.match(ok.headers["cache-control"], /s-maxage=600/);
  assert.equal(ok.body.players.length, 17);
  assert.deepEqual(asked, ["https://rotationkit.vercel.app/data/2026-27/teams/NYK.json", "https://rotationkit.vercel.app/data/2026-27/players.json"]);
  for (const f of [async () => new Response("", { status: 404 }), async () => Promise.reject(new Error("down")), async () => new Response("<html>"), async () => Response.json({ other: 1 })]) {
    const bad = await ask("/api/roster?season=2026-27&team=NYK", f);
    assert.equal(bad.statusCode, 502);
    assert.equal(bad.headers["cache-control"], "no-store");
  }
});

test("anything but a season and a team is refused, and asks nothing", async () => {
  for (const q of ["", "?season=2026-27", "?season=2026-27&team=../x", "?season=../..&team=NYK"]) {
    const r = await ask(`/api/roster${q}`, () => assert.fail("asked"));
    assert.equal(r.statusCode, 400);
  }
});

test("GT-95: each player has one mark for each of the team's games: Brunson played the three against Cleveland before 21 December", () => {
  const r = rosterAnswer(saved.teams.NYK, saved.players, "2026-27", "NYK");
  for (const p of r.players) assert.match(p.on, /^[01]{29}$/);
  const brunson = r.players.find((p) => p.full === "Jalen Brunson").on;
  assert.equal([...brunson].filter((x) => x === "1").length, 28);
  assert.deepEqual(r.games.map((g, i) => (g.includes("CLE") ? brunson[i] : "")).join("").slice(0, 3), "111");
});
