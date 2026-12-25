import * as React from "react";
import * as ReactDOM from "react-dom";
import * as jsxRuntime from "react/jsx-runtime";
import type { ComponentType } from "react";

import { manifestKey, usableManifest, type Manifest } from "../slate/manifest";
import type { Team } from "./rotations";

// GT-124: Hoop Rotations' widget kit ("rotakit", rotationkit RK-48), loaded at run time as bettracker's is
// (../bets/betKit.ts): the manifest used last is kept in this browser and the kit is loaded from it at once, the
// manifest served now is asked for meanwhile, and a different kit replaces the one shown. The kit's two files are kept
// too (Cache Storage), so with Hoop Rotations out of reach the last picture can still be drawn. A page without a
// Rotations widget loads none of this.
//
// Unlike the other kits it is read from its own site, not through this one: Hoop Rotations lets exactly
// https://gauntlet-home.vercel.app read its kit and data (so a local copy of this site cannot; the tests use a saved
// copy). The kit fetches its own data and says how it went in its `data-state`.

/** The kit API this code is written for (rotationkit's src/rotakit/api.ts). */
export const ROTAKIT_API = 1;
export const ROTATIONS_SITE = "https://rotationkit.vercel.app";
const MANIFEST_URL = `${ROTATIONS_SITE}/rotakit/manifest.json`;
const KEPT_MANIFEST = "gauntlet:rotakit";
const KIT_CACHE = "gauntlet-rotakit";
/** How often, at most, an open whiteboard looks for a newer kit. */
const KIT_CHECK_MS = 5 * 60_000;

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
export interface RotaKit extends RotaKitModule {
  readonly kitVersion: string;
  /** What identifies this kit: a different one means the widgets draw again from scratch. */
  readonly kitKey: string;
}
export type RotaKitState = { readonly status: "idle" | "loading" | "failed" } | { readonly status: "ready"; readonly kit: RotaKit };

declare global {
  // eslint-disable-next-line no-var
  var __rotakitHost: { react: typeof React; reactDom: typeof ReactDOM; jsxRuntime: typeof jsxRuntime; api: number } | undefined;
}

let state: RotaKitState = { status: "idle" };
const subs = new Set<() => void>();
const set = (s: RotaKitState) => {
  state = s;
  subs.forEach((f) => f());
};
export const getRotaKit = () => state;
export function subscribeRotaKit(fn: () => void) {
  subs.add(fn);
  return () => void subs.delete(fn);
}

const usable = (m: unknown) => usableManifest(m, "rotakit", ROTAKIT_API);
async function readManifest(): Promise<Manifest | null> {
  try {
    const r = await fetch(MANIFEST_URL, { cache: "no-cache" });
    return r.ok ? usable(await r.json()) : null;
  } catch {
    return null;
  }
}
function keptManifest(): Manifest | null {
  try {
    return usable(JSON.parse(localStorage.getItem(KEPT_MANIFEST) ?? "null"));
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

const filesOf = (m: Manifest) => [m.js, ...(m.css ? [m.css] : [])].map((f) => ROTATIONS_SITE + f);
/** Keeps the files of the kit in use in this browser (an older one's go). */
async function keepFiles(m: Manifest): Promise<void> {
  try {
    const cache = await caches.open(KIT_CACHE);
    const urls = filesOf(m);
    if (!(await Promise.all(urls.map((u) => cache.match(u)))).every(Boolean)) await cache.addAll(urls);
    for (const k of await cache.keys()) if (!urls.includes(k.url)) await cache.delete(k);
  } catch {
    // No Cache Storage, or Hoop Rotations gone meanwhile: nothing is kept this time.
  }
}
/** A file's text: the copy kept here (a file's name changes with its content), else from Hoop Rotations. */
async function textOf(url: string): Promise<string> {
  const kept = await caches
    .open(KIT_CACHE)
    .then((c) => c.match(url))
    .catch(() => undefined);
  const r = kept ?? (await fetch(url));
  if (!r.ok) throw new Error(`rotakit: ${url} answered ${r.status}`);
  return r.text();
}

let style: HTMLStyleElement | null = null;
/** The kit's stylesheet (it only reaches what is inside ".rotakit"). */
async function useStyle(url: string): Promise<void> {
  if (style?.dataset.href === url) return;
  const next = document.createElement("style");
  next.dataset.rotakit = "";
  next.dataset.href = url;
  next.textContent = await textOf(url);
  document.head.prepend(next);
  style?.remove();
  style = next;
}

async function importKit(url: string): Promise<RotaKitModule> {
  try {
    return (await import(/* @vite-ignore */ url)) as RotaKitModule;
  } catch {
    // Out of reach: the copy kept here (it then reads its data from its own site's address).
    const blob = URL.createObjectURL(new Blob([await textOf(url)], { type: "text/javascript" }));
    try {
      return (await import(/* @vite-ignore */ blob)) as RotaKitModule;
    } finally {
      URL.revokeObjectURL(blob);
    }
  }
}

async function loadLive(m: Manifest): Promise<RotaKit> {
  globalThis.__rotakitHost = { react: React, reactDom: ReactDOM, jsxRuntime, api: ROTAKIT_API };
  const mod = await importKit(ROTATIONS_SITE + m.js);
  const needed = [mod.PlayerBars, mod.GameChart, mod.FirstChange, mod.searchPlayers, mod.teamGames, mod.refreshData];
  if (mod.ROTAKIT_API !== ROTAKIT_API || !Array.isArray(mod.TEAMS) || needed.some((f) => typeof f !== "function")) throw new Error("rotakit: not the expected kit");
  if (m.css) await useStyle(ROTATIONS_SITE + m.css);
  void keepFiles(m);
  return { ...mod, kitVersion: m.version, kitKey: manifestKey(m) };
}

/** Loads the manifest's kit when it is not the one shown. */
async function use(m: Manifest): Promise<void> {
  if (state.status !== "ready" || state.kit.kitKey !== manifestKey(m)) {
    try {
      set({ status: "ready", kit: await loadLive(m) });
    } catch (error) {
      console.warn("Gauntlet: Hoop Rotations' widget kit didn't load", error);
      return;
    }
  }
  keepManifest(m);
}

let checkedAt = 0;
/** Looks for a newer kit, at most every KIT_CHECK_MS; a failure keeps the one shown. */
export async function checkRotaKit(): Promise<void> {
  if (state.status !== "ready" || Date.now() - checkedAt < KIT_CHECK_MS) return;
  checkedAt = Date.now();
  const m = await readManifest();
  if (m) await use(m);
}

let loading: Promise<void> | null = null;
/** Starts loading the kit (once; again after a failure). "failed" only when neither the kept manifest nor the one served now gave a kit. */
export function loadRotaKit(): Promise<void> {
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
        // The kept kit's files are gone: the manifest served now says which to use.
      }
    }
    const m = await fresh;
    if (m) await use(m);
    if (getRotaKit().status !== "ready") set({ status: "failed" });
  })().finally(() => {
    loading = null;
  });
  return loading;
}
