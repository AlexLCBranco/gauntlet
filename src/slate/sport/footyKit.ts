import * as React from "react";
import * as ReactDOM from "react-dom";
import * as jsxRuntime from "react/jsx-runtime";

import type * as Pinned from "./footyPinned";
import { manifestKey, SLATEKIT_API, usableManifest, type Manifest } from "../manifest";

// GT-14: footykit's Slate, loaded at run time, the way calendarkit's is
// (../kit.ts, GT-5). The Football Slate widget draws its cards with
// footykit's own code, from footykit's site (/football/slatekit/, its
// manifest naming the files and the kit's API version): a new card design
// there reaches the whiteboard with footykit's deploy, with no new pin here.
// While the whiteboard is open a newer kit is picked up (checked every few
// minutes and when the tab comes back) and the widgets redraw with it. The
// kit uses this page's React (`globalThis.__footykitHost`).
//
// The same fallback rule as calendarkit's: the pinned copy (package.json,
// ./footyPinned.ts) is used when there is no manifest, the kit is of another
// API version, or its load fails. A page without a Football Slate loads
// none of it.

export const FOOTY_MANIFEST_URL = "/football/slatekit/manifest.json";

/** GT-30: the kit's hover-window calls (footykit FK-108, v0.119.0): a live kit older than that has none of them. */
type GateCalls = "claimPopup" | "releasePopup" | "closeSlatePopups" | "setSlatePopupLayer";
export type FootyKitModule = Omit<typeof Pinned, GateCalls> & Partial<Pick<typeof Pinned, GateCalls>>;
export interface FootyKit extends FootyKitModule {
  /** "live": footykit's current kit from its site; "pinned": this build's own copy. */
  readonly kitSource: "live" | "pinned";
  /** The kit's footykit version ("0.99.0"), or "pinned". */
  readonly kitVersion: string;
  /** What identifies this kit: a different one means the widgets draw again from scratch. */
  readonly kitKey: string;
}

declare global {
  // eslint-disable-next-line no-var
  var __footykitHost: { react: typeof React; reactDom: typeof ReactDOM; jsxRuntime: typeof jsxRuntime } | undefined;
}

let current: FootyKit | null = null;
let loading: Promise<FootyKit> | null = null;
const subs = new Set<() => void>();
const set = (k: FootyKit) => {
  current = k;
  // GT-30: the kit draws its hover windows (the season series too) in the whiteboard's layer, above every item
  k.setSlatePopupLayer?.(footyLayer());
  subs.forEach((f) => f());
};

export const getFootyKit = () => current;

let layer: HTMLElement | null = null;
/** GT-30: the one layer the football cards' hover windows are drawn in (as the NBA cards' popLayer, ../hover.tsx): on
    the page itself, fixed to the window, above the whiteboard, so no item covers a window and it keeps its reading
    size however the widget is scaled. Only the windows in it take the pointer (sport.css). */
export function footyLayer(): HTMLElement {
  if (layer?.isConnected) return layer;
  layer = document.createElement("div");
  layer.className = "gs-footy-pops";
  layer.dataset.testid = "footy-popups";
  document.body.appendChild(layer);
  return layer;
}
export function subscribeFootyKit(fn: () => void) {
  subs.add(fn);
  return () => void subs.delete(fn);
}

/** The manifest when it is one this code can use, else null. */
async function readManifest(): Promise<Manifest | null> {
  try {
    const r = await fetch(FOOTY_MANIFEST_URL, { cache: "no-cache" });
    if (!r.ok) return null;
    return usableManifest(await r.json(), "football");
  } catch {
    return null;
  }
}

let style: HTMLLinkElement | null = null;
/** The kit's stylesheet; resolves once it has loaded (or failed: the cards then have no styles, as offline). */
function useStyle(href: string): Promise<void> {
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = href;
  l.dataset.footykit = "";
  return new Promise((resolve) => {
    l.onload = l.onerror = () => {
      style?.remove();
      style = l;
      resolve();
    };
    document.head.prepend(l);
  });
}

async function loadLive(m: Manifest): Promise<FootyKit> {
  globalThis.__footykitHost = { react: React, reactDom: ReactDOM, jsxRuntime };
  const mod = (await import(/* @vite-ignore */ m.js)) as FootyKitModule;
  if (mod.SLATEKIT_API !== SLATEKIT_API || typeof mod.SlateMatchCard !== "function" || typeof mod.slateMatches !== "function") throw new Error("footykit's slatekit: not the expected kit");
  if (m.css) await useStyle(m.css);
  return { ...mod, kitSource: "live", kitVersion: m.version, kitKey: manifestKey(m) };
}

async function loadPinned(): Promise<FootyKit> {
  const mod = await import("./footyPinned");
  return { ...mod, kitSource: "pinned", kitVersion: "pinned", kitKey: "pinned" };
}

/** The kit, loaded once per page: footykit's current one, else the pinned copy. */
export function footyKitReady(): Promise<FootyKit> {
  if (current) return Promise.resolve(current);
  loading ??= (async () => {
    const m = await readManifest();
    let k: FootyKit;
    try {
      if (!m) throw new Error("footykit's slatekit: no usable manifest");
      k = await loadLive(m);
    } catch (error) {
      if (m) console.warn("Gauntlet: footykit's Slate kit didn't load; using the pinned copy", error);
      k = await loadPinned();
    }
    set(k);
    return k;
  })();
  return loading;
}

/** Looks for a newer kit now: a different one is loaded and the widgets redraw with it. A failure keeps the one shown. */
export async function checkFootyKit(): Promise<void> {
  const k = current;
  if (!k) return;
  const m = await readManifest();
  if (!m || manifestKey(m) === k.kitKey) return;
  try {
    set(await loadLive(m));
  } catch (error) {
    console.warn("Gauntlet: a newer football Slate kit didn't load; keeping the one shown", error);
  }
}
