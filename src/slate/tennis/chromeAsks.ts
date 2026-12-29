import { useEffect, useState } from "react";

// GT-156: Chrome asks the owner once whether this site may reach his PC ("access other apps and services on this
// device"). Until he answers, a request to TennisKit just waits. The permission's name changed between versions.

const NAMES = ["loopback-network", "local-network-access"];
/** A request that waits this long is waiting for him (one to a TennisKit that is off fails sooner). */
const WAITS_MS = 3_000;

async function permission(): Promise<PermissionState | null> {
  for (const name of NAMES) {
    try {
      return (await navigator.permissions.query({ name: name as PermissionName })).state;
    } catch {
      // not a name this browser knows
    }
  }
  return null;
}

/** `waiting`: a request to TennisKit is on its way; `failed`: it did not get there. → what Chrome has to do with it. */
export function useChromeAsks(waiting: boolean, failed: boolean): "asking" | "refused" | null {
  const [said, setSaid] = useState<"asking" | "refused" | null>(null);
  useEffect(() => {
    let gone = false;
    const look = (state: PermissionState, say: "asking" | "refused") => void permission().then((p) => !gone && setSaid(p === state ? say : null));
    if (failed) look("denied", "refused");
    const timer = waiting ? setTimeout(() => look("prompt", "asking"), WAITS_MS) : undefined;
    if (!waiting && !failed) setSaid(null);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [waiting, failed]);
  return said;
}
