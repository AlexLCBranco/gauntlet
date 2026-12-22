import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { atom, createShapeId, useEditor, useValue, type Editor, type TLUiToolItem } from "tldraw";

import { pageBox } from "../pages/keepFilled";
import { insideDelta, SHEET } from "../pages/sheet";
import { placed } from "../slate/AddSlate";
import type { OpenLadder } from "./ladder";
import { listLadders } from "./ladderData";
import { LADDER_TYPE, type LadderShape } from "./LadderShape";
import { BETS_LADDERS_URL, BETS_LOGIN_URL } from "./urls";
import "../widgets/widgets.css";
import "./addLadder.css";

// GT-79: the toolbar's "Ladder" button (key J), next to Bets: a list of the open ladders in bettracker, by name; a
// click on one (or ↑ ↓ and Enter) puts it on the page. bettracker is asked for the list when it opens, only then.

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

export function LadderPicker() {
  return useValue(pickerOpen) ? <OpenPicker /> : null;
}

function OpenPicker() {
  const editor = useEditor();
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [got, setGot] = useState<readonly OpenLadder[] | "loading" | "login" | "failed">("loading");
  const [lit, setLit] = useState(0);
  const list = typeof got === "string" ? null : got;

  const alive = useRef(true);
  const ask = useCallback(() => {
    setGot("loading");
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

  useLayoutEffect(() => {
    const shown = [...document.querySelectorAll(BUTTON), document.querySelector(".gk-toolbar")].map((el) => el?.getBoundingClientRect()).find((r) => r && r.width > 0);
    const left = (shown ? shown.left + shown.width / 2 : window.innerWidth / 2) - WIDTH / 2;
    setPos({ left: Math.max(8, Math.min(left, window.innerWidth - WIDTH - 8)), top: shown ? shown.bottom + 6 : 60 });
  }, []);

  const pick = (l: OpenLadder) => {
    pickerOpen.set(false);
    insertLadder(editor, l);
  };
  const now = useRef({ list, lit, got, pick });
  now.current = { list, lit, got, pick };
  useEffect(() => {
    const close = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!box.current?.contains(t) && !t.closest?.(BUTTON)) pickerOpen.set(false);
    };
    // The keys are the list's while it is open (before the whiteboard's own).
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const { list, lit, pick } = now.current;
      if (e.key === "Escape") pickerOpen.set(false);
      else if (!list?.length) return;
      else if (e.key === "Enter") pick(list[Math.min(lit, list.length - 1)]!);
      else if (e.key === "ArrowDown") setLit((lit + 1) % list.length);
      else if (e.key === "ArrowUp") setLit((lit + list.length - 1) % list.length);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    // Back from logging in, or from starting a ladder, in bettracker's tab
    const back = () => {
      if (document.visibilityState === "visible" && (now.current.got === "login" || now.current.list?.length === 0)) ask();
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
      {list?.length === 0 && (
        <div className="gl-note">
          You have no open ladders.
          <a href={BETS_LADDERS_URL} target="_blank" rel="noopener">
            Start one in bettracker
          </a>
        </div>
      )}
      {!!list?.length && (
        <>
          <div className="gw-list">
            {list.map((l, i) => (
              <button key={l.id} type="button" role="menuitem" className="gl-item" data-testid="ladder-pick" data-ladder={l.id} data-lit={i === lit || undefined} onPointerEnter={() => setLit(i)} onClick={() => pick(l)}>
                <b>{l.title}</b>
                {l.picks && <span>{l.picks}</span>}
                {l.line && <span>{l.line}</span>}
              </button>
            ))}
          </div>
          <div className="gs-kinds-hint">Click a ladder to put it on the page.</div>
        </>
      )}
    </div>
  );
}
