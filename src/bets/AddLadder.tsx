import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { atom, createShapeId, useEditor, useValue, type Editor, type TLUiToolItem } from "tldraw";

import { openLadderBoard } from "../games/ladderBoards";
import { OWN_LADDER } from "../games/ownBoard";
import { pageBox } from "../pages/keepFilled";
import { insideDelta, SHEET } from "../pages/sheet";
import { placed } from "../slate/AddSlate";
import { slateDateLabel } from "../slate/today";
import type { FinishedLadder, LadderList, OpenLadder } from "./ladder";
import { listLadders } from "./ladderData";
import { LADDER_TYPE, type LadderShape } from "./LadderShape";
import { BETS_LADDERS_URL, BETS_LOGIN_URL } from "./urls";
import "../widgets/widgets.css";
import "./addLadder.css";

// GT-79: the toolbar's "Ladder" button (key J), next to Bets: a list of the open ladders in bettracker, by name; a
// click on one (or ↑ ↓ and Enter) puts it on the page. bettracker is asked for the list when it opens, only then.
// GT-123: under them the line "Finished" opens the ladders that are over, with a search box (bettracker searches: it
// gives only the newest 50 by itself). With no open ladder they show at once. GT-137: "Board" beside each opens its board.

const pickerOpen = atom("ladder picker open", false);

export function ladderToolItem(): TLUiToolItem {
  return { id: "ladder", label: "tool.ladder" as never, icon: <div />, onSelect: () => pickerOpen.set(!pickerOpen.get()) };
}

/** One undo step: a widget for this ladder in the middle of the view, inside the page, selected. It sizes itself once
    it is drawn (LadderWidget.tsx). */
export function insertLadder(editor: Editor, ladder: Pick<OpenLadder, "id" | "title">) {
  const { w, h } = editor.getShapeUtil<LadderShape>(LADDER_TYPE).getDefaultProps();
  const view = editor.getViewportPageBounds();
  const at = { x: view.midX - w / 2, y: view.midY - h / 2, w, h };
  const d = insideDelta(at, pageBox.get() ?? SHEET);
  const id = createShapeId();
  editor.markHistoryStoppingPoint("add ladder");
  editor.createShape<LadderShape>({ id, type: LADDER_TYPE, x: at.x + d.x, y: at.y + d.y, props: { ladder: ladder.id, name: ladder.title } });
  return placed(editor, id);
}

/** The button, on the bar or in the ⋮ menu. */
const BUTTON = '[data-testid="tools.ladder"], [data-testid="tools.more.ladder"]';
const WIDTH = 340;
/** A search is asked this long after the last letter typed (ms): one request per search, not one per letter. */
const TYPED = 300;

export function LadderPicker() {
  return useValue(pickerOpen) ? <OpenPicker /> : null;
}

