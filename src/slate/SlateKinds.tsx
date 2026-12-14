import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { atom, useEditor, useValue, type Editor } from "tldraw";

import { cursorPlace } from "../widgets/WidgetPicker";
import { insertSlate, insertSportSlate } from "./AddSlate";
import { lastSlateKind, rememberSlateKind, SLATE_KIND_NAMES, SLATE_KINDS, type SlateKind } from "./slateMemory";
import { slateDayOf, slateToday } from "./today";
import "../widgets/widgets.css";

// The Slate button's list (owner, 2026-12-06): the button (key S) asks which
// Slate, in one more key. A small list of the kinds opens, the one placed
// last lit: a click on a row, its number (1, 2, 3) or Enter for the lit one
// places it; ↑ / ↓ move the light; Esc or a press elsewhere closes it. By
// its key over the page the list opens at the cursor and the Slate's corner
// lands there; by the button, under the button and the Slate in the middle
// of the view. More kinds later are more rows.

/** Open, and where: as the widget picker's (the cursor's page point, or null for the middle of the view). */
const openAt = atom<{ corner: { x: number; y: number } | null; screen: { x: number; y: number } | null } | null>("slate kinds", null);

/** The Slate button and its key: opens the list, or closes it when open. */
export function toggleSlateKinds(editor: Editor) {
  openAt.set(openAt.get() ? null : cursorPlace(editor));
}

/** Puts a Slate of `kind` for today on the page, and remembers the kind. */
export function placeSlateKind(editor: Editor, kind: SlateKind, corner?: { x: number; y: number }) {
  rememberSlateKind(kind);
  return kind === "nba" ? insertSlate(editor, slateToday(), corner) : insertSportSlate(editor, kind, slateDayOf(), corner);
}

const WIDTH = 250;

export function SlateKindPicker() {
  const editor = useEditor();
  const open = useValue(openAt);
  const box = useRef<HTMLDivElement>(null);
  const [lit, setLit] = useState<SlateKind>("nba");
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    if (!open) return;
    setLit(lastSlateKind());
    const clamp = (x: number) => Math.min(Math.max(x, 8), window.innerWidth - WIDTH - 8);
    if (open.screen) setPos({ left: clamp(open.screen.x), top: Math.min(open.screen.y, window.innerHeight - 200) });
    else {
      const b = document.querySelector('[data-testid="tools.slate"]')?.getBoundingClientRect() ?? document.querySelector(".gk-toolbar")?.getBoundingClientRect();
      setPos({ left: clamp(b ? b.left + b.width / 2 - WIDTH / 2 : window.innerWidth / 2 - WIDTH / 2), top: b ? b.bottom + 6 : 60 });
    }
  }, [open]);

  const litRef = useRef(lit);
  litRef.current = lit;
  useEffect(() => {
    if (!open) return;
    const pick = (kind: SlateKind) => {
      openAt.set(null);
      placeSlateKind(editor, kind, open.corner ?? undefined);
    };
    const close = (e: PointerEvent) => {
      const t = e.target as Element;
      if (box.current?.contains(t) || t.closest?.('[data-testid="tools.slate"]')) return;
      openAt.set(null);
    };
    // The keys are the list's while it is open (before the whiteboard's own shortcuts: 1, 2, 3 are tools there).
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const n = Number(e.key);
      const at = SLATE_KINDS.indexOf(litRef.current);
      if (e.key === "Escape") openAt.set(null);
      else if (e.key === "Enter") pick(litRef.current);
      else if (n >= 1 && n <= SLATE_KINDS.length) pick(SLATE_KINDS[n - 1]!);
      else if (e.key === "ArrowDown") setLit(SLATE_KINDS[(at + 1) % SLATE_KINDS.length]!);
      else if (e.key === "ArrowUp") setLit(SLATE_KINDS[(at + SLATE_KINDS.length - 1) % SLATE_KINDS.length]!);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("pointerdown", close, true);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", close, true);
      window.removeEventListener("keydown", key, true);
    };
  }, [open, editor]);

  if (!open || !pos) return null;
  return (
    <div className="gw-picker gs-kinds" role="menu" aria-label="Which Slate?" data-testid="slate-kinds" data-corner={open.corner ? `${Math.round(open.corner.x)},${Math.round(open.corner.y)}` : "middle"} ref={box} style={{ ...pos, width: WIDTH }}>
      <div className="gs-kinds-title">Which Slate?</div>
      {SLATE_KINDS.map((kind, i) => (
        <button
          key={kind}
          type="button"
          role="menuitem"
          className="gw-item gs-kind"
          data-testid="slate-kind"
          data-kind={kind}
          data-lit={kind === lit || undefined}
          onPointerEnter={() => setLit(kind)}
          onClick={() => {
            openAt.set(null);
            placeSlateKind(editor, kind, open.corner ?? undefined);
          }}
        >
          <span className="gs-kind-key">{i + 1}</span>
          <span>{SLATE_KIND_NAMES[kind]}</span>
        </button>
      ))}
      <div className="gs-kinds-hint">Press 1, 2, 3, 4 or 5. Enter picks the lit one.</div>
    </div>
  );
}
