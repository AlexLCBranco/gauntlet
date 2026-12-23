// The full check (GT-118) with stand-in parts and a stand-in server: small node programs, no browser, no app.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { dealOut, PARTS, readReports, runAll } from "./e2e-parts.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const node = (name, code, minutes = 1) => ({ name, minutes, cmd: process.execPath, args: ["-e", code] });
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
async function gone(pid) {
  for (let i = 0; i < 100 && alive(pid); i++) await new Promise((r) => setTimeout(r, 100));
  return !alive(pid);
}

/** Runs the full check on stand-ins → what it printed, its answer, the server's pid and how often it was stopped. */
async function check(parts, startFails) {
  const lines = [];
  let server;
  let stops = 0;
  let starts = 0;
  const ok = await runAll({
    start: async () => {
      starts++;
      server = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore", windowsHide: true });
      if (startFails) throw new Error("the build failed");
      return "http://localhost:1";
    },
    stop: () => {
      stops++;
      server.kill("SIGKILL");
    },
    parts: typeof parts === "function" ? parts : () => parts,
    log: (l) => lines.push(l),
    stdio: "ignore",
  });
  return { ok, out: lines.join("\n"), server: server.pid, stops, starts };
}

test("every part passes: the check passes, says its minutes, starts the servers once and stops them", async () => {
  const r = await check([node("one", ""), node("two", "")]);
  assert.equal(r.ok, true);
  assert.match(r.out, /one: passed[\s\S]*two: passed/);
  assert.match(r.out, /^full check \d+ min: everything passed$/m);
  assert.deepEqual([r.starts, r.stops], [1, 1]);
  assert.ok(await gone(r.server));
});

test("a part over its limit is stopped with all it started, named, and not run again; the next part still runs; the check fails", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "gauntlet-parts-"));
  try {
    const slow = `const fs = require("fs"); const c = require("child_process").spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" });
      fs.appendFileSync(${JSON.stringify(path.join(dir, "slow"))}, c.pid + "\\n"); setInterval(() => {}, 1000)`;
    const after = `require("fs").writeFileSync(${JSON.stringify(path.join(dir, "after"))}, "ran")`;
    const r = await check([node("slow part", slow, 0.05), node("next part", after)]);
    assert.equal(r.ok, false);
    assert.match(r.out, /slow part: STOPPED at its limit/);
    assert.match(r.out, /next part: passed/);
    assert.match(r.out, /^full check \d+ min: NOT passed$/m);
    assert.ok(existsSync(path.join(dir, "after")));
    const pids = readFileSync(path.join(dir, "slow"), "utf8").trim().split("\n");
    assert.equal(pids.length, 1, "the slow part ran more than once");
    assert.ok(await gone(Number(pids[0])), "a program the slow part started is still running");
    assert.ok(await gone(r.server));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
});

test("a failed part is named and the check fails; the servers are stopped", async () => {
  const r = await check([node("bad", "process.exit(3)"), node("good", "")]);
  assert.equal(r.ok, false);
  assert.match(r.out, /bad: FAILED/);
  assert.match(r.out, /good: passed/);
  assert.ok(await gone(r.server));
});

test("the servers are stopped and the minutes said also when the start or a part cannot be run", async () => {
  for (const r of [
    await check([node("one", "")], true),
    await check([{ name: "no such program", minutes: 1, cmd: "gauntlet-no-such-program", args: [] }]),
    await check(() => {
      throw new Error("no parts");
    }),
  ]) {
    assert.equal(r.ok, false);
    assert.equal(r.stops, 1);
    assert.match(r.out, /^full check \d+ min: NOT passed$/m);
    assert.ok(await gone(r.server));
  }
});

test("every e2e file is in one part, the speed tests are alone in the last one, and a file no part takes is an error", () => {
  const files = readdirSync(path.join(ROOT, "e2e")).filter((f) => f.endsWith(".e2e.ts"));
  const dealt = dealOut(files);
  assert.deepEqual(Object.values(dealt).flat().sort(), [...files].sort());
  assert.equal(PARTS.at(-1).name, "speed");
  assert.deepEqual(dealt.speed, files.filter((f) => f.startsWith("perf")).sort());
  for (const [name, list] of Object.entries(dealt)) assert.ok(list.length, `${name} has no files`);
  // a new file, whatever its first letter
  for (const l of "abcdefghijklmnopqrstuvwxyz") assert.equal(Object.values(dealOut([`${l}new.e2e.ts`])).flat().length, 1, l);
  assert.throws(() => dealOut(["9new.e2e.ts"]), /9new\.e2e\.ts is in no part/);
});

test("the time limit of the whole command leaves room for every part's own limit and the build", () => {
  const cmd = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")).scripts["e2e:all"];
  const whole = Number(/full-check\.mjs --limit (\d+) "node scripts\/e2e-all\.mjs"/.exec(cmd)?.[1]);
  const sum = PARTS.reduce((n, p) => n + p.minutes, 0);
  assert.ok(whole >= sum + 15, `${whole} min for parts of ${sum} min together`);
});

test("the reports of the parts: how many passed, which failed, the slowest first; skipped tests are not counted", () => {
  const spec = (title, line, status, ...ms) => ({ title, file: "a.e2e.ts", line, tests: [{ status, results: ms.map((duration) => ({ duration })) }] });
  const r = readReports(
    [
      { suites: [{ specs: [spec("quick", 1, "expected", 1000)], suites: [{ specs: [spec("broken", 2, "unexpected", 5000), spec("not here", 3, "skipped", 0)] }] }] },
      { suites: [{ specs: [spec("slow", 4, "expected", 90_000)] }] },
    ],
    2,
  );
  assert.deepEqual([r.ran, r.passed], [3, 2]);
  assert.deepEqual(r.failed.map((t) => `${t.at} ${t.title}`), ["a.e2e.ts:2 broken"]);
  assert.deepEqual(r.slowest.map((t) => [t.title, t.seconds]), [["slow", 90], ["broken", 5]]);
});
