import type { ComponentType } from "react";

import { siteKit, type SiteKit } from "../../widgets/siteKit";

// GT-156: TennisKit's widget kit (tenniskit TK-20), loaded at run time from TennisKit running on this PC
// (../../widgets/siteKit.ts): nothing of TennisKit is online. TennisKit lets exactly https://gauntlet-home.vercel.app
// read it, so a local copy of this site can't; the tests use a saved copy. The kit asks for its own data, looks again
// every 30 seconds and when the tab comes back, and says how it went in its `data-state`.

/** The kit API this code is written for (tenniskit's src/kit/api.ts). */
export const TENNISKIT_API = 1;

export interface DayTournament {
  readonly id: string;
  readonly name: string;
  readonly matches: number;
}
/** What the whiteboard uses of the kit (tenniskit's src/kit/kit.tsx). */
interface TennisKitModule {
  readonly SLATEKIT_API: number;
  /** Always 1840 px wide, as high as it needs. */
  readonly Slate: ComponentType<{ day: string; tournaments?: readonly string[] }>;
  /** The day's tournaments, in the Slate's order. */
  readonly tournamentsOn: (day: string) => Promise<DayTournament[]>;
  /** The first and the last day there is. */
  readonly daySpan: () => Promise<{ first: string; last: string }>;
  /** Every Slate looks for something newer at once. */
  readonly refreshData: () => void;
}
export type TennisKit = SiteKit<TennisKitModule>;

const kit = siteKit<TennisKitModule>({
  name: "tenniskit",
  base: "slatekit",
  api: TENNISKIT_API,
  host: "__tenniskitHost",
  from: "TennisKit",
  expected: (mod) => mod.SLATEKIT_API === TENNISKIT_API && [mod.Slate, mod.tournamentsOn, mod.daySpan, mod.refreshData].every((f) => typeof f === "function"),
});
export const { get: getTennisKit, subscribe: subscribeTennisKit, load: loadTennisKit, check: checkTennisKit, reachedBefore: reachedTennisKit } = kit;
