// GT-92: how late ESPN's plays are during a live game. Run it while NBA games are on:
//   node scripts/plays-delay.mjs [minutes]     (3 minutes by default)
// Reads ESPN straight (never the live site: Vercel requests are a budget), up to 4 live games at once, every 10 s, and
// for each play that shows up says how long ago it happened. Also counts the plays that go away or change their words.

import { scoreboardUrl, summaryUrl } from "../api/_lib/plays.js";

const EVERY = 10_000;
const until = Date.now() + (Number(process.argv[2]) || 3) * 60_000;
const get = async (url) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(9000) });
  if (!r.ok) throw new Error(`ESPN answered ${r.status}`);
  return r.json();
};

// the games' day is New York's
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format();
const board = await get(scoreboardUrl(today));
const live = (board.events ?? []).filter((e) => e.status?.type?.state === "in").slice(0, 4);
if (!live.length) {
  console.log("No NBA game is on now. Next:", (board.events ?? []).filter((e) => e.status?.type?.state === "pre").map((e) => `${e.shortName} ${new Date(e.date).toLocaleString("en-GB")}`)[0] ?? "none listed today");
}
const late = [];
let [gone, changed, failed] = [0, 0, 0];
await Promise.all(
  live.map(async (e) => {
    let was = null;
    while (Date.now() < until) {
      const start = Date.now();
      try {
        const plays = (await get(summaryUrl(e.id))).plays ?? [];
        const now = new Map(plays.map((p) => [p.id, p]));
        if (was) {
          for (const [id, p] of now) {
            const old = was.get(id);
            if (!old) {
              late.push((Date.now() - Date.parse(p.wallclock)) / 1000);
              console.log(`${e.shortName}  Q${p.period.number} ${p.clock.displayValue}  ${late.at(-1).toFixed(0)} s late  ${p.text.replace(/\s+/g, " ")}`);
            } else if (old.text !== p.text || old.clock.displayValue !== p.clock.displayValue) changed++;
          }
          for (const id of was.keys()) if (!now.has(id)) gone++;
        }
        was = now;
      } catch (err) {
        failed++;
        console.log(`${e.shortName}  ${err.message}`);
      }
      await new Promise((r) => setTimeout(r, Math.max(0, EVERY - (Date.now() - start))));
    }
  }),
);
late.sort((a, b) => a - b);
const at = (f) => late[Math.min(late.length - 1, Math.floor(late.length * f))]?.toFixed(0) ?? "-";
if (live.length) console.log(`\n${live.length} games, ${late.length} new plays. Late by: half within ${at(0.5)} s, 9 in 10 within ${at(0.9)} s, at most ${at(1)} s (each up to ${EVERY / 1000} s too high).`);
if (live.length) console.log(`Taken away: ${gone}. Changed words or clock: ${changed}. Reads that failed: ${failed}.`);
