import { useEffect, useState, useSyncExternalStore } from "react";

import { getBetKit, loadBetKit, startBetKitAgain, subscribeBetKit, type BetKit } from "./betKit";

/** bettracker's kit when it can draw what the widget shows (`draws`: a ladder, GT-79; planned picks, GT-105); `failed`:
    there is none (bettracker did not give one, or only one from before it could). */
export function useKitThat<K extends BetKit>(draws: (kit: BetKit | null) => kit is K): { kit: K | null; failed: boolean; again: () => void } {
  const ks = useSyncExternalStore(subscribeBetKit, getBetKit);
  // the kit kept in this browser may be an older one: only once bettracker was asked for its own is there none
  const [asked, setAsked] = useState(false);
  const load = (start: () => Promise<void>) => {
    setAsked(false);
    void start().then(() => setAsked(true));
  };
  useEffect(() => load(loadBetKit), []);
  const now = ks.status === "ready" ? ks.kit : null;
  const kit = draws(now) ? now : null;
  return { kit, failed: asked && !kit, again: () => load(startBetKitAgain) };
}
