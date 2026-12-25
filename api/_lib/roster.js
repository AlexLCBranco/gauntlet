// GT-81: one team's roster from Hoop Rotations (rotationkit), made short for the whiteboard's Rosters widget
// (src/rosters/). Used by the site's own /api/roster (api/roster.js, a Vercel function) and by the local proxy
// (scripts/dev-proxy.mjs) and dev server.
//
// Hoop Rotations builds, at every deploy (its scripts/lib/generated.ts; read 2026-12-22):
//   data/<season>/teams/<TEAM>.json  every game of that team, oldest first (about 77 KB zipped)
//   data/<season>/players.json       [id, full name, teams of the season, his latest team last] (about 7 KB zipped)
// It sends no cross-site permission with them, so the browser can't read them itself.
//
// The rules are copies of rotationkit's own roster panel: `teamRoster` (src/domain/roster.ts), over regular-season
// games only (`inSet`, src/domain/gameSet.ts), and `shortNames` (src/app/names.ts). Change them only with those.

import { createHash } from "node:crypto";

export const ROTATIONS = "https://rotationkit.vercel.app";
const TIMEOUT_MS = 9000;

// ---- src/app/names.ts ----

const SUFFIX = /^(jr\.?|sr\.?|ii|iii|iv|v)$/i;

/** Family name from the source, else the last word of the full name that isn't a suffix. */
function familyName(p) {
  if (p.last) return p.last;
  const words = p.name.split(/\s+/);
  while (words.length > 1 && SUFFIX.test(words[words.length - 1])) words.pop();
  return words[words.length - 1] ?? p.name;
}
const initialName = (p) => p.nameI || `${(p.name.split(/\s+/)[0] ?? "").charAt(0)}. ${familyName(p)}`;

/** Short names for a set of team-mates: "Brunson"; "F. Wagner" when two share it; the full name when that is still two. */
export function shortNames(players) {
  const count = new Map();
  for (const p of players) count.set(familyName(p), (count.get(familyName(p)) ?? 0) + 1);
  const out = new Map(players.map((p) => [p.id, count.get(familyName(p)) > 1 ? initialName(p) : familyName(p)]));
  const seen = new Map();
  for (const n of out.values()) seen.set(n, (seen.get(n) ?? 0) + 1);
  for (const p of players) if (seen.get(out.get(p.id)) > 1) out.set(p.id, p.name);
  return out;
}

// ---- src/domain/roster.ts ----

/**
 * The team's roster: everyone in its box scores whose latest team of the season is this one, plus players only ever on
 * its inactive lists. Most minutes a game first (no games last), then by name. `teamsOf`: a player's teams, latest last.
 */
export function teamRoster(games, team, teamsOf) {
  const people = new Map();
  const gp = new Map();
  const min = new Map();
  for (const g of games) {
    if (!String(g.id).startsWith("002")) continue; // regular season (gameSet.ts)
    for (const p of g.players) {
      if (p.team !== team) continue;
      people.set(p.id, p);
      if (p.played) {
        gp.set(p.id, (gp.get(p.id) ?? 0) + 1);
        min.set(p.id, (min.get(p.id) ?? 0) + p.min);
      }
    }
    for (const p of g.inactive ?? []) if (p.team === team && !people.has(p.id)) people.set(p.id, p);
  }
  const current = [...people.values()].filter((p) => {
    const teams = teamsOf(p.id);
    return teams.length ? teams.at(-1) === team : true;
  });
  const names = shortNames(current);
  return current
    .map((p) => {
      const n = gp.get(p.id) ?? 0;
      return { id: p.id, name: names.get(p.id) ?? p.name, full: p.name, gp: n, min: n ? (min.get(p.id) ?? 0) / n / 60 : 0 };
    })
    .sort((a, b) => (b.gp ? b.min : -1) - (a.gp ? a.min : -1) || a.full.localeCompare(b.full))
    // minutes a game, as a number of minutes
    .map((p) => ({ ...p, min: Math.round(p.min * 1000) / 1000 }));
}

/** GT-87: the team's games played this season (not the preseason), oldest first: [id, day, away team, home team]. */
const playedGames = (games) => games.filter((g) => !String(g.id).startsWith("001") && [g.id, g.date, g.away?.tri, g.home?.tri].every((x) => typeof x === "string" && x));

/** The two files as the widget's short lines, or null when they are not what Hoop Rotations makes. Pure. */
export function rosterAnswer(games, index, season, team) {
  const isPlayer = (p) => p && typeof p.id === "number" && typeof p.name === "string";
  if (!Array.isArray(games) || !games.every((g) => g && Array.isArray(g.players) && g.players.every(isPlayer) && (g.inactive ?? []).every(isPlayer))) return null;
  if (!Array.isArray(index) || !index.every((e) => Array.isArray(e) && Array.isArray(e[2]))) return null;
  const teams = new Map(index.map((e) => [e[0], e[2]]));
  const kept = playedGames(games);
  const played = kept.map((g) => [g.id, g.date, g.away.tri, g.home.tri]);
  // GT-95: `on`: a "1" for each of those games he played in, for either team, else "0"
  const inGame = kept.map((g) => new Set(g.players.filter((p) => p.played).map((p) => p.id)));
  const players = teamRoster(games, team, (id) => teams.get(id) ?? []).map((p) => ({ ...p, on: inGame.map((ids) => (ids.has(p.id) ? "1" : "0")).join("") }));
  return { api: 1, season, team, stamp: createHash("sha1").update(JSON.stringify([players, played])).digest("hex").slice(0, 16), players, games: played };
}

/** Answers `GET /api/roster?season=2026-27&team=NYK` on a Node request/response pair. */
export async function handleRoster(req, res, { fetchImpl = fetch } = {}) {
  const q = new URL(req.url, "http://x").searchParams;
  const season = q.get("season") ?? "";
  const team = q.get("team") ?? "";
  const send = (status, body, cache) => {
    res.statusCode = status;
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.setHeader("cache-control", cache);
    res.end(JSON.stringify(body));
  };
  if (!/^\d{4}-\d{2}$/.test(season) || !/^[A-Z]{3}$/.test(team)) return send(400, { error: "A season (2026-27) and a team (NYK) are needed" }, "no-store");
  const get = async (path) => {
    const r = await fetchImpl(`${ROTATIONS}/data/${season}/${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    return r.ok ? r.json() : null;
  };
  let body = null;
  try {
    const [games, index] = await Promise.all([get(`teams/${team}.json`), get("players.json")]);
    body = rosterAnswer(games, index, season, team);
  } catch {
    body = null;
  }
  // Kept for 10 minutes at Vercel's edge, for every tab and device; a failure is never kept.
  if (body) send(200, body, "public, max-age=0, s-maxage=600");
  else send(502, { error: "Hoop Rotations did not answer" }, "no-store");
}
