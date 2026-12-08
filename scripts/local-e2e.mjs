// Runs the e2e tests against the gauntlet site on localhost, before a push.
//
//   node scripts/local-e2e.mjs                                # every e2e: this repo's, then Linkkit's
//   node scripts/local-e2e.mjs gauntlet                       # only this repo's (the canvas)
//   node scripts/local-e2e.mjs linkkit e2e/held.e2e.ts        # some of Linkkit's
//
// Builds the canvas (`npm run build`, served from `dist/` as on Vercel),
// starts Linkkit's and Boardkit's dev servers, calendarkit's and footykit's
// builds (`npm run build && npm run preview`, served under /calendar/ on 4180
// and /football/ on 4190, for the Slate widgets) and bettracker's build
// (under /bets/ on 4200, an empty database and a test password) from their checkouts (whatever branch each has checked
// out: check it out first), unless one already listens on its port, then this repo's proxy (`dev-proxy.mjs`, the same
// rewrites as production), then Playwright in each repo with BRIDGE_SITE
// pointing at the proxy. Stops what it started when the tests end, also
// when they fail or the run is stopped (Ctrl+C), then checks that no test
// browser is left running (scripts/leftovers.mjs: any found is listed and
// stopped), and exits non-zero if any suite failed. Every browser runs
// headless; `--headed` (passed on to Playwright) shows them.
//
// Folders and ports: LINKKIT_DIR, BOARDKIT_DIR, CALENDARKIT_DIR, FOOTYKIT_DIR, BETTRACKER_DIR,
// LINKKIT_PORT (5181), BOARDKIT_PORT (5173), PORT (3000, the proxy);
// calendarkit's preview is always on 4180 and footykit's on 4190 (their own
// `preview` scripts).

import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { start } from "./dev-proxy.mjs";
import { killLeftovers } from "./leftovers.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = process.env;
/** The password of the local bettracker (a test value, the one its own e2e uses); e2e/bets.e2e.ts logs in with it. */
const BETS_PASSWORD = "e2e-local-password";
const apps = [
  { name: "Linkkit", dir: env.LINKKIT_DIR ?? path.resolve(ROOT, "../linkkit"), port: Number(env.LINKKIT_PORT ?? 5181) },
  { name: "Boardkit", dir: env.BOARDKIT_DIR ?? path.resolve(ROOT, "../Projects/boardkit"), port: Number(env.BOARDKIT_PORT ?? 5173) },
  { name: "calendarkit", dir: env.CALENDARKIT_DIR ?? path.resolve(ROOT, "../calendarkit"), port: 4180, cmd: "npm run build && npm run preview", wait: 180_000 },
  // GT-14: footykit's build, for the Football Slate (its Slate kit and its recorded snapshot, under /football/)
  { name: "footykit", dir: env.FOOTYKIT_DIR ?? path.resolve(ROOT, "../footykit"), port: 4190, cmd: "npm run build && npm run preview", wait: 180_000 },
  // GT-26: bettracker's build under /bets/, as its own e2e starts it (its scripts/e2e-server.mjs): a fresh,
  // empty database file of its own and a test password, so /bets asks for a login as the live one does.
  {
    name: "bettracker",
    dir: env.BETTRACKER_DIR ?? path.resolve(ROOT, "../bettracker"),
    port: 4200,
    cmd: "node scripts/e2e-server.mjs 4200",
    wait: 300_000,
    env: { APP_PASSWORD: BETS_PASSWORD, TURSO_DATABASE_URL: "file:data/e2e.db", E2E_INSECURE_COOKIE: "1", NBA_SCHEDULE_FILE: "tests/fixtures/nba-schedule.json" },
  },
];
const proxyPort = Number(env.PORT ?? 3000);

const listening = (port) =>
  new Promise((resolve) => {
    const s = net.connect({ port, host: "localhost" });
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
  });

async function waitFor(port, ms = 60_000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    if (await listening(port)) return;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Nothing listening on ${port} after ${ms / 1000} s`);
}

const branch = (dir) => spawnSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: dir, encoding: "utf-8" }).stdout.trim();

const started = [];
let stopped = false;
function stopAll() {
  if (stopped) return;
  stopped = true;
  for (const child of started) {
    if (child.exitCode !== null) continue;
    // npm on Windows runs vite under cmd.exe: stop the whole tree.
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore" });
    else child.kill();
  }
  const left = killLeftovers();
  if (left.length) console.error(`Stopped ${left.length} test browser process(es) left running: ${[...new Set(left.map((p) => p.name))].join(", ")}`);
  else console.log("No test browser left running.");
}
// Stopped from outside (Ctrl+C, the terminal closing): stop everything first.
for (const sig of ["SIGINT", "SIGTERM", "SIGBREAK", "SIGHUP"]) {
  process.on(sig, () => {
    console.error(`
${sig}: stopping the dev servers, the tests and their browsers`);
    proxy?.close();
    stopAll();
    process.exit(130);
  });
}

const SUITES = { gauntlet: ROOT, linkkit: apps[0].dir };
const [first, ...rest] = process.argv.slice(2);
const runs = first in SUITES ? [[first, rest]] : first ? [["linkkit", process.argv.slice(2)]] : [["gauntlet", []], ["linkkit", []]];

let code = 1;
let proxy;
try {
  console.log("Gauntlet: building the canvas");
  if (spawnSync("npm run build", { cwd: ROOT, shell: true, stdio: "inherit", windowsHide: true }).status !== 0) throw new Error("The canvas build failed");

  for (const app of apps) {
    if (await listening(app.port)) {
      console.log(`${app.name}: reusing the dev server already on ${app.port} (${app.dir} is on ${branch(app.dir)})`);
      continue;
    }
    console.log(`${app.name}: starting its dev server on ${app.port} from ${app.dir} (${branch(app.dir)})`);
    const child = spawn(app.cmd ?? `npm run dev -- --port ${app.port} --strictPort`, { cwd: app.dir, shell: true, stdio: "ignore", windowsHide: true, env: { ...env, ...app.env } });
    started.push(child);
    await waitFor(app.port, app.wait);
  }

  proxy = await start({
    port: proxyPort,
    targets: {
      "https://linkkit-lake.vercel.app": `http://localhost:${apps[0].port}`,
      "https://boardkit-iota.vercel.app": `http://localhost:${apps[1].port}`,
      "https://calendarkit-brown.vercel.app": `http://localhost:${apps[2].port}`,
      "https://footykit.vercel.app": `http://localhost:${apps[3].port}`,
      "https://bettracker-mocha.vercel.app": `http://localhost:${apps[4].port}`,
    },
  });
  const site = `http://localhost:${proxyPort}`;
  console.log(`Proxy at ${site}\n`);

  // Not spawnSync: the proxy runs in this process and must keep answering
  // while the tests run.
  const failed = [];
  for (const [suite, args] of runs) {
    console.log(`\n=== e2e: ${suite} (${SUITES[suite]}) ${args.join(" ")}`);
    const run = spawn(`npx playwright test ${args.join(" ")}`, {
      cwd: SUITES[suite],
      shell: true,
      stdio: "inherit",
      windowsHide: true,
      env: { ...env, BRIDGE_SITE: site, BETS_PASSWORD },
    });
    started.push(run);
    const status = await new Promise((resolve) => run.on("exit", (s) => resolve(s ?? 1)));
    if (status !== 0) failed.push(suite);
  }
  if (failed.length) console.error(`\nFailed: ${failed.join(", ")}`);
  code = failed.length ? 1 : 0;
} catch (err) {
  console.error(err.message);
} finally {
  proxy?.close();
  stopAll();
}
process.exit(code);