function OpenPicker() {
  const editor = useEditor();
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [got, setGot] = useState<LadderList | "loading" | "login" | "failed">("loading");
  const [lit, setLit] = useState(0);
  const [unfolded, setUnfolded] = useState(false);
  const [words, setWords] = useState("");
  const [found, setFound] = useState<LadderList | "loading" | "failed">("loading");
  const [again, setAgain] = useState(0);
  const list = typeof got === "string" ? null : got;
  const open = list?.open ?? [];
  const anyOver = !!list && list.finished.length > 0;
  const showOver = anyOver && (unfolded || !open.length);
  const search = showOver ? words.trim() : "";
  const over = search ? found : list;
  const finished = showOver && over && typeof over === "object" ? over.finished : [];
  /** What ↑ ↓ go through, in order: the open ladders, the "Finished" line (only under open ones), the finished ladders. */
  const rows: readonly (OpenLadder | "finished")[] = [...open, ...(anyOver && open.length ? (["finished"] as const) : []), ...finished];
  const firstOver = open.length ? open.length + 1 : 0;

  const alive = useRef(true);
  const ask = useCallback(() => {
    setGot("loading");
    setLit(0);
    void listLadders().then((l) => {
      if (alive.current) setGot(l);
    });
  }, []);
  useEffect(() => {
    alive.current = true;
    ask();
    return () => {
      alive.current = false;
    };
  }, [ask]);
  useEffect(() => {
    if (!search) return;
    let old = false;
    setFound("loading");
    const wait = setTimeout(() => {
      void listLadders(search).then((l) => {
        if (old) return;
        if (l === "login") setGot(l);
        else setFound(l);
      });
    }, TYPED);
    return () => {
      old = true;
      clearTimeout(wait);
    };
  }, [search, again]);

  useLayoutEffect(() => {
    const shown = [...document.querySelectorAll(BUTTON), document.querySelector(".gk-toolbar")].map((el) => el?.getBoundingClientRect()).find((r) => r && r.width > 0);
    const left = (shown ? shown.left + shown.width / 2 : window.innerWidth / 2) - WIDTH / 2;
    setPos({ left: Math.max(8, Math.min(left, window.innerWidth - WIDTH - 8)), top: shown ? shown.bottom + 6 : 60 });
  }, []);

  const pick = (l: OpenLadder) => {
    pickerOpen.set(false);
    insertLadder(editor, l);
  };
  const fold = () => {
    setUnfolded(!unfolded);
    setWords("");
    setLit(unfolded ? open.length : firstOver);
  };
  const press = (row: OpenLadder | "finished") => (row === "finished" ? fold() : pick(row));
  const now = useRef({ rows, lit, got, press });
  now.current = { rows, lit, got, press };
  useEffect(() => {
    const close = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!box.current?.contains(t) && !t.closest?.(BUTTON)) pickerOpen.set(false);
    };
    // The keys are the list's while it is open (before the whiteboard's own).
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const { rows, lit, press } = now.current;
      if (e.key === "Escape") pickerOpen.set(false);
      else if (!rows.length) return;
      else if (e.key === "Enter" && rows[lit]) press(rows[lit]);
      else if (e.key === "ArrowDown") setLit(lit + 1 < rows.length ? lit + 1 : 0);
      else if (e.key === "ArrowUp") setLit((lit > 0 ? Math.min(lit, rows.length) : rows.length) - 1);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    // Back from logging in, or from starting a ladder, in bettracker's tab
    const back = () => {
      const { got } = now.current;
      if (document.visibilityState === "visible" && (got === "login" || (typeof got === "object" && !got.open.length && !got.finished.length))) ask();
    };
    window.addEventListener("pointerdown", close, true);
    window.addEventListener("keydown", key, true);
    document.addEventListener("visibilitychange", back);
    return () => {
      window.removeEventListener("pointerdown", close, true);
      window.removeEventListener("keydown", key, true);
      document.removeEventListener("visibilitychange", back);
    };
  }, [ask]);
  useEffect(() => {
    // never returned: a newer Edge gives a Promise back, which React would call as the effect's clean-up (a crash)
    void box.current?.querySelector("[data-lit]")?.scrollIntoView({ block: "nearest" });
  }, [lit]);

  if (!pos) return null;
  const item = (l: OpenLadder, i: number, end?: ReactNode) => (
    <div key={l.id} className="gl-row">
    <button type="button" role="menuitem" className="gl-item" data-testid={end ? "ladder-pick-finished" : "ladder-pick"} data-ladder={l.id} data-lit={i === lit || undefined} onPointerEnter={() => setLit(i)} onClick={() => pick(l)}>
      <b>{l.title}</b>
      {end}
      {l.picks && <span>{l.picks}</span>}
      {l.line && <span>{l.line}</span>}
    </button>
    {l.id !== OWN_LADDER && (
      <button
        type="button"
        className="gl-board"
        data-testid="ladder-pick-board"
        data-ladder={l.id}
        title="Open this ladder's board"
        onClick={() => {
          pickerOpen.set(false);
          openLadderBoard(l.id, { name: l.title, picks: l.picks });
        }}
      >
        Board
      </button>
    )}
    </div>
  );
  const ending = (l: FinishedLadder) => (
    <span data-testid="ladder-ending">
      <em data-tone={l.tone}>{l.result || "Finished"}</em>
      {l.day && ` · last bet ${slateDateLabel(l.day)}`}
    </span>
  );
  return (
    <div className="gw-picker gl-picker" role="menu" aria-label="Which ladder?" data-testid="ladder-picker" data-state={typeof got === "string" ? got : "ready"} ref={box} style={{ ...pos, width: WIDTH }}>
      <div className="gs-kinds-title">Which ladder?</div>
      {got === "loading" && <div className="gw-empty">Getting your ladders…</div>}
      {got === "login" && (
        <div className="gl-note">
          <a href={BETS_LOGIN_URL} target="_blank" rel="noopener" data-testid="ladder-picker-login">
            Log in to bettracker
          </a>
          It opens in a new tab. Your ladders show here after you log in.
        </div>
      )}
      {got === "failed" && (
        <div className="gl-note">
          bettracker did not answer.
          <button type="button" data-testid="ladder-picker-retry" onClick={ask}>
            Try again
          </button>
        </div>
      )}
      {list && !open.length && !anyOver && (
        <div className="gl-note">
          You have no ladders yet.
          <a href={BETS_LADDERS_URL} target="_blank" rel="noopener">
            Start one in bettracker
          </a>
        </div>
      )}
      {list && (open.length > 0 || anyOver) && (
        <>
          <div className="gw-list">
            {open.map((l, i) => item(l, i))}
            {anyOver &&
              (open.length ? (
                <button type="button" role="menuitem" className="gl-item gl-over" data-testid="ladder-finished" aria-expanded={showOver} data-lit={lit === open.length || undefined} onPointerEnter={() => setLit(open.length)} onClick={fold}>
                  {showOver ? "▾" : "▸"} Finished
                </button>
              ) : (
                <div className="gl-over gl-over-title">Finished</div>
              ))}
            {showOver && (
              <>
                <input
                  className="gw-search gl-search"
                  data-testid="ladder-search"
                  aria-label="Find a finished ladder"
                  placeholder="Find one: type a pick or a name"
                  autoFocus
                  value={words}
                  onChange={(e) => {
                    setWords(e.target.value);
                    setLit(firstOver);
                  }}
                  onKeyDown={(e) => e.stopPropagation()}
                />
                {finished.map((l, i) => item(l, firstOver + i, ending(l)))}
                {over === "loading" && <div className="gw-empty">Looking…</div>}
                {over === "failed" && (
                  <div className="gl-note">
                    bettracker did not answer.
                    <button type="button" data-testid="ladder-search-retry" onClick={() => setAgain(again + 1)}>
                      Try again
                    </button>
                  </div>
                )}
                {over && typeof over === "object" && !finished.length && <div className="gw-empty">No finished ladder has “{search}” in it.</div>}
                {over && typeof over === "object" && over.more > 0 && (
                  <div className="gw-empty" data-testid="ladder-more">
                    {over.more === 1 ? "1 older ladder is" : `${over.more} older ladders are`} not shown here. Type {search ? "more words" : "a pick or a name"} to find {over.more === 1 ? "it" : "them"}.
                  </div>
                )}
              </>
            )}
          </div>
          <div className="gs-kinds-hint">Click a ladder to put it on the page. “Board” opens its own board.</div>
        </>
      )}
    </div>
  );
}
