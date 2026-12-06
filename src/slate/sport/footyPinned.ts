// footykit, the app (an npm git dependency pinned in package.json): the
// FALLBACK copy of its Slate part (GT-14), the same rule as calendarkit's
// (../calendarkit.ts). footyKit.ts loads footykit's current Slate kit from
// its site at run time and uses this module only when that fails; the names
// here are the kit's (footykit's src/slate/kit.ts), so both are used the
// same way. Its stylesheet comes with it (footykit's SlateDay imports it).
// Only footyKit.ts imports this file, lazily: a page without a Football
// Slate never loads footykit.

export * from "footykit/src/slate";
export const SLATEKIT_API = 1;
