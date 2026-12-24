import * as React from "react";
import * as ReactDOM from "react-dom";
import * as jsxRuntime from "react/jsx-runtime";
import type { ComponentType } from "react";

import { manifestKey, usableManifest, type Manifest } from "../slate/manifest";
import type { DayCards } from "./betsDay";
import type { BetsLayout } from "./BetsShape";
import type { LadderAnswer } from "./ladder";
import type { PlannedDay } from "./planned";

// GT-27: bettracker's betkit, loaded at run time, the way calendarkit's and footykit's Slate kits are (../slate/kit.ts,
// GT-5). The Bets widget draws its cards with bettracker's own code, from bettracker's site (/bets/betkit/, its
// manifest naming the files and the kit's API version; bettracker BT-82): a card redesign there reaches the
// whiteboard with bettracker's deploy, with no change here. The kit uses this page's React (`globalThis.__betkitHost`).
//
// There is no pinned copy: bettracker is not a package of this repo. So that the network never holds up drawing,
// the manifest used last is kept in this browser and the kit is loaded from it at once (its files' names change
// with their content, so the browser has them); the manifest is asked for meanwhile, and a different kit replaces
// the one shown. The kit's two files are also kept in this browser (Cache Storage), so that when bettracker cannot
// be reached at all the last cards it gave can still be drawn, marked as old. A page without a Bets widget loads
// none of this.

/** The kit API this code is written for (bettracker's src/betkit/api.ts). */
export const BETKIT_API = 1;
export const BETS_MANIFEST_URL = "/bets/betkit/manifest.json";
/** GT-28: how often, at most, an open whiteboard looks for a newer kit (when the tab comes back or a widget's refresh mark is clicked; no timer). */
export const BETKIT_CHECK_MS = 5 * 60_000;
const KEPT_MANIFEST = "gauntlet:betkit";

/** What the whiteboard uses of the kit (bettracker's src/betkit/kit.tsx). */
export interface BetKitModule {
  readonly BETKIT_API: number;
  /** The `api` of a day's answer this kit draws. */
  readonly DAY_CARDS_API: number;
  /** A day's bets: rows in one list (bettracker BT-144), or, with look "cards", its cards side by side as "Copy
      cards" draws them. A kit kept from before BT-144 draws the cards whatever it is asked. */
  readonly BetCards: ComponentType<{ day: DayCards; look?: BetsLayout }>;
  /** Where a day's cards are read: "/bets/api/cards?date=2026-12-07"; with money "both" (GT-37), every bet of the day. */
  readonly dayCardsUrl: (date: string, unitsView?: boolean, money?: "real" | "bonus" | "hypothetical" | "both") => string;
  /** GT-79, from bettracker BT-147 on (a kit kept from before has none of the three): the `api` of a ladder's answer
      this kit draws, the ladder drawn, and where one is read by its id. */
  readonly LADDER_API?: number;
  readonly LadderCard?: ComponentType<{ ladder: LadderAnswer }>;
  readonly ladderUrl?: (id: string) => string;
  /** GT-105, from bettracker BT-171 on (a kit kept from before has none of the three): the `api` of a day's planned picks
      this kit draws, the picks drawn, and where a day's are read. */
  readonly PLANNED_API?: number;
  readonly PlannedCard?: ComponentType<{ day: PlannedDay }>;
  readonly plannedUrl?: (date: string) => string;
}
export interface BetKit extends BetKitModule {
  /** The kit's bettracker version ("0.122.0"). */
  readonly kitVersion: string;
  /** What identifies this kit: a different one means the widgets draw again from scratch. */
  readonly kitKey: string;
}
export type BetKitState = { readonly status: "idle" | "loading" | "failed" } | { readonly status: "ready"; readonly kit: BetKit };

declare global {
  // eslint-disable-next-line no-var
  var __betkitHost: { react: typeof React; reactDom: typeof ReactDOM; jsxRuntime: typeof jsxRuntime; api: number } | undefined;
}

let state: BetKitState = { status: "idle" };
const subs = new Set<() => void>();
const set = (s: BetKitState) => {
  state = s;
  subs.forEach((f) => f());
};

export const getBetKit = () => state;
export function subscribeBetKit(fn: () => void) {
  subs.add(fn);
  return () => void subs.delete(fn);
}

/** The manifest when it is one this code can use, else null. */
async function readManifest(): Promise<Manifest | null> {
  try {
    const r = await fetch(BETS_MANIFEST_URL, { cache: "no-cache" });
    if (!r.ok) return null;
    return usableManifest(await r.json(), "bets", BETKIT_API);
  } catch {
    return null;
  }
}

function keptManifest(): Manifest | null {
  try {
    return usableManifest(JSON.parse(localStorage.getItem(KEPT_MANIFEST) ?? "null"), "bets", BETKIT_API);
  } catch {
    return null;
  }
}
function keepManifest(m: Manifest) {
  try {
    localStorage.setItem(KEPT_MANIFEST, JSON.stringify(m));
  } catch {
    // Storage full: the next load waits for the manifest.
  }
}

