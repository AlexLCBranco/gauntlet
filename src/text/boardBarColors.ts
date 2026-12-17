import { DefaultColorStyle } from "tldraw";

import { FIXED_COLORS, normalizeHex } from "../style/colors";

/**
 * GT-52: the colours BoardKit's bar over selected words in a card or list
 * title offers first: the whiteboard's own colours as drawn in the mode
 * shown, then the dark ones (src/style/colors.ts), as GT-40's bar has them.
 * BoardKit saves a word's colour as a hex, so a word keeps the exact colour
 * it was given. Pure, tested in textColor.test.ts.
 */
export function boardBarColors(solids: Readonly<Record<string, string | undefined>>): string[] {
  const own = DefaultColorStyle.values.map((name) => normalizeHex(solids[name])).filter((c): c is string => c !== null);
  return [...new Set([...own, ...FIXED_COLORS.map((f) => f.hex)])];
}
