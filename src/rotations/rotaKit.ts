import type { ComponentType } from "react";

import { KIT_SITES } from "../slate/manifest";
import { siteKit, type SiteKit } from "../widgets/siteKit";
import type { Team } from "./rotations";

// GT-124: Hoop Rotations' widget kit ("rotakit", rotationkit RK-48), loaded at run time (../widgets/siteKit.ts); with
// Hoop Rotations out of reach the last picture can still be drawn. A page without a Rotations widget loads none of this.
//
// Unlike the other kits it is read from its own site, not through this one: Hoop Rotations lets exactly
// https://gauntlet-home.vercel.app read its kit and data (so a local copy of this site cannot; the tests use a saved
// copy). The kit fetches its own data and says how it went in its `data-state`.

/** The kit API this code is written for (rotationkit's src/rotakit/api.ts). */
export const ROTAKIT_API = 1;
export const ROTATIONS_SITE = KIT_SITES.rotakit;

interface Games {
  range: 5 | 10 | "season";
}
export interface TeamGame {
  readonly id: string;
  readonly date: string;
  readonly home: string;
  readonly away: string;
  /** Null while the game is not in Hoop Rotations' data. */
  readonly score: { readonly home: number; readonly away: number } | null;
  readonly loaded: boolean;
}
export interface PlayerHit {
  readonly id: number;
  readonly name: string;
  /** His teams, the latest last. */
  readonly teams: readonly string[];
}
/** What the whiteboard uses of the kit (rotationkit's src/rotakit/kit.tsx). */
interface RotaKitModule {
  readonly ROTAKIT_API: number;
  readonly PlayerBars: ComponentType<Games & { player: number }>;
  readonly GameChart: ComponentType<{ game: string; team?: string | null }>;
  readonly FirstChange: ComponentType<Games & { player?: number; team?: string }>;
  readonly TEAMS: readonly Team[];
  readonly searchPlayers: (query: string, limit?: number) => Promise<PlayerHit[]>;
  /** A team's played games of this season, newest first. */
  readonly teamGames: (team: string) => Promise<TeamGame[]>;
  /** Every widget reads its data again; each keeps its drawing until the new one is there. */
  readonly refreshData: () => void;
}
export type RotaKit = SiteKit<RotaKitModule>;

const kit = siteKit<RotaKitModule>({
  name: "rotakit",
  base: "rotakit",
  api: ROTAKIT_API,
  host: "__rotakitHost",
  from: "Hoop Rotations",
  expected: (mod) => mod.ROTAKIT_API === ROTAKIT_API && Array.isArray(mod.TEAMS) && [mod.PlayerBars, mod.GameChart, mod.FirstChange, mod.searchPlayers, mod.teamGames, mod.refreshData].every((f) => typeof f === "function"),
});
export const { get: getRotaKit, subscribe: subscribeRotaKit, load: loadRotaKit, check: checkRotaKit } = kit;
