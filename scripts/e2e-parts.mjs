// The full check's parts and how they are run (scripts/e2e-all.mjs starts the servers and calls this). GT-118.
//
// The e2e files are dealt out by the first letter of their name, so a new file is in a part by itself.
// `minutes` is each part's time limit: twice the slowest of three runs, no two parts at once (the times are in
// CLAUDE.md, "Test runs"). A part over it is stopped and named, the next one starts, and nothing is run again.

import { spawn, spawnSync } from "node:child_process";

export const PARTS = [
  { name: "unit", minutes: 2 },
  { name: "e2e a-c", letters: "a-c", minutes: 14 },
  { name: "e2e d-h", letters: "d-h", minutes: 14 },
  { name: "e2e i-o", letters: "i-o", minutes: 21 },
  { name: "e2e p-r", letters: "p-r", minutes: 27 },
  { name: "e2e s", letters: "s-s", minutes: 20 },
  { name: "e2e t-z", letters: "t-z", minutes: 6 },
  // The speed tests measure frame times: last, and alone.
  { name: "speed", minutes: 12 },
];

const isSpeed = (file) => /^perf.*\.e2e\.ts$/.test(file);

/** The files of e2e/ → { part name: its test files }. Throws when a test file is in no part. */
export function dealOut(files, parts = PARTS) {
  const dealt = Object.fromEntries(parts.filter((p) => p.name !== "unit").map((p) => [p.name, []]));
  for (const file of files.filter((f) => f.endsWith(".e2e.ts")).sort()) {
    const part = isSpeed(file) ? parts.find((p) => p.name === "speed") : parts.find((p) => p.letters && file[0].toLowerCase() >= p.letters[0] && file[0].toLowerCase() <= p.letters[2]);
    if (!part) throw new Error(`e2e/${file} is in no part of the full check (scripts/e2e-parts.mjs)`);
    dealt[part.name].push(file);
  }
  return dealt;
}

const min = (ms) => (ms / 60_000).toFixed(1);

/** Stops a program and everything it started, for certain. */
function killTree(child) {
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore", windowsHide: true });
  else {
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch {
      // it ended already
    }
  }
}

/** Runs one part ({ name, minutes, cmd, args, env, shell }) → { name, ok, stopped, ms }. */
export function runPart(part, { cwd, running, stdio = "inherit" } = {}) {
  const from = Date.now();
  return new Promise((done) => {
    let stopped = false;
    const child = spawn(part.cmd, part.args, { cwd, stdio, shell: part.shell ?? false, windowsHide: true, detached: process.platform !== "win32", env: { ...process.env, ...part.env } });
    running?.add(child);
    const timer = setTimeout(() => {
      stopped = true;
      killTree(child);
    }, part.minutes * 60_000);
    const end = (ok) => {
      clearTimeout(timer);
      running?.delete(child);
      done({ name: part.name, ok: ok && !stopped, stopped, ms: Date.now() - from });
    };
    child.on("error", () => end(false));
    child.on("exit", (code) => end(code === 0));
  });
}

/**
 * The full check: `start` starts the servers, every part runs once, one after the other, `stop` stops the servers
 * however it ends. → true when every part passed.
 *   parts(site): the parts to run; afterStopped(): called after a part was stopped at its limit.
 */
export async function runAll({ start, stop, parts, afterStopped, log = console.log, cwd, stdio, running = new Set() }) {
  const from = Date.now();
  const results = [];
  let error;
  try {
    const list = parts(await start());
    for (const [i, part] of list.entries()) {
      log(`\n=== part ${i + 1} of ${list.length}: ${part.name} (limit ${part.minutes} min)`);
      const r = await runPart(part, { cwd, running, stdio });
      results.push(r);
      log(r.stopped ? `=== ${r.name}: STOPPED at its limit of ${part.minutes} min` : `=== ${r.name}: ${r.ok ? "passed" : "FAILED"} in ${min(r.ms)} min`);
      if (r.stopped) afterStopped?.();
    }
  } catch (e) {
    error = e;
  } finally {
    for (const child of running) killTree(child);
    stop();
  }
  if (error) log(`The full check could not go on: ${error.message}`);
  log(`\nParts: ${results.map((r) => `${r.name} ${min(r.ms)} min${r.ok ? "" : r.stopped ? " (STOPPED at its limit)" : " (FAILED)"}`).join(" · ")}`);
  const ok = !error && results.length > 0 && results.every((r) => r.ok);
  log(`full check ${Math.round((Date.now() - from) / 60_000)} min: ${ok ? "everything passed" : "NOT passed"}`);
  return ok;
}

/** Playwright's JSON reports → how many tests passed, which failed, and the slowest ones. */
export function readReports(reports, slowest = 10) {
  const tests = [];
  const walk = (suite) => {
    for (const s of suite.specs ?? [])
      for (const t of s.tests)
        tests.push({ at: `${s.file}:${s.line}`, title: s.title, status: t.status, seconds: Math.round(t.results.reduce((sum, r) => sum + r.duration, 0) / 1000) });
    (suite.suites ?? []).forEach(walk);
  };
  for (const report of reports) (report.suites ?? []).forEach(walk);
  const ran = tests.filter((t) => t.status !== "skipped");
  return {
    ran: ran.length,
    passed: ran.filter((t) => t.status !== "unexpected").length,
    failed: ran.filter((t) => t.status === "unexpected"),
    slowest: [...ran].sort((a, b) => b.seconds - a.seconds).slice(0, slowest),
  };
}
