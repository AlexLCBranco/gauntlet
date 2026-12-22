// GET /api/roster?season=2026-27&team=NYK — one team's roster from Hoop Rotations, made short (api/_lib/roster.js), for
// the whiteboard's Rosters widget (GT-81). A Vercel function; the local proxy and dev server answer the same address
// with the same code.

import { handleRoster } from "./_lib/roster.js";

export default function handler(req, res) {
  return handleRoster(req, res);
}
