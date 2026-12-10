import { useEffect, useMemo, useState } from "react";
import { Tldraw, type Editor, type TLAsset, type TLAssetStore, type TLComponents, type TLRecord, type TLStoreSnapshot } from "tldraw";
import "tldraw/tldraw.css";

import { SCHEDULE_URL } from "../../archive/archive";
import { holdBundle } from "../../archive/store";
import { BoardkitParts } from "../../boards/BoardkitParts";
import { LinkBadges } from "../../links/LinkBadges";
import { linkOpener } from "../../links/opener";
import { MapParts } from "../../maps/linkkit";
import { SLATE_TYPE } from "../../slate/SlateShape";
import { shapeUtils } from "../../whiteboard/shapeUtils";
import "../../whiteboard/whiteboard.css";
import { ShapeFailed } from "../../widgets/WidgetBoundary";
import type { LibraryFile } from "../format";
import { listedDay, longDay } from "../list";
import { withSlateFallback } from "../open";
import { readCopy, readPicture } from "../shelf";
import { go } from "./nav";

// GT-32 step 2: one saved board, opened from the library look-only and
// alive. It is the whiteboard itself (the same shapes and widgets), in a
// store of this tab only: nothing is written anywhere, not to the
// whiteboard, not to the copy. Read-only (tldraw's own), so nothing can be
// moved, edited or deleted; pointing and clicking work: the Slates' and
// boards' hover windows, links in boards, maps and on items.
// Its widgets show the live boards, maps, nights and bets days; an NBA
// Slate whose day the live schedule no longer has draws from the copy
// (open.ts). Its pictures are read from the save folder's gauntlet-images.

/** Set by the whiteboard once its first-visit defaults (dark) are applied (Whiteboard.tsx). */
const DEFAULTS_KEY = "gauntlet:whiteboard:defaults";

type Got = { state: "loading" } | { state: "failed"; text: string } | { state: "needs-permission" } | { state: "ready"; copy: LibraryFile; shapes: unknown[] };

async function load(file: string): Promise<Got> {
  const copy = await readCopy(file);
  if (copy === "needs-permission") return { state: "needs-permission" };
  if (typeof copy === "string") return { state: "failed", text: copy };
  let shapes = [...copy.content.shapes] as { type: string; props: unknown; meta: unknown }[];
  if (copy.slate && shapes.some((s) => s.type === SLATE_TYPE)) {
    let live: unknown = null;
    try {
      const r = await fetch(SCHEDULE_URL);
      if (r.ok) live = await r.json();
    } catch {
      // The live schedule can't be read: the Slates draw from the copy.
    }
    const key = `library:${copy.pageId}:${copy.savedAt}`;
    holdBundle(key, copy.slate);
    shapes = withSlateFallback(shapes, SLATE_TYPE, copy.slate, live, key, copy.savedAt);
  }
  return { state: "ready", copy, shapes };
}

const components: TLComponents = {
  MainMenu: null,
  PageMenu: null,
  QuickActions: null,
  ActionsMenu: null,
  StylePanel: null,
  HelperButtons: null,
  Toolbar: null,
  HelpMenu: null,
  ContextMenu: null,
  DebugMenu: null,
  DebugPanel: null,
  SharePanel: null,
  InFrontOfTheCanvas: LinkBadges,
  ShapeErrorFallback: ShapeFailed,
};

export default function SavedBoard({ file }: { file: string }) {
  const [got, setGot] = useState<Got>({ state: "loading" });
  useEffect(() => {
    let on = true;
    void load(file).then((g) => on && setGot(g));
    return () => {
      on = false;
    };
  }, [file]);
  const copy = got.state === "ready" ? got.copy : null;
  useEffect(() => {
    if (copy) document.title = `${copy.page} — Saved boards`;
  }, [copy]);

  // Pictures come from the save folder (the copy names each one's file).
  const assets = useMemo<TLAssetStore | null>(() => {
    if (!copy) return null;
    const urls = new Map<string, Promise<string | null>>();
    return {
      upload: () => Promise.reject(new Error("A saved board is look-only.")),
      resolve: (asset: TLAsset) => {
        const name = copy.pictures[asset.id];
        if (!name) return (asset.props as { src?: string | null }).src ?? null;
        let url = urls.get(name);
        if (!url) urls.set(name, (url = readPicture(name).then((b) => (b ? URL.createObjectURL(b) : null))));
        return url;
      },
    };
  }, [copy]);

  const bar = (
    <header className="lib-bar">
      <button type="button" className="lib-bar-back" data-testid="saved-board-back" onClick={() => go(null)}>
        ← Saved boards
      </button>
      {copy && (
        <>
          <span className="lib-bar-name" data-testid="saved-board-name">
            {copy.page}
          </span>
          <span className="lib-bar-day">{longDay(listedDay(copy))}</span>
          <span className="lib-bar-look" title="To change this board, put it back in the whiteboard (coming soon).">
            Look only: point at things and click links. Nothing here can be changed.
          </span>
        </>
      )}
    </header>
  );

  if (got.state !== "ready" || !assets) {
    return (
      <main className="lib">
        {bar}
        {got.state === "loading" && <p className="lib-wait">Opening the board…</p>}
        {got.state === "failed" && (
          <p className="lib-note" data-testid="saved-board-failed">
            {got.text}
          </p>
        )}
        {got.state === "needs-permission" && <p className="lib-note">The browser needs your OK to read your save folder: go back to Saved boards and click "Let this page read the folder".</p>}
      </main>
    );
  }

  const mount = (editor: Editor) => {
    const c = got.copy.content;
    const records = [c.pageRecord, ...got.shapes, ...c.bindings, ...c.assets] as TLRecord[];
    editor.loadSnapshot({ store: Object.fromEntries(records.map((r) => [r.id, r])), schema: c.schema } as unknown as TLStoreSnapshot);
    editor.setCurrentPage((c.pageRecord as TLRecord).id as never);
    editor.updateInstanceState({ isReadonly: true });
    // Dark, as the whiteboard (owner's rule); a choice made there is kept.
    try {
      if (!localStorage.getItem(DEFAULTS_KEY)) editor.user.updateUserPreferences({ colorScheme: "dark" });
    } catch {
      editor.user.updateUserPreferences({ colorScheme: "dark" });
    }
    editor.zoomToFit({ animation: { duration: 0 } });
    // For the e2e tests (and the console).
    (window as unknown as { editor: Editor }).editor = editor;
    return linkOpener(editor);
  };

  return (
    <div className="lib-board" data-testid="saved-board-view" data-page={got.copy.pageId}>
      {bar}
      <div className="lib-canvas gauntlet-whiteboard">
        <Tldraw shapeUtils={shapeUtils} assets={assets} components={components} licenseKey={import.meta.env.VITE_TLDRAW_LICENSE_KEY || undefined} onMount={mount}>
          <BoardkitParts />
          <MapParts />
        </Tldraw>
      </div>
    </div>
  );
}
