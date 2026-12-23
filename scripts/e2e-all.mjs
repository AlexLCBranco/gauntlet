// The full check before a push, in one command (GT-118):
//
//   npm run e2e:all        # waits for its turn on this PC (scripts/full-check.mjs), then runs this file
//
// One build and one set of servers (scripts/local-site.mjs), then the unit tests, the e2e files in fixed parts and the
// speed tests, one part after the other, each with its own time limit (scripts/e2e-parts.mjs). A part over its limit is
// stopped and named; nothing is run twice. At the end: the failed tests, the ten slowest, and "full check <n> min".
// Pictures of failed tests: test-results/<part>/. Fails when any part failed. Some tests only: `npm run e2e -- <files>`.

import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

import { dealOut, PARTS, readReports, runAll } from "./e2e-parts.mjs";
import { BETS_PASSWORD, onStopped, ROOT, startSite, stopBrowsers, stopTree } from "./local-site.mjs";

const RESULTS = path.join(ROOT, "test-results");
const slug = (name) => name.replace(/\W+/g, "-");
const jsonOf = (name) => path.join(RESULTS, `${slug(name)}.json`);

const started = [];
const running = new Set();
let proxy;
let stopped = false;
function stop() {
  if (stopped) return;
  stopped = true;
  proxy?.close();
  for (const child of [...running, ...started]) stopTree(child);
  stopBrowsers();
}
onStopped(stop);

rmSync(RESULTS, { recursive: true, force: true });
const files = dealOut(readdirSync(path.join(ROOT, "e2e")));

const ok = await runAll({
  cwd: ROOT,
  running,
  start: async () => {
    const local = await startSite(started);
    proxy = local.proxy;
    return local.site;
  },
  stop,
  afterStopped: stopBrowsers,
  parts: (site) =>
    PARTS.map((part) =>
      part.name === "unit"
        ? { ...part, cmd: "npm test", args: [], shell: true }
        : {
            ...part,
            cmd: process.execPath,
            args: [
              path.join(ROOT, "node_modules/@playwright/test/cli.js"),
              "test",
              ...files[part.name].map((f) => `e2e/${f}`),
              "--project",
              part.name === "speed" ? "perf" : "e2e",
              "--no-deps",
              "--reporter=list,json",
              "--output",
              path.join(RESULTS, slug(part.name)),
            ],
            env: { BRIDGE_SITE: site, BETS_PASSWORD, PLAYWRIGHT_JSON_OUTPUT_FILE: jsonOf(part.name) },
          },
    ),
});

// A part that was stopped has no report: its tests are in the list it printed above.
const reports = PARTS.map((p) => jsonOf(p.name)).filter((f) => existsSync(f)).map((f) => JSON.parse(readFileSync(f, "utf8")));
const { ran, passed, failed, slowest } = readReports(reports);
console.log(`e2e and speed tests: ${passed} of ${ran} passed (parts that were stopped are not counted)`);
for (const t of failed) console.log(`  failed: ${t.at} ${t.title}`);
console.log("The ten slowest:");
for (const t of slowest) console.log(`  ${t.seconds} s  ${t.at} ${t.title}`);
process.exit(ok ? 0 : 1);
