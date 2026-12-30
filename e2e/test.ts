import fs from "node:fs";
import path from "node:path";

import { test as base } from "@playwright/test";

import { isCheckpoint, sendBypass } from "../scripts/bypass.mjs";

/**
 * Playwright's `test` and `expect` for runs against a deployed site: every
 * request to it carries Vercel's automation bypass when a secret is set
 * (scripts/bypass.mjs; none set, nothing is sent), and once Vercel's
 * security checkpoint answers (403), the rest of the run is skipped
 * instead of asking again (owner, 2026-10-22). Every e2e imports from
 * here, not from "@playwright/test".
 */
export * from "@playwright/test";
export { sendBypass };

/** Written when the checkpoint answered; global-setup.ts clears it. */
export const CHECKPOINT_FILE = path.resolve("node_modules/.tmp/vercel-checkpoint");

export const test = base.extend({
  context: async ({ context, baseURL }, use, testInfo) => {
    const site = baseURL ?? "";
    if (fs.existsSync(CHECKPOINT_FILE)) testInfo.skip(true, `Vercel's security checkpoint answered 403 earlier in this run (${fs.readFileSync(CHECKPOINT_FILE, "utf8")}): stopped, not retried`);
    await sendBypass(context, site);
    // GT-24: the Slate's cold-weather mark asks Open-Meteo; no test reaches it (a test that needs an answer gives its own)
    await context.route("https://api.open-meteo.com/**", (r) => r.fulfill({ status: 404, body: "" }));
    // GT-35: the Stats widget asks ESPN; no test reaches it (a test that needs an answer gives a saved one: e2e/espnStandIn.ts)
    await context.route(/^https:\/\/(site\.(web\.)?|sports\.core\.)api\.espn\.com\//, (r) => r.fulfill({ status: 503, body: "" }));
    // GT-159: every NBA player, from StatMuse builder's file on GitHub; no test reaches it
    await context.route("https://raw.githubusercontent.com/**", (r) => r.fulfill({ status: 503, body: "" }));
    // GT-80: the Injuries widget's list is ESPN's too (through this site's own function)
    await context.route(/\/api\/injuries$/, (r) => r.fulfill({ status: 502, json: { error: "ESPN did not answer" } }));
    // GT-81: the Rosters widget's teams are Hoop Rotations' (through this site's own function)
    await context.route(/\/api\/roster\?/, (r) => r.fulfill({ status: 502, json: { error: "Hoop Rotations did not answer" } }));
    // GT-92: the Play check widget's plays are ESPN's (through this site's own function)
    await context.route(/\/api\/plays\?/, (r) => r.fulfill({ status: 502, json: { error: "ESPN did not answer" } }));
    // GT-124: the Rotations widget's kit and data are Hoop Rotations' own; no test reaches them (a saved copy: e2e/rotationsStandIn.ts)
    await context.route(/^https:\/\/rotationkit\.vercel\.app\/(rotakit|data)\//, (r) => r.abort("connectionrefused"));
    // GT-156: TennisKit on this PC, with the owner's own notes in it; no test reaches it (a saved copy: e2e/tennisStandIn.ts)
    await context.route(/^http:\/\/localhost:4270\//, (r) => r.abort("connectionrefused"));
    context.on("response", (r) => {
      if (r.request().resourceType() === "document" && isCheckpoint(site, r.url(), r.status())) {
        fs.mkdirSync(path.dirname(CHECKPOINT_FILE), { recursive: true });
        fs.writeFileSync(CHECKPOINT_FILE, r.url());
      }
    });
    await use(context);
  },
});
