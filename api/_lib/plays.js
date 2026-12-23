// GT-92: one game's plays that counted for a player, made short for the whiteboard's Play check widget (src/plays/).
// ESPN's answer for a game is about 0.45 MB; the widget needs a few words per play. Used by the site's own /api/plays
// (api/plays.js, a Vercel function) and by the local proxy (scripts/dev-proxy.mjs) and dev server.
//
// Read whole on 2026-12-23: Knicks @ Cavaliers (401910160) and Mavericks @ Warriors (401910171). Per play ESPN gives
// `id`, `text`, `period.number`, `clock.displayValue`, `wallclock` (the real time of day) and `participants`:
//   assist   "Evan Mobley makes 24-foot three point jumper (James Harden assists)"   [shooter, passer]
//   steal    "Tyler Kolek bad pass\nturnover (Sam Merrill steals)"                   [who lost it, stealer]
//   block    "James Harden blocks Dalton Knecht 's 2-foot running layup"             [shooter, blocker]
//   rebound  "Evan Mobley defensive rebound"                                         [rebounder]
//   a team's rebound has no participants, and counts for no player
// Counted this way every player's four numbers are the box score's, in both games. ESPN's order is kept: its times of
// day step back now and then. It does not say when a play was changed.

import { createHash } from "node:crypto";

const NBA = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba";
export const scoreboardUrl = (day) => `${NBA}/scoreboard?dates=${day.replaceAll("-", "")}`;
export const summaryUrl = (event) => `${NBA}/summary?event=${event}`;
const TIMEOUT_MS = 9000;

const str = (v) => (typeof v === "string" ? v.trim() : "");
/** The box score's own names for the four. */
const BOX = { ast: "assists", reb: "rebounds", stl: "steals", blk: "blocks" };

/** "24-foot three point jumper" → "3-pointer, 24 ft"; "" when the words name no shot. */
export function shotWords(text) {
  const t = text.toLowerCase();
  if (/free throw/.test(t)) return "free throw";
  const kind = /three point/.test(t) ? "3-pointer" : /layup/.test(t) ? "layup" : /dunk/.test(t) ? "dunk" : /hook/.test(t) ? "hook shot" : /\btip\b/.test(t) ? "tip-in" : /jump|two point|shot/.test(t) ? "2-pointer" : "";
  const feet = /(\d+)-foot/.exec(t)?.[1];
  return kind && feet ? `${kind}, ${feet} ft` : kind;
}

/** Which of the four a play is, and whose; null: none. */
function counted(p) {
  const text = str(p?.text);
  const who = (n) => str(p?.participants?.[n]?.athlete?.id);
  const hit = text.endsWith(" assists)") ? ["ast", who(1)] : text.endsWith(" steals)") ? ["stl", who(1)] : text.includes(" blocks ") ? ["blk", who(1)] : text.endsWith(" rebound") ? ["reb", who(0)] : null;
  return hit?.[1] ? { stat: hit[0], who: hit[1] } : null;
}

/** Names as short as they can be: "Harden"; "J. Harden" when two in the game share it. */
function shortNames(people) {
  const family = (p) => p.short.replace(/^\S+\s+/, "");
  const n = new Map();
  for (const p of people) n.set(family(p), (n.get(family(p)) ?? 0) + 1);
  return new Map(people.map((p) => [p.id, n.get(family(p)) > 1 ? p.short : family(p)]));
}

function stateOf(status) {
  const t = status?.type;
  if (t?.state === "in") return "live";
  if (t?.state === "post") return t.completed ? "final" : "off"; // "off": put off or called off
  return t?.state === "pre" ? "before" : null;
}

