import { useEffect, useMemo, useRef, useState } from "react";
import { DefaultColorStyle, Tldraw, type Editor, type TLAsset, type TLAssetStore, type TLComponents, type TLRecord, type TLStoreSnapshot } from "tldraw";
import "tldraw/tldraw.css";

import { SCHEDULE_URL } from "../../archive/archive";
import { holdBundle } from "../../archive/store";
import { BoardkitParts } from "../../boards/BoardkitParts";
import { LinkBadges } from "../../links/LinkBadges";
import { linkOpener } from "../../links/opener";
import { MapParts } from "../../maps/linkkit";
import { SLATE_TYPE } from "../../slate/SlateShape";
import { TextBar } from "../../text/TextBar";
import { watchTextColorVars } from "../../text/colorVars";
import { textOptions } from "../../text/textColor";
import { shapeUtils } from "../../whiteboard/shapeUtils";
import "../../whiteboard/whiteboard.css";
import { ShapeFailed } from "../../widgets/WidgetBoundary";
import type { LibraryFile } from "../format";
import { listedDay, longDay } from "../list";
import { withMarks, type MarksFile } from "../marks";
import { withSlateFallback } from "../open";
import { readCopy, readMarks, readPicture, writeMarks } from "../shelf";
import { startMarking, type Marking } from "./marking";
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
// Step 4: "Put back in the whiteboard" goes to the whiteboard, which adds
// it as a page again (../putBack.ts).
// Step 3: "Add changes" lets you write and draw on top (marking.ts); the
// marks are saved beside the copy (marks.ts), never into anything else.

/** Set by the whiteboard once its first-visit defaults (dark) are applied (Whiteboard.tsx). */
const DEFAULTS_KEY = "gauntlet:whiteboard:defaults";

type Got = { state: "loading" } | { state: "failed"; text: string } | { state: "needs-permission" } | { state: "ready"; copy: LibraryFile; shapes: unknown[]; marks: MarksFile | null; marksNote: string | null };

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
  const marks = await readMarks(file, copy.pageId);
  return { state: "ready", copy, shapes, marks: typeof marks === "string" ? null : marks, marksNote: typeof marks === "string" ? `${marks} They are not shown.` : null };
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
  // GT-40: coloured words, and the bar over picked words in "Add changes" texts (src/text/).
  RichTextToolbar: TextBar,
};
const options = { text: textOptions };

/** What "Add changes" can draw with (step 3). */
type Pen = "select" | "pen" | "red" | "arrow" | "text" | "eraser";
const PENS: readonly { id: Pen; label: string; hint: string }[] = [
  { id: "select", label: "Pick", hint: "Pick your marks to move them. The board's own things can't be picked." },
  { id: "pen", label: "Pen", hint: "Draw by hand." },
  { id: "red", label: "Red marker", hint: "Draw in red, to show something." },
  { id: "arrow", label: "Arrow", hint: "Draw an arrow." },
  { id: "text", label: "Text", hint: "Click, then type." },
  { id: "eraser", label: "Eraser", hint: "Rub out your marks. The board's own things stay." },
];

function choosePen(editor: Editor, pen: Pen) {
  if (pen === "pen" || pen === "red") editor.setStyleForNextShapes(DefaultColorStyle, pen === "red" ? "red" : "black");
  editor.setCurrentTool(pen === "pen" || pen === "red" ? "draw" : pen === "eraser" ? "eraser" : pen === "arrow" ? "arrow" : pen === "text" ? "text" : "select");
}

type MarksSave = "none" | "saving" | "saved" | { failed: string };

