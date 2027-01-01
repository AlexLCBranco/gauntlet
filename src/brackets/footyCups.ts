// GT-155: the cups FootyKit has a bracket for, from its kit at run time and the file its Slates read (one file for all the
// cups; the World Cup's own files only when it is chosen).

import { checkFootyKit, footyKitReady, getFootyKit } from "../slate/sport/footyKit";
import type { FootyData } from "../slate/sport/footyPinned";
import { SLATE_TIME_ZONE } from "../slate/today";
import { cupTitle, hasTeams, type CupBracket } from "./cups";

/** FK-149 (v0.156.0): a kit older than that has none of them. */
interface CupCalls {
  cupBracketComps(data: FootyData): { comp: string; name: string }[];
  cupBracket(data: FootyData, comp: string, worldCup?: unknown): CupBracket | undefined;
  loadWorldCup(year: number): Promise<unknown>;
}
const WORLD_CUP = "fifa.world";
/** The latest one played. FootyKit gives no list of its World Cups. */
const WORLD_CUP_YEAR = 2026;

async function kitWithCups() {
  let kit = await footyKitReady();
  if (!("cupBracket" in kit)) {
    // an older kit: a newer one may be on FootyKit's site by now
    await checkFootyKit();
    kit = getFootyKit() ?? kit;
  }
  if (!("cupBracket" in kit)) throw new Error("FootyKit's kit has no cup brackets");
  return kit as typeof kit & CupCalls;
}

export interface CupChoice {
  readonly comp: string;
  readonly label: string;
  /** Whether any of its teams is known. */
  readonly ready: boolean;
}

/** The cups to choose from, those with nobody in them yet last. */
export async function cupChoices(): Promise<CupChoice[]> {
  const kit = await kitWithCups();
  const data = await kit.loadFootyData(SLATE_TIME_ZONE);
  const cups = kit.cupBracketComps(data).flatMap(({ comp }) => {
    const cup = kit.cupBracket(data, comp);
    return cup ? [{ comp, label: cupTitle(cup), ready: hasTeams(cup) }] : [];
  });
  return [...cups.filter((c) => c.ready), { comp: WORLD_CUP, label: `World Cup ${WORLD_CUP_YEAR}`, ready: true }, ...cups.filter((c) => !c.ready)];
}

export async function readCup(comp: string): Promise<CupBracket> {
  const kit = await kitWithCups();
  const [data, worldCup] = await Promise.all([kit.loadFootyData(SLATE_TIME_ZONE), comp === WORLD_CUP ? kit.loadWorldCup(WORLD_CUP_YEAR) : undefined]);
  const cup = kit.cupBracket(data, comp, worldCup);
  if (!cup) throw new Error(`FootyKit has no bracket for ${comp}`);
  return cup;
}
