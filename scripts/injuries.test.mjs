import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { handleInjuries, shorten, statusOf } from "../api/_lib/injuries.js";

// GT-80: ESPN's list made short, from a saved copy (asked 2026-12-22; six teams, only the fields that are read).
const saved = () => JSON.parse(readFileSync(new URL("../src/injuries/fixtures/espn-injuries.json", import.meta.url), "utf8"));
const res = () => {
  const r = { headers: {}, statusCode: 0, body: "", setHeader: (k, v) => void (r.headers[k] = v), end: (b) => void (r.body = b) };
  return r;
};

test("a saved copy of ESPN's list becomes short lines: status, reason, when it changed, expected back", () => {
  const got = shorten(saved());
  assert.equal(got.players.length, 29);
  const of = (name) => got.players.find((p) => p.full === name);
  assert.deepEqual(of("Jalen Brunson"), { id: "3934672", team: "NY", name: "J. Brunson", full: "Jalen Brunson", status: "out", why: "wrist soreness", at: "2026-12-21T22:55:00.000Z", back: "2026-12-23" });
  assert.equal(of("Naji Marshall").status, "questionable");
  // ESPN's status says "Out", its own note and mark say otherwise
  assert.equal(of("De'Anthony Melton").status, "questionable");
  assert.equal(of("Neemias Queta").status, "maybe");
  assert.equal(of("Joel Embiid").why, "ankle sprain");
  assert.ok(JSON.stringify(got).length < 8000);
});

test("questionable, doubtful and probable come only from a note that says it of him now", () => {
  const gtd = (shortComment, status = "Out") => statusOf({ status, shortComment, details: { fantasyStatus: { abbreviation: "GTD" } } });
  assert.equal(gtd("Biberovic (heel) is listed as doubtful for Tuesday's game."), "doubtful");
  assert.equal(gtd("De Larrea is probable for Tuesday's game."), "probable");
  assert.equal(gtd("Smith, who was questionable, has been ruled out."), "out");
  assert.equal(gtd("Adams won't play Sunday.", "Day-To-Day"), "maybe");
  assert.equal(statusOf({ status: "Out", shortComment: "Brunson is questionable to return this month.", details: { fantasyStatus: { abbreviation: "OUT" } } }), "out");
});

test("an answer that is not ESPN's list is never passed off as nobody hurt", () => {
  assert.equal(shorten({}), null);
  assert.equal(shorten(null), null);
  assert.equal(shorten({ injuries: [{ injuries: [{ player: "new shape" }] }] }), null);
  assert.deepEqual(shorten({ injuries: [] }).players, []);
});

test("the site's answer: kept 3 minutes; ESPN down is a 502 that is not kept", async () => {
  const ok = res();
  await handleInjuries({}, ok, { fetchImpl: async () => Response.json(saved()) });
  assert.equal(ok.statusCode, 200);
  assert.match(ok.headers["cache-control"], /s-maxage=180/);
  assert.equal(JSON.parse(ok.body).players.length, 29);
  for (const fetchImpl of [async () => new Response("", { status: 503 }), async () => Promise.reject(new Error("down")), async () => new Response("<html>")]) {
    const bad = res();
    await handleInjuries({}, bad, { fetchImpl });
    assert.equal(bad.statusCode, 502);
    assert.equal(bad.headers["cache-control"], "no-store");
  }
});
