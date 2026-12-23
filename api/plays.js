// GET /api/plays?day=2026-12-21&away=NY&home=CLE[&event=401910160] — the plays of one NBA game that counted as an
// assist, a rebound, a steal or a block, from ESPN, made short (api/_lib/plays.js), for the whiteboard's Play check
// widget (GT-92). A Vercel function; the local proxy and dev server answer the same address with the same code.

import { handlePlays } from "./_lib/plays.js";

export default function handler(req, res) {
  return handlePlays(req, res);
}
