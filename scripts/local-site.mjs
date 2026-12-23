// The local copy of the whole site that the e2e tests open: this repo's build, the five app servers and the proxy.
// Used by scripts/local-e2e.mjs (some tests) and scripts/e2e-all.mjs (the full check). The folders and ports are
// described in local-e2e.mjs.

import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { start } from "./dev-proxy.mjs";
import { killLeftovers } from "./leftovers.mjs";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = process.env;
/** The password of the local bettracker (a test value, the one its own e2e uses); e2e/bets.e2e.ts logs in with it. */
export const BETS_PASSWORD = "e2e-local-password";
export const apps = [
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

/** Stops a program and everything it started (npm on Windows runs vite under cmd.exe). */
export function stopTree(child) {
  if (child.exitCode !== null) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore", windowsHide: true });
  else child.kill();
}

/** Stops the test browsers of finished runs and says so. */
export function stopBrowsers() {
  const left = killLeftovers();
  if (left.length) console.error(`Stopped ${left.length} test browser process(es) left running: ${[...new Set(left.map((p) => p.name))].join(", ")}`);
  else console.log("No test browser left running.");
}

/** Runs `stop` first when the run is stopped from outside (Ctrl+C, the terminal closing). */
export function onStopped(stop) {
  for (const sig of ["SIGINT", "SIGTERM", "SIGBREAK", "SIGHUP"]) {
    process.on(sig, () => {
      console.error(`\n${sig}: stopping the dev servers, the tests and their browsers`);
      stop();
      process.exit(130);
    });
  }
}

/** Builds the canvas, starts the servers that are not running yet and the proxy. `started` gets every program it
    starts, as it starts it, so the caller can stop them also when this fails half way. → the site and its proxy. */
export async function startSite(started) {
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

  const proxy = await start({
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
  return { site, proxy };
}
