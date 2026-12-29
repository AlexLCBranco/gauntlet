import * as React from "react";
import * as ReactDOM from "react-dom";
import * as jsxRuntime from "react/jsx-runtime";

import { KIT_SITES, kitFiles, manifestKey, usableManifest, type KitBase, type Manifest } from "../slate/manifest";

// A widget kit read from its own address, not through this site: Hoop Rotations' (GT-124) and TennisKit's (GT-156).
// The manifest used last is kept in this browser and the kit is loaded from it at once, the manifest served now is
// asked for meanwhile, and a different kit replaces the one shown. The kit's two files are kept too (Cache Storage), so
// the kit still loads with its site out of reach. A page without a widget of the kit loads none of this.

/** How often, at most, an open whiteboard looks for a newer kit. */
const KIT_CHECK_MS = 5 * 60_000;

export type SiteKit<M> = M & {
  readonly kitVersion: string;
  /** What identifies this kit: a different one means the widgets draw again from scratch. */
  readonly kitKey: string;
};
export type SiteKitState<M> = { readonly status: "idle" | "loading" | "failed" } | { readonly status: "ready"; readonly kit: SiteKit<M> };

interface Options<M> {
  /** What this browser keeps it under: "gauntlet:<name>" (the manifest) and "gauntlet-<name>" (the files). */
  readonly name: string;
  readonly base: KitBase;
  /** The kit API this code is written for. */
  readonly api: number;
  /** Where the kit looks for this page's React (on globalThis). */
  readonly host: string;
  /** Whether the file loaded is the expected kit. */
  readonly expected: (mod: M) => boolean;
  /** Whose kit it is, for the console. */
  readonly from: string;
}

export function siteKit<M extends object>({ name, base, api, host, expected, from }: Options<M>) {
  const site = KIT_SITES[base];
  const keptUnder = `gauntlet:${name}`;
  const cacheName = `gauntlet-${name}`;

  let state: SiteKitState<M> = { status: "idle" };
  const subs = new Set<() => void>();
  const set = (s: SiteKitState<M>) => {
    state = s;
    subs.forEach((f) => f());
  };
  const get = (): SiteKitState<M> => state;
  const subscribe = (fn: () => void) => {
    subs.add(fn);
    return () => void subs.delete(fn);
  };

  const usable = (m: unknown) => usableManifest(m, base, api);
  async function readManifest(): Promise<Manifest | null> {
    try {
      const r = await fetch(`${site}/${base}/manifest.json`, { cache: "no-cache" });
      return r.ok ? usable(await r.json()) : null;
    } catch {
      return null;
    }
  }
  function keptManifest(): Manifest | null {
    try {
      return usable(JSON.parse(localStorage.getItem(keptUnder) ?? "null"));
    } catch {
      return null;
    }
  }
  function keepManifest(m: Manifest) {
    try {
      localStorage.setItem(keptUnder, JSON.stringify(m));
    } catch {
      // Storage full: the next load waits for the manifest.
    }
  }

  /** Keeps the files of the kit in use in this browser (an older one's go). */
  async function keepFiles(m: Manifest): Promise<void> {
    try {
      const cache = await caches.open(cacheName);
      const urls = kitFiles(m, base);
      if (!(await Promise.all(urls.map((u) => cache.match(u)))).every(Boolean)) await cache.addAll(urls);
      for (const k of await cache.keys()) if (!urls.includes(k.url)) await cache.delete(k);
    } catch {
      // No Cache Storage, or the site gone meanwhile: nothing is kept this time.
    }
  }
  /** Whether this browser has loaded the kit before. (Not asked of the kept manifest: a backup takes that to another PC.) */
  async function reachedBefore(): Promise<boolean> {
    try {
      return (await caches.has(cacheName)) && (await (await caches.open(cacheName)).keys()).length > 0;
    } catch {
      return false;
    }
  }
  /** A file's text: the copy kept here (a file's name changes with its content), else from the site. */
  async function textOf(url: string): Promise<string> {
    const kept = await caches
      .open(cacheName)
      .then((c) => c.match(url))
      .catch(() => undefined);
    const r = kept ?? (await fetch(url));
    if (!r.ok) throw new Error(`${name}: ${url} answered ${r.status}`);
    return r.text();
  }

  let style: HTMLStyleElement | null = null;
  /** The kit's stylesheet (its rules only reach what is inside the kit's own root). */
  async function useStyle(url: string): Promise<void> {
    if (style?.dataset.href === url) return;
    const next = document.createElement("style");
    next.dataset[name] = "";
    next.dataset.href = url;
    next.textContent = await textOf(url);
    document.head.prepend(next);
    style?.remove();
    style = next;
  }

  async function importKit(url: string): Promise<M> {
    try {
      return (await import(/* @vite-ignore */ url)) as M;
    } catch {
      // Out of reach: the copy kept here (it then reads its data from its own site's address).
      const blob = URL.createObjectURL(new Blob([await textOf(url)], { type: "text/javascript" }));
      try {
        return (await import(/* @vite-ignore */ blob)) as M;
      } finally {
        URL.revokeObjectURL(blob);
      }
    }
  }

  async function loadLive(m: Manifest): Promise<SiteKit<M>> {
    (globalThis as Record<string, unknown>)[host] = { react: React, reactDom: ReactDOM, jsxRuntime, api };
    const [js, css] = kitFiles(m, base);
    const mod = await importKit(js!);
    if (!expected(mod)) throw new Error(`${name}: not the expected kit`);
    if (css) await useStyle(css);
    void keepFiles(m);
    return { ...mod, kitVersion: m.version, kitKey: manifestKey(m) };
  }

  /** Loads the manifest's kit when it is not the one shown. */
  async function use(m: Manifest): Promise<void> {
    if (state.status !== "ready" || state.kit.kitKey !== manifestKey(m)) {
      try {
        set({ status: "ready", kit: await loadLive(m) });
      } catch (error) {
        console.warn(`Gauntlet: ${from}'s widget kit didn't load`, error);
        return;
      }
    }
    keepManifest(m);
  }

  let checkedAt = 0;
  /** Looks for a newer kit, at most every KIT_CHECK_MS; a failure keeps the one shown. */
  async function check(): Promise<void> {
    if (state.status !== "ready" || Date.now() - checkedAt < KIT_CHECK_MS) return;
    checkedAt = Date.now();
    const m = await readManifest();
    if (m) await use(m);
  }

  let loading: Promise<void> | null = null;
  /** Starts loading the kit (once; again after a failure). "failed" only when neither the kept manifest nor the one served now gave a kit. */
  function load(): Promise<void> {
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
      if (get().status !== "ready") set({ status: "failed" });
    })().finally(() => {
      loading = null;
    });
    return loading;
  }

  return { get, subscribe, load, check, reachedBefore };
}
