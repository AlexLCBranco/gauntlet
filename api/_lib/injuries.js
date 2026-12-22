// GT-80: ESPN's NBA injury list, made short for the whiteboard's Injuries widget (src/injuries/). ESPN's answer is about
// 1.3 MB; the widget needs six short things per player. Used by the site's own /api/injuries (api/injuries.js, a Vercel
// function) and by the local proxy (scripts/dev-proxy.mjs) and dev server.
//
// Read whole on 2026-12-22 (112 players, 29 teams; a team with nobody hurt is not in it). Per player ESPN gives:
//   status       only "Out" or "Day-To-Day"
//   shortComment its one-line note: "Marshall (shoulder) is listed as questionable for Tuesday's game…"
//   date         when the note was written
//   details      type "Achilles", detail "Tendinitis" or "Not Specified", returnDate "2027-01-10",
//                fantasyStatus.abbreviation "OUT", "OFS" (out for the season) or "GTD" (a game-time decision)
//   athlete      displayName, shortName, team.abbreviation, and his id only inside his page's address (links)

import { createHash } from "node:crypto";

export const ESPN_INJURIES_URL = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/injuries";
const TIMEOUT_MS = 9000;

const str = (v) => (typeof v === "string" ? v.trim() : "");
const said = (v) => (/^not specified$/i.test(str(v)) ? "" : str(v));

/**
 * The player's status in one word. "questionable", "doubtful" and "probable" are only in ESPN's note, so they are taken
 * from it, and only while ESPN itself says he may play (day-to-day, or a game-time decision). Else "out", or "maybe"
 * for a day-to-day player whose note has none of the three words.
 */
export function statusOf(raw) {
  const dayToDay = /^day-to-day$/i.test(str(raw?.status));
  if (dayToDay || raw?.details?.fantasyStatus?.abbreviation === "GTD") {
    const word = /\b(?:is|remains)(?: being)?(?: (?:listed|considered))?(?: as)? (questionable|doubtful|probable)\b/i.exec(str(raw.shortComment));
    if (word) return word[1].toLowerCase();
  }
  return dayToDay ? "maybe" : "out";
}

/** "wrist", "ankle sprain", "Achilles tendinitis"; "" when ESPN does not say. */
function why(details) {
  const type = said(details?.type);
  const words = [/^achilles$/i.test(type) ? type : type.toLowerCase(), said(details?.detail).toLowerCase()];
  return words.filter(Boolean).join(" ");
}

/** ESPN's list as the widget's short lines, or null when the answer is not an injury list. Pure. */
export function shorten(json) {
  if (!Array.isArray(json?.injuries)) return null;
  const players = [];
  for (const team of json.injuries) {
    for (const i of Array.isArray(team?.injuries) ? team.injuries : []) {
      const a = i?.athlete;
      const id = (Array.isArray(a?.links) ? a.links : []).map((l) => /\/id\/(\d+)(?:\/|$)/.exec(str(l?.href))?.[1]).find(Boolean);
      const abbr = str(a?.team?.abbreviation);
      if (!id || !abbr || !str(a.displayName) || !str(i.status)) continue;
      const back = str(i.details?.returnDate);
      players.push({
        id,
        team: abbr,
        name: str(a.shortName) || str(a.displayName),
        full: str(a.displayName),
        status: statusOf(i),
        why: why(i.details),
        at: Number.isNaN(Date.parse(str(i.date))) ? "" : new Date(str(i.date)).toISOString(),
        back: /^\d{4}-\d{2}-\d{2}$/.test(back) ? back : "",
      });
    }
  }
  // players were listed and none could be read: ESPN changed its answer. Never pass that off as "nobody is hurt".
  if (!players.length && json.injuries.length) return null;
  return { api: 1, stamp: createHash("sha1").update(JSON.stringify(players)).digest("hex").slice(0, 16), players };
}

/** Answers `GET /api/injuries` on a Node request/response pair. */
export async function handleInjuries(_req, res, { fetchImpl = fetch } = {}) {
  let body = null;
  try {
    const r = await fetchImpl(ESPN_INJURIES_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (r.ok) body = shorten(await r.json());
  } catch {
    body = null;
  }
  res.statusCode = body ? 200 : 502;
  res.setHeader("content-type", "application/json; charset=utf-8");
  // Kept for 3 minutes at Vercel's edge, for every tab and device; a failure is never kept.
  res.setHeader("cache-control", body ? "public, max-age=0, s-maxage=180" : "no-store");
  res.end(JSON.stringify(body ?? { error: "ESPN did not answer" }));
}