/** ESPN's answer for a game as the widget's short one, or null when it is not what is expected. Pure. */
export function shortenPlays(json) {
  const game = json?.header?.competitions?.[0];
  const state = stateOf(game?.status);
  const event = str(game?.id);
  const tip = Date.parse(str(game?.date));
  const side = (homeAway) => str(game?.competitors?.find?.((c) => c?.homeAway === homeAway)?.team?.abbreviation);
  if (!state || !event || Number.isNaN(tip) || !side("away") || !side("home")) return null;

  const people = [];
  for (const t of Array.isArray(json.boxscore?.players) ? json.boxscore.players : []) {
    const s = t?.statistics?.[0];
    for (const a of Array.isArray(s?.athletes) ? s.athletes : []) {
      const [id, full] = [str(a?.athlete?.id), str(a?.athlete?.displayName)];
      if (!id || !full || a.didNotPlay) continue;
      const n = Object.fromEntries(Object.entries(BOX).map(([k, key]) => [k, Number(a.stats?.[s.keys?.indexOf(key)]) || 0]));
      people.push({ id, team: str(t.team?.abbreviation), short: str(a.athlete.shortName) || full, full, n });
    }
  }
  const names = shortNames(people);
  const raw = Array.isArray(json.plays) ? json.plays : [];
  /** Who a play is about first: the shooter, or who lost the ball. */
  const first = (p) => names.get(str(p?.participants?.[0]?.athlete?.id)) ?? "";
  const plays = [];
  raw.forEach((p, i) => {
    const c = counted(p);
    const [id, q, clock, at] = [str(p?.id), p?.period?.number, str(p?.clock?.displayValue), Date.parse(str(p?.wallclock))];
    if (!c || !id || !Number.isInteger(q) || !clock) return;
    const text = str(p.text);
    let what = "";
    if (c.stat === "ast") what = `${first(p)} ${shotWords(text)}`;
    else if (c.stat === "blk") what = `${first(p) ? `${first(p)}'s` : "A"} ${shotWords(text)}`;
    else if (c.stat === "stl") what = !first(p) ? "Ball lost" : /bad pass/i.test(text) ? `Bad pass by ${first(p)}` : `${first(p)} lost the ball`;
    else {
      // the miss it came from: the play before it, past the players coming on
      let k = i - 1;
      while (k >= 0 && / enters the game for /.test(str(raw[k]?.text))) k--;
      const miss = str(raw[k]?.text);
      const word = / blocks /.test(miss) ? "blocked" : / misses /.test(miss) ? "missed" : "";
      what = word && first(raw[k]) && shotWords(miss) ? `${first(raw[k])}'s ${word} ${shotWords(miss)}` : "Rebound";
    }
    plays.push({ id, stat: c.stat, who: c.who, q, clock, at: Number.isNaN(at) ? 0 : at, what: what.trim() });
  });
  // The box score has numbers and no play could be read: ESPN changed its answer, or left them out this once. Never
  // pass that off as "every play was taken away".
  if (!plays.length && people.some((p) => Object.values(p.n).some((n) => n > 0))) return null;
  const team = (abbr) => ({ team: abbr, players: people.filter((p) => p.team === abbr).map(({ id, full, n }) => ({ id, name: names.get(id), full, n })) });
  const body = { event, state, tip, away: team(side("away")), home: team(side("home")), plays };
  return { api: 1, stamp: createHash("sha1").update(JSON.stringify(body)).digest("hex").slice(0, 16), ...body };
}

/** ESPN's id of a day's game between two teams (its own short names); "" when the day has no such game. Pure. */
export function eventOf(scoreboard, away, home) {
  const is = (e, homeAway, abbr) => e?.competitions?.[0]?.competitors?.some?.((c) => c?.homeAway === homeAway && c.team?.abbreviation === abbr);
  return str(scoreboard?.events?.find?.((e) => is(e, "away", away) && is(e, "home", home))?.id);
}

/** How long Vercel's edge keeps an answer (seconds): a live game's for less than the widget's minute. */
const KEEP = { before: 60, live: 20, final: 600, off: 600 };

/** Answers `GET /api/plays?day=…&away=…&home=…[&event=…]` on a Node request/response pair. */
export async function handlePlays(req, res, { fetchImpl = fetch, now = Date.now } = {}) {
  const q = new URL(req.url, "http://x").searchParams;
  const [day, away, home, known] = ["day", "away", "home", "event"].map((k) => q.get(k) ?? "");
  const send = (status, body, cache = "no-store") => {
    res.statusCode = status;
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.setHeader("cache-control", cache);
    res.end(JSON.stringify(body));
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || ![away, home].every((t) => /^[A-Z]{2,4}$/.test(t)) || !/^\d{0,12}$/.test(known)) return send(400, { error: "A day (2026-12-21) and two teams (NY, CLE) are needed" });
  const get = async (url) => {
    const r = await fetchImpl(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    return r.ok ? r.json() : null;
  };
  let body = null;
  try {
    let event = known;
    if (!event) {
      const board = await get(scoreboardUrl(day));
      event = eventOf(board, away, home);
      if (!event && Array.isArray(board?.events)) return send(404, { error: "ESPN has no such game on that day" });
    }
    if (event) body = shortenPlays(await get(summaryUrl(event)));
    if (body && (body.away.team !== away || body.home.team !== home)) body = null;
  } catch {
    body = null;
  }
  if (body) send(200, { ...body, read: now() }, `public, max-age=0, s-maxage=${KEEP[body.state]}`);
  else send(502, { error: "ESPN did not answer" });
}
