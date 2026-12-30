import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
import { PAGE_CAMERA, keepFilled, showPageStart } from "../../pages/keepFilled";
import { shapeUtils } from "../../whiteboard/shapeUtils";
import "../../whiteboard/whiteboard.css";
import { ShapeFailed } from "../../widgets/WidgetBoundary";
import { holdWidgetPicks } from "../../widgets/holdPick";
import { dayTitle, shortDay } from "../flip";
import type { LibraryFile } from "../format";
import { listedDay, type ListedBoard } from "../list";
import { withMarks, type MarksFile } from "../marks";
import { withSlateFallback } from "../open";
import { readCopy, readMarks, readPicture, writeMarks } from "../shelf";
import { readLineHidden, writeLineHidden } from "./line";
import { startMarking, type Marking } from "./marking";
import { Calendar } from "./Calendar";
import { DayPicker } from "./DayPicker";
import { DayGames, GameBoardList } from "../../games/GameBoardList";
import { sendGroup } from "../sendGroup";
import { SendToWhiteboard } from "./Send";
import { Settings } from "./Settings";

// GT-46 (owner, 2026-12-11): Saved boards is one board at a time, filling
// the screen (picked on the page before it, GT-75); ← → (keys or the big arrows) flip to the day
// before or after. The board before and the board after are read from the
// folder ahead of time, so a flip only swaps what one tldraw shows.
//
// GT-32 step 2: each board is the whiteboard itself (the same shapes and
// widgets), in a store of this tab only: nothing is written anywhere, not to
// the whiteboard, not to the copy. Read-only (tldraw's own), so nothing can
// be moved, edited or deleted; pointing and clicking work: the Slates' and
// boards' hover windows, links in boards, maps and on items.
// Its widgets show the live boards, maps, nights and bets days; an NBA
// Slate whose day the live schedule no longer has draws from the copy
// (open.ts). Its pictures are read from the save folder's gauntlet-images.
// Step 4, GT-50: "Send to whiteboard" asks the whiteboard (its tab, or the
// next time it opens) to add it as a page again; this tab stays here (Send.tsx).
// Step 3: "Add changes" lets you write and draw on top (marking.ts); the
// marks are saved beside the copy (marks.ts), never into anything else.

/** Set by the whiteboard once its first-visit defaults (dark) are applied (Whiteboard.tsx). */
const DEFAULTS_KEY = "gauntlet:whiteboard:defaults";

type Got = { state: "failed"; text: string } | { state: "needs-permission" } | { state: "ready"; copy: LibraryFile; shapes: unknown[]; marks: MarksFile | null; marksNote: string | null };

/** The live NBA schedule, asked for once per visit (not once per board). */
let schedule: Promise<unknown> | null = null;
const liveSchedule = () =>
  (schedule ??= fetch(SCHEDULE_URL)
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null));

