import { useEffect, useSyncExternalStore } from "react";

import { footballDays } from "../../pages/daySports";
import { daysFromSlate } from "../../pages/daySportsLive";
import { KIT_CHECK_MS } from "../kit";
import { SLATE_TIME_ZONE } from "../today";
import { checkFootyKit, getFootyKit, subscribeFootyKit, type FootyKit } from "./footyKit";
import type { FootyData } from "./footyPinned";

// footykit's data: fetched and indexed once per kit (its loader keeps the
// one promise), shared by every Football Slate on every page and (GT-145) a
// match's board. The font is waited for too, so the first sizing measures the
// cards' real text.
type Data = { status: "idle" | "loading" | "failed" } | { status: "ready"; data: FootyData };
let data: Data = { status: "idle" };
const dataSubs = new Set<() => void>();
const setData = (d: Data) => {
  data = d;
  dataSubs.forEach((f) => f());
};
subscribeFootyKit(() => setData({ status: "idle" }));
const FONT = '400 14px "Inter fk"';
/** Asks for the data (again, after a failure). */
export function loadFooty(kit: FootyKit) {
  if (data.status === "loading" || data.status === "ready") return;
  setData({ status: "loading" });
  const font = document.fonts?.load(FONT).catch(() => []);
  const file = kit.loadFootyData(SLATE_TIME_ZONE);
  // GT-162: the days with football, for the buttons of a day's board
  daysFromSlate("football", file, (d) => footballDays(d.snap));
  Promise.all([file, font]).then(
    ([d]) => getFootyKit() === kit && setData({ status: "ready", data: d }),
    () => getFootyKit() === kit && setData({ status: "failed" }),
  );
}
const subscribeData = (fn: () => void) => {
  dataSubs.add(fn);
  return () => void dataSubs.delete(fn);
};

/** footykit's data for this kit, asked for when nobody has yet. */
export function useFootyData(kit: FootyKit): Data {
  const d = useSyncExternalStore(subscribeData, () => data);
  useEffect(() => loadFooty(kit), [kit]);
  return d;
}

// While any Football Slate (or a match's bar) is on screen: every KIT_CHECK_MS, and when the
// tab comes back, look for a newer kit (as the NBA Slate does, GT-5).
let watching = 0;
let stopWatch = () => {};
export function watchFooty() {
  if (watching++ === 0) {
    const check = () => document.visibilityState === "visible" && void checkFootyKit();
    const t = setInterval(check, KIT_CHECK_MS);
    document.addEventListener("visibilitychange", check);
    stopWatch = () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", check);
    };
  }
  return () => {
    if (--watching === 0) stopWatch();
  };
}