export default function SavedBoard({ file }: { file: string }) {
  const [got, setGot] = useState<Got>({ state: "loading" });
  const [editor, setEditor] = useState<Editor | null>(null);
  const marking = useRef<Marking | null>(null);
  const [adding, setAdding] = useState(false);
  const [pen, setPen] = useState<Pen>("pen");
  const [save, setSave] = useState<MarksSave>("none");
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

  // Marks are written a moment after the last change, one write at a time.
  const pending = useRef<{ timer?: ReturnType<typeof setTimeout>; next: MarksFile | null; writing: Promise<void> }>({ next: null, writing: Promise.resolve() });
  const queueMarks = (marks: MarksFile) => {
    const q = pending.current;
    q.next = marks;
    setSave("saving");
    clearTimeout(q.timer);
    q.timer = setTimeout(() => {
      q.writing = q.writing.then(async () => {
        const m = q.next;
        if (!m) return;
        q.next = null;
        const problem = await writeMarks(file, m);
        if (!q.next) setSave(problem ? { failed: problem } : "saved");
      });
    }, 500);
  };
  /** Resolves once every mark made so far is written. */
  const marksWritten = async () => {
    while (pending.current.next) {
      await new Promise((r) => setTimeout(r, 100));
      await pending.current.writing;
    }
    await pending.current.writing;
  };
  // For the e2e tests.
  (window as unknown as { gauntletMarksSaved: () => Promise<void> }).gauntletMarksSaved = marksWritten;

  const toggleAdding = () => {
    const next = !adding;
    setAdding(next);
    marking.current?.set(next);
    if (next && editor) {
      setPen("pen");
      choosePen(editor, "pen");
    }
  };
  const pick = (p: Pen) => {
    setPen(p);
    if (editor) choosePen(editor, p);
  };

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

  const marksNote = got.state === "ready" ? got.marksNote : null;
  const saveText = save === "saving" ? "Saving your marks…" : save === "saved" ? "Your marks are saved with this board." : save === "none" ? "" : `${save.failed} Try again in a moment.`;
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
          <span className="lib-bar-look" data-testid="saved-board-look" title="To really change this board, put it back in the whiteboard.">
            {adding ? "Write and draw on top. The board under your marks stays as it was." : "Look only: point at things and click links."}
          </span>
          {saveText && (
            <span className="lib-bar-save" data-testid="saved-board-marks-save" role="status">
              {saveText}
            </span>
          )}
          {editor && !marksNote && (
            <button type="button" className={adding ? "lib-bar-add on" : "lib-bar-add"} data-testid="saved-board-add-changes" aria-pressed={adding} onClick={toggleAdding} title={adding ? "Stop adding marks: look only again." : "Write and draw on top of this board. Your marks are saved with it."}>
              {adding ? "Done" : "Add changes"}
            </button>
          )}
          {editor && (
            <button type="button" className="lib-bar-add" data-testid="saved-board-put-back" onClick={() => void marksWritten().then(() => location.assign(`/?putback=${encodeURIComponent(file)}`))} title="Add this board to the whiteboard again, as its last page, to change it for real.">
              Put back in the whiteboard
            </button>
          )}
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

  const mount = (ed: Editor) => {
    const c = got.copy.content;
    const pageId = (c.pageRecord as TLRecord).id;
    const copyRecords = [c.pageRecord, ...got.shapes, ...c.bindings, ...c.assets] as TLRecord[];
    const records = withMarks(copyRecords, got.marks) as TLRecord[];
    ed.loadSnapshot({ store: Object.fromEntries(records.map((r) => [r.id, r])), schema: c.schema } as unknown as TLStoreSnapshot);
    ed.setCurrentPage(pageId as never);
    ed.updateInstanceState({ isReadonly: true });
    // Dark, as the whiteboard (owner's rule); a choice made there is kept.
    try {
      if (!localStorage.getItem(DEFAULTS_KEY)) ed.user.updateUserPreferences({ colorScheme: "dark" });
    } catch {
      ed.user.updateUserPreferences({ colorScheme: "dark" });
    }
    ed.zoomToFit({ animation: { duration: 0 } });
    const copyIds = new Set([...got.shapes, ...c.bindings].map((r) => (r as TLRecord).id as string));
    marking.current = startMarking(ed, pageId, copyIds, queueMarks);
    setEditor(ed);
    // For the e2e tests (and the console).
    (window as unknown as { editor: Editor }).editor = ed;
    const stopLinks = linkOpener(ed);
    const stopTextColors = watchTextColorVars(ed);
    return () => {
      stopLinks?.();
      stopTextColors();
      marking.current?.stop();
      marking.current = null;
    };
  };

  return (
    <div className={adding ? "lib-board adding" : "lib-board"} data-testid="saved-board-view" data-page={got.copy.pageId}>
      {bar}
      {marksNote && (
        <p className="lib-board-note" data-testid="saved-board-marks-note">
          {marksNote}
        </p>
      )}
      {adding && (
        <div className="lib-pens" role="toolbar" aria-label="Your marks" data-testid="saved-board-pens">
          {PENS.map((p) => (
            <button key={p.id} type="button" data-testid={`saved-board-pen-${p.id}`} aria-pressed={pen === p.id} title={p.hint} onClick={() => pick(p.id)}>
              {p.label}
            </button>
          ))}
          <button type="button" data-testid="saved-board-undo" title="Take back your last mark." onClick={() => editor?.undo()}>
            Undo
          </button>
        </div>
      )}
      <div className="lib-canvas gauntlet-whiteboard">
        <Tldraw shapeUtils={shapeUtils} assets={assets} components={components} options={options} licenseKey={import.meta.env.VITE_TLDRAW_LICENSE_KEY || undefined} onMount={mount}>
          <BoardkitParts />
          <MapParts />
        </Tldraw>
      </div>
    </div>
  );
}