async function load(file: string): Promise<Got> {
  const copy = await readCopy(file);
  if (copy === "needs-permission") return { state: "needs-permission" };
  if (typeof copy === "string") return { state: "failed", text: copy };
  let shapes = [...copy.content.shapes] as { type: string; props: unknown; meta: unknown }[];
  if (copy.slate && shapes.some((s) => s.type === SLATE_TYPE)) {
    // The live schedule can't be read: the Slates draw from the copy.
    const live = await liveSchedule();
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

/** A key pressed while typing (a field, or a text on the board) is the text's, never a flip. */
export function typing(e: KeyboardEvent, editor: Editor | null): boolean {
  const t = e.target as HTMLElement | null;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return true;
  return !!editor?.getEditingShapeId();
}

type MarksSave = "none" | "saving" | "saved" | { failed: string };

/**
 * Every saved board, one at a time (`boards` in day order, oldest first; `file` the one shown). `go` shows another; `all` goes back to the
 * page where you pick a board (GT-75).
 * `reload` reads the folder again (after "Fix days"). `note`: the day asked for has no board (GT-49).
 */
export default function SavedBoards({ boards, file, go, all, reload, unreadable, note }: { boards: readonly ListedBoard[]; file: string; go: (file: string) => void; all: () => void; reload: () => void; unreadable: number; note: string | null }) {
  const at = Math.max(0, boards.findIndex((b) => b.file === file));
  const older = at > 0 ? boards[at - 1]!.file : null;
  const newer = at < boards.length - 1 ? boards[at + 1]!.file : null;

  // Read ahead: this board, the one before and the one after (those only).
  const cache = useRef(new Map<string, Promise<Got>>());
  const want = useCallback((f: string) => {
    let p = cache.current.get(f);
    if (!p) cache.current.set(f, (p = load(f)));
    return p;
  }, []);
  const [got, setGot] = useState<{ file: string; got: Got } | null>(null);
  useEffect(() => {
    let on = true;
    void want(file).then((g) => on && setGot({ file, got: g }));
    const near = new Set([file, older, newer].filter((f): f is string => !!f));
    for (const f of near) void want(f);
    for (const f of cache.current.keys()) if (!near.has(f)) cache.current.delete(f);
    return () => {
      on = false;
    };
  }, [file, older, newer, want]);

  const shown = got?.got.state === "ready" ? got.got : null;
  const copy = shown?.copy ?? null;
  const title = dayTitle(boards, at);
  useEffect(() => {
    document.title = `${shortDay(listedDay(boards[at]!))} — Library`;
  }, [boards, at]);

  const [editor, setEditor] = useState<Editor | null>(null);
  const marking = useRef<Marking | null>(null);
  const [adding, setAdding] = useState(false);
  const [pen, setPen] = useState<Pen>("pen");
  const [save, setSave] = useState<MarksSave>("none");
  /** The board whose copy tldraw could not take in (made by a newer gauntlet, or damaged). */
  const [broken, setBroken] = useState<string | null>(null);

  // Marks are written a moment after the last change, one write at a time, each to its own board's file.
  const pending = useRef<{ timer?: ReturnType<typeof setTimeout>; next: Map<string, MarksFile>; writing: Promise<void>; failed?: boolean }>({ next: new Map(), writing: Promise.resolve() });
  const writeNow = () => {
    const q = pending.current;
    clearTimeout(q.timer);
    q.writing = q.writing.then(async () => {
      const all = [...q.next];
      q.next.clear();
      for (const [f, m] of all) {
        const problem = await writeMarks(f, m);
        if (problem) q.failed = true;
        // Opened again later: read with these marks.
        cache.current.delete(f);
        if (!q.next.size) setSave(problem ? { failed: problem } : "saved");
      }
    });
  };
  const queueMarks = (f: string, marks: MarksFile) => {
    const q = pending.current;
    q.next.set(f, marks);
    setSave("saving");
    clearTimeout(q.timer);
    q.timer = setTimeout(writeNow, 500);
  };
  /** Resolves once every mark made so far is written. */
  const marksWritten = async () => {
    while (pending.current.next.size) {
      await new Promise((r) => setTimeout(r, 100));
      await pending.current.writing;
    }
    await pending.current.writing;
  };
  /** "‹ All boards": once the marks are written. Not written: stay here, where the line says so (a second click leaves). */
  const leave = async () => {
    const q = pending.current;
    q.failed = false;
    if (q.next.size) writeNow();
    await q.writing;
    if (!q.failed) all();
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

  // Pictures come from the save folder (the board shown names each one's file).
  const pictures = useRef<Readonly<Record<string, string>>>({});
  const assets = useMemo<TLAssetStore>(() => {
    const urls = new Map<string, Promise<string | null>>();
    return {
      upload: () => Promise.reject(new Error("A saved board is look-only.")),
      resolve: (asset: TLAsset) => {
        const name = pictures.current[asset.id];
        if (!name) return (asset.props as { src?: string | null }).src ?? null;
        let url = urls.get(name);
        if (!url) urls.set(name, (url = readPicture(name).then((b) => (b ? URL.createObjectURL(b) : null))));
        return url;
      },
    };
  }, []);

  // Shows a board in the one tldraw: its records replace the last board's.
  useEffect(() => {
    if (!editor || !shown || !got) return;
    const boardFile = got.file;
    if (pending.current.next.size) writeNow();
    marking.current?.stop();
    marking.current = null;
    setAdding(false);
    const c = shown.copy.content;
    pictures.current = shown.copy.pictures;
    const pageId = (c.pageRecord as TLRecord).id;
    const copyRecords = [c.pageRecord, ...shown.shapes, ...c.bindings, ...c.assets] as TLRecord[];
    const records = withMarks(copyRecords, shown.marks) as TLRecord[];
    editor.updateInstanceState({ isReadonly: false });
    try {
      editor.loadSnapshot({ store: Object.fromEntries(records.map((r) => [r.id, r])), schema: c.schema } as unknown as TLStoreSnapshot);
      setBroken(null);
    } catch (error) {
      console.error("Gauntlet: a saved board could not be shown", error);
      setBroken(boardFile);
      editor.updateInstanceState({ isReadonly: true });
      return;
    }
    editor.setCurrentPage(pageId as never);
    editor.clearHistory();
    editor.setCurrentTool("select");
    editor.updateInstanceState({ isReadonly: true });
    // As the whiteboard opens a page: 100%, its top-left corner in the corner, the view kept on the page.
    showPageStart(editor);
    const copyIds = new Set([...shown.shapes, ...c.bindings].map((r) => (r as TLRecord).id as string));
    marking.current = startMarking(editor, pageId, copyIds, (m) => queueMarks(boardFile, m));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, shown]);
  useEffect(
    () => () => {
      marking.current?.stop();
      marking.current = null;
      // Left with the browser's Back: the last marks are written now.
      if (pending.current.next.size) writeNow();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // GT-74 (owner, 2026-12-18): the board fills the window from its very top, as on the whiteboard, and the top line lies
  // over the board's top row, where the whiteboard has its toolbar. "Hide" leaves only a small tab; the line stays
  // mounted (its Undo after "Send to whiteboard" is not lost). The side panels start under the line.
  const [hidden, setHidden] = useState(readLineHidden);
  const hideLine = (on: boolean) => {
    setHidden(on);
    writeLineHidden(on);
  };
  const view = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = line.current;
    if (!el) return;
    const size = () => view.current?.style.setProperty("--lib-line-h", `${hidden ? 0 : el.offsetHeight}px`);
    size();
    const watch = new ResizeObserver(size);
    watch.observe(el);
    return () => watch.disconnect();
  }, [hidden]);

  // Owner, 2026-12-13: the side panels never cover the board. The Pages list (replaces GT-47's strip along the bottom) and the
  // calendar (GT-48, opened from the day at the top) open down the left side, one at a time; ⚙ down the right side.
  // The board gets narrower while one is open.
  const [left, setLeft] = useState<"pages" | "calendar" | "games" | null>(() => (new URLSearchParams(location.search).has("games") ? "games" : null));
  const picker = left === "pages";
  const calendar = left === "calendar";
  // GT-61: every game board, down the left side too.
  const games = left === "games";
  const setPicker = (on: boolean) => setLeft(on ? "pages" : null);
  const setCalendar = (on: boolean) => setLeft(on ? "calendar" : null);
  const closePicker = useCallback(() => setLeft((was) => (was === "pages" ? null : was)), []);
  const closeCalendar = useCallback(() => setLeft((was) => (was === "calendar" ? null : was)), []);
  const closeGames = useCallback(() => setLeft((was) => (was === "games" ? null : was)), []);
  const [rightSlot, setRightSlot] = useState<HTMLDivElement | null>(null);

  // ← → flip (never while typing); the board on the other side of the end has no arrow.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || typing(e, editor)) return;
      const to = e.key === "ArrowLeft" ? older : e.key === "ArrowRight" ? newer : undefined;
      if (to === undefined) return;
      e.preventDefault();
      e.stopPropagation();
      if (to) go(to);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [editor, older, newer, go]);

  const mount = (ed: Editor) => {
    // Dark, as the whiteboard (owner's rule); a choice made there is kept.
    try {
      if (!localStorage.getItem(DEFAULTS_KEY)) ed.user.updateUserPreferences({ colorScheme: "dark" });
    } catch {
      ed.user.updateUserPreferences({ colorScheme: "dark" });
    }
    setEditor(ed);
    // For the e2e tests (and the console).
    (window as unknown as { editor: Editor }).editor = ed;
    const stopLinks = linkOpener(ed);
    const stopTextColors = watchTextColorVars(ed);
    // GT-104: a click on a link in a widget does not pick the widget, as on the whiteboard.
    const stopHoldPicks = holdWidgetPicks(ed);
    // The page follows the canvas size (window, Hide days) as on the whiteboard.
    const stopFilled = keepFilled(ed);
    return () => {
      stopLinks?.();
      stopTextColors();
      stopHoldPicks();
      stopFilled();
    };
  };

  const marksNote = shown?.marksNote ?? null;
  const saveText = save === "saving" ? "Saving your marks…" : save === "saved" ? "Your marks are saved with this board." : save === "none" ? "" : `${save.failed} Try again in a moment.`;
  const ready = !!copy && got?.file === file;
  const problem = got && got.file === file && got.got.state !== "ready" ? got.got : null;

  return (
    <div ref={view} className={adding ? "lib-board adding" : "lib-board"} data-testid="saved-board-view" data-line={hidden ? "hidden" : "shown"} data-page={copy?.pageId} data-file={got?.file} data-ready={ready}>
      <div className="lib-top">
      {hidden && (
        <>
          {/* The window's top edge brings the line back too (the tab beside it is the button for the keyboard). */}
          <div className="lib-line-edge" data-testid="saved-board-line-edge" title="Show the top line" onClick={() => hideLine(false)} />
          <button type="button" className="lib-line-tab" data-testid="saved-board-line-show" title="Show the top line again" onClick={() => hideLine(false)}>
            ▾ Show
          </button>
        </>
      )}
      <div className="lib-lines" ref={line}>
      <header className="lib-bar" data-testid="saved-board-line" hidden={hidden}>
        <a className="lib-bar-back" href="/" data-testid="saved-boards-whiteboard">
          ← Whiteboard
        </a>
        <button type="button" className="lib-bar-pages" data-testid="all-boards" title="Back to the month, to pick another board" onClick={() => void leave()}>
          ‹ All boards
        </button>
        <button type="button" className="lib-bar-pages" data-testid="day-picker-toggle" aria-expanded={picker} title={picker ? "Close the list of pages" : "See all your saved pages down the left side"} onClick={() => setPicker(!picker)}>
          {picker ? "‹ Pages" : "Pages ›"}
        </button>
        <button type="button" className="lib-bar-pages" data-testid="game-boards-toggle" aria-expanded={games} title={games ? "Close the list of game boards" : "See every game board down the left side"} onClick={() => setLeft(games ? null : "games")}>
          {games ? "‹ Game boards" : "Game boards ›"}
        </button>
        <DayGames day={listedDay(boards[at]!)} />
        {/* The day in the middle, the arrows to the day before and after on its sides: in the bar, not on the board. */}
        <span className="lib-bar-middle">
          {older ? (
            <button type="button" className="lib-flip" data-testid="flip-older" aria-label="The day before" title="The day before (← key)" onClick={() => go(older)}>
              ‹
            </button>
          ) : (
            <span className="lib-flip lib-flip--none" aria-hidden="true" />
          )}
          <span className="lib-bar-title">
            <button type="button" className="lib-bar-day" data-testid="saved-board-day" aria-expanded={calendar} title="Pick a day, or find a team or a word" onClick={() => setCalendar(!calendar)}>
              {title}
            </button>
            {copy && (
              <span className="lib-bar-name" data-testid="saved-board-name">
                {copy.page}
              </span>
            )}
          </span>
          {newer ? (
            <button type="button" className="lib-flip" data-testid="flip-newer" aria-label="The day after" title="The day after (→ key)" onClick={() => go(newer)}>
              ›
            </button>
          ) : (
            <span className="lib-flip lib-flip--none" aria-hidden="true" />
          )}
        </span>
        {copy && (
          <>
            <span className="lib-bar-look" data-testid="saved-board-look" title="To really change this board, send it to the whiteboard.">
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
            {editor && got && <SendToWhiteboard file={got.file} pageId={copy.pageId} group={sendGroup(boards, copy.pageId)} before={marksWritten} />}
          </>
        )}
        <Settings boards={boards} reload={reload} unreadable={unreadable} slot={rightSlot} />
        <button type="button" className="lib-bar-add" data-testid="saved-board-line-hide" title="Hide this line to see what is written under it" onClick={() => hideLine(true)}>
          Hide ▴
        </button>
      </header>
      {note && (
        <p className="lib-board-note lib-day-note" data-testid="saved-board-day-note" role="status">
          {note}
        </p>
      )}
      {marksNote && (
        <p className="lib-board-note" data-testid="saved-board-marks-note">
          {marksNote}
        </p>
      )}
      {broken === file && (
        <p className="lib-board-note" data-testid="saved-board-failed">
          This saved board can&apos;t be shown (damaged, or made by a newer gauntlet).
        </p>
      )}
      {problem && (
        <p className="lib-board-note" data-testid="saved-board-failed">
          {problem.state === "failed" ? problem.text : "The browser needs your OK to read your save folder. Load this page again."}
        </p>
      )}
      {/* The line has this too; hidden, marks that could not be saved must still be told. */}
      {hidden && typeof save === "object" && (
        <p className="lib-board-note" role="alert">
          {saveText}
        </p>
      )}
      </div>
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
          {hidden && (
            <button type="button" data-testid="saved-board-pens-done" title="Stop adding marks: look only again." onClick={toggleAdding}>
              Done
            </button>
          )}
        </div>
      )}
      </div>
      <div className="lib-stage">
        {/* Beside the board, never over it: the board gets narrower while a side panel is open. */}
        {picker && <DayPicker boards={boards} file={file} go={go} onClose={closePicker} />}
        {calendar && <Calendar boards={boards} file={file} go={go} onClose={closeCalendar} />}
        {games && <GamesSide onClose={closeGames} />}
        <div className="lib-view">
          <div className="lib-canvas gauntlet-whiteboard">
            <Tldraw shapeUtils={shapeUtils} assets={assets} components={components} options={options} licenseKey={import.meta.env.VITE_TLDRAW_LICENSE_KEY || undefined} cameraOptions={PAGE_CAMERA} onMount={mount}>
              <BoardkitParts />
              <MapParts />
            </Tldraw>
          </div>
        </div>
        {/* ⚙'s panel opens here, down the right side (Settings puts it in this place). */}
        <div className="lib-side-right" ref={setRightSlot} />
      </div>
    </div>
  );
}

/** GT-61: the game boards list down the left side, beside the board (as Pages and the calendar). */
function GamesSide({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  return (
    <aside className="lib-pick lib-games" data-testid="game-boards-side" aria-label="Game boards">
      <div className="lib-pick-head">
        <span>Game boards</span>
        <button type="button" className="lib-pick-close" data-testid="game-boards-close" aria-label="Close the list of game boards" title="Close the list of game boards (Esc)" onClick={onClose}>
          ✕
        </button>
      </div>
      <GameBoardList saved />
    </aside>
  );
}
