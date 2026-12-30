// GT-154: LinkKit's bracket drawn on the whiteboard and played there without "editing" it: a hover lights the path and a
// click picks. LinkKit draws a map nobody edits from a read-only copy; here that copy also takes the hover, and a pick goes
// through LinkKit's own store, as its reset does (one undo step of the page: pageUndo.ts).

import { useEffect, useRef, useState } from "react";

import { flushMap, onKeyChanged, openWhiteboardMap, readDisplayMap, useMapStore, useSyncNotice, closeOpenMap, type DisplayMap } from "../maps/linkkit";

/** The bracket as stored, kept current (another tab's picks, an undo). */
export function useShownBracket(mapId: string): DisplayMap {
  const [display, setDisplay] = useState<DisplayMap>(() => readDisplayMap(mapId));
  const store = useRef(display.store);
  useEffect(() => {
    const read = () => {
      const next = readDisplayMap(mapId, store.current);
      store.current = next.store;
      setDisplay(next);
    };
    read();
    return onKeyChanged((key) => {
      if (key === "*" || key === `linkkit:map:${mapId}` || key === "linkkit:trash:maps") read();
    });
  }, [mapId]);
  return display;
}

/** A click on a team: it wins its match and goes on; the winner again: taken back, and what hung on it with it. */
export function pickTeam(mapId: string, match: string, slot: 0 | 1): void {
  const wasOpen = useMapStore.getState().map.id === mapId;
  if (!openWhiteboardMap(mapId)) return;
  try {
    useMapStore.getState().pickWinner(match as never, slot);
    flushMap();
    // LinkKit's "Cleared 2 later results · Undo" acts on the open map, which this one no longer is: Ctrl+Z does it here
    useSyncNotice.getState().dismiss();
  } finally {
    if (!wasOpen) closeOpenMap();
  }
}
