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

import { spawn } from "node:child_process";

import { apps, BETS_PASSWORD, onStopped, ROOT, startSite, stopBrowsers, stopTree } from "./local-site.mjs";

const env = process.env;
const started = [];
let proxy;
let stopped = false;
function stopAll() {
  if (stopped) return;
  stopped = true;
  proxy?.close();
  for (const child of started) stopTree(child);
  stopBrowsers();
}
onStopped(stopAll);

const SUITES = { gauntlet: ROOT, linkkit: apps[0].dir };
const [first, ...rest] = process.argv.slice(2);
const runs = first in SUITES ? [[first, rest]] : first ? [["linkkit", process.argv.slice(2)]] : [["gauntlet", []], ["linkkit", []]];

let code = 1;
try {
  const local = await startSite(started);
  proxy = local.proxy;
  const site = local.site;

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
  stopAll();
}
process.exit(code);
