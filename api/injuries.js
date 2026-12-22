// GET /api/injuries — ESPN's NBA injury list, made short (api/_lib/injuries.js), for the whiteboard's Injuries widget
// (GT-80). A Vercel function; the local proxy and dev server answer the same address with the same code.

import { handleInjuries } from "./_lib/injuries.js";

export default function handler(req, res) {
  return handleInjuries(req, res);
}
