// Pure, no DOM; tested in manifest.test.ts. GT-5: which Slate kit manifest
// (calendarkit's /calendar/slatekit/manifest.json) the whiteboard may use.

/** The kit API this code is written for (calendarkit's src/slate/kit.ts). */
export const SLATEKIT_API = 1;

export interface Manifest {
  api: number;
  version: string;
  js: string;
  css: string | null;
}

/** A kit's folder: on this site calendarkit's, footykit's (GT-14) and bettracker's (GT-27); on their own (KIT_SITES) Hoop Rotations' (GT-124) and TennisKit's (GT-156). */
export type KitBase = "calendar" | "football" | "bets" | "rotakit" | "slatekit";

/** The one address each kit's files may come from ("" = this site). TennisKit runs on the owner's PC only. */
export const KIT_SITES: Record<KitBase, string> = { calendar: "", football: "", bets: "", rotakit: "https://rotationkit.vercel.app", slatekit: "http://localhost:4270" };

/** The kit's own files only: same site, under its folder (/calendar/ or /football/), no other host (code is run from here). */
const ours = (u: unknown, base: KitBase): u is string => typeof u === "string" && u.startsWith(`/${base}/`) && /^\/[\w./-]+(\?[\w=&.-]*)?$/.test(u) && !u.includes("..");

/** The manifest when this code can use it (its API, calendarkit's own files), else null. */
export function usableManifest(m: unknown, base: KitBase = "calendar", wanted: number = SLATEKIT_API): Manifest | null {
  if (!m || typeof m !== "object") return null;
  const { api, version, js, css } = m as Record<string, unknown>;
  if (api !== wanted || !ours(js, base)) return null;
  if (css != null && !ours(css, base)) return null;
  return { api, version: typeof version === "string" ? version : "?", js, css: (css as string | null | undefined) ?? null };
}

/** What identifies a kit: a different one means the widgets draw again. */
export const manifestKey = (m: Manifest) => `${m.js} ${m.css ?? ""}`;

/** The addresses of a usable manifest's files: its code, then its stylesheet if it has one. */
export const kitFiles = (m: Manifest, base: KitBase): string[] => [m.js, ...(m.css ? [m.css] : [])].map((f) => KIT_SITES[base] + f);