const KIT_CACHE = "gauntlet-betkit";
/** Keeps the kit's files in this browser (only the kit in use: an older one's go), unless they are kept already. */
async function keepFiles(m: Manifest): Promise<void> {
  try {
    const cache = await caches.open(KIT_CACHE);
    const urls = [m.js, ...(m.css ? [m.css] : [])];
    if ((await Promise.all(urls.map((u) => cache.match(u)))).every(Boolean)) return;
    await cache.addAll(urls);
    for (const k of await cache.keys()) if (!urls.includes(new URL(k.url).pathname + new URL(k.url).search)) await cache.delete(k);
  } catch {
    // No Cache Storage, or bettracker gone meanwhile: nothing is kept this time.
  }
}
/** A kept file's text, or null. */
async function keptFile(url: string): Promise<string | null> {
  try {
    const r = await (await caches.open(KIT_CACHE)).match(url);
    return r ? await r.text() : null;
  } catch {
    return null;
  }
}

let style: HTMLElement | null = null;
/** The kit's stylesheet (it only reaches what is inside ".betkit"); resolves once it has loaded, from bettracker
    or, when it cannot be reached, from the copy kept here (with neither, the cards have no styles). */
function useStyle(href: string): Promise<void> {
  if (style?.dataset.href === href) return Promise.resolve();
  const swap = (el: HTMLElement) => {
    el.dataset.betkit = "";
    el.dataset.href = href;
    style?.remove();
    style = el;
  };
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = href;
  return new Promise((resolve) => {
    l.onload = () => {
      swap(l);
      resolve();
    };
    l.onerror = async () => {
      l.remove();
      const text = await keptFile(href);
      if (text !== null) {
        const st = document.createElement("style");
        st.textContent = text;
        document.head.prepend(st);
        swap(st);
      }
      resolve();
    };
    document.head.prepend(l);
  });
}

/** The kit's code: from bettracker, or, when it cannot be reached, the copy of that same file kept here. */
async function importKit(js: string): Promise<BetKitModule> {
  try {
    return (await import(/* @vite-ignore */ js)) as BetKitModule;
  } catch (error) {
    const text = await keptFile(js);
    if (text === null) throw error;
    const url = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
    try {
      return (await import(/* @vite-ignore */ url)) as BetKitModule;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

async function loadLive(m: Manifest): Promise<BetKit> {
  globalThis.__betkitHost = { react: React, reactDom: ReactDOM, jsxRuntime, api: BETKIT_API };
  const mod = await importKit(m.js);
  if (mod.BETKIT_API !== BETKIT_API || typeof mod.BetCards !== "function" || typeof mod.dayCardsUrl !== "function" || typeof mod.DAY_CARDS_API !== "number") throw new Error("betkit: not the expected kit");
  if (m.css) await useStyle(m.css);
  void keepFiles(m);
  return { BETKIT_API: mod.BETKIT_API, DAY_CARDS_API: mod.DAY_CARDS_API, BetCards: mod.BetCards, dayCardsUrl: mod.dayCardsUrl, LADDER_API: mod.LADDER_API, LadderCard: mod.LadderCard, ladderUrl: mod.ladderUrl, PLANNED_API: mod.PLANNED_API, PlannedCard: mod.PlannedCard, plannedUrl: mod.plannedUrl, kitVersion: m.version, kitKey: manifestKey(m) };
}

/** Loads the manifest's kit when it is not the one shown. True when the kit shown is now the manifest's. */
async function use(m: Manifest): Promise<boolean> {
  if (state.status === "ready" && state.kit.kitKey === manifestKey(m)) {
    keepManifest(m);
    return true;
  }
  try {
    const kit = await loadLive(m);
    keepManifest(m);
    set({ status: "ready", kit });
    return true;
  } catch (error) {
    console.warn("Gauntlet: bettracker's betkit didn't load", error);
    return false;
  }
}

let checkedAt = 0;
/**
 * GT-28: looks for a newer kit, as the Slate does for its own (../slate/kit.ts): a manifest naming other files is
 * loaded and the widgets draw again with it. At most once every BETKIT_CHECK_MS; a failure keeps the kit shown.
 */
export async function checkBetKit(now: number = Date.now()): Promise<void> {
  if (state.status !== "ready" || now - checkedAt < BETKIT_CHECK_MS) return;
  checkedAt = now;
  const m = await readManifest();
  if (m) await use(m);
}

/** GT-36: a crash screen's "Try again": the kit loaded again when it failed, else a newer one looked for now. */
export function startBetKitAgain(): Promise<void> {
  if (state.status !== "ready") return loadBetKit();
  checkedAt = 0;
  return checkBetKit();
}

let loading: Promise<void> | null = null;
/**
 * Starts loading the kit (once; again after a failure): at once from the manifest kept in this browser, then the
 * one bettracker serves now when it names other files. "failed" only when neither gave a kit.
 */
export function loadBetKit(): Promise<void> {
  if (state.status === "ready" && !loading) return Promise.resolve();
  loading ??= (async () => {
    if (state.status !== "loading") set({ status: "loading" });
    checkedAt = Date.now();
    const fresh = readManifest();
    const kept = keptManifest();
    if (kept) {
      try {
        set({ status: "ready", kit: await loadLive(kept) });
      } catch {
        // The kept kit's files are gone (a newer bettracker): the manifest served now says which to use.
      }
    }
    const m = await fresh;
    if (m) await use(m);
    if (getBetKit().status !== "ready") set({ status: "failed" });
  })().finally(() => {
    loading = null;
  });
  return loading;
}
