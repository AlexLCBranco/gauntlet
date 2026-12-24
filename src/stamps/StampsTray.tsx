import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { atom, useEditor, useValue, type Editor, type TLUiToolItem } from "tldraw";

import { InLayer } from "../slate/popLayer";
import { cursorPlace } from "../widgets/WidgetPicker";
import { addSelectionAndAsk } from "./AskCategory";
import { dropPoint, pressTile, putDown, usePicturesInto } from "./put";
import { categoryAt, quickRow, sections } from "./shelf";
import { showLibrary } from "./StampLibrary";
import { loadStamps, shelf, stamps, type Stamp } from "./store";
import { todayLabel } from "./today";
import "./stamps.css";

// GT-121: the quick tray. Y opens it at the mouse, the toolbar's button under
// itself. One row: today's date, the pinned stamps in the owner's order, then
// the last ones used. A category's chip shows that category in the row. A
// click puts a stamp where the pointer was when the tray opened, and closes
// it; with Shift it stays for more. A drag puts it where it is let go. Escape
// or a press elsewhere closes it. Looking after them is the library's
// (StampLibrary.tsx, "All stamps").

/** Open: where a click puts a stamp (page), and where the tray stands (client px; null: under its button). */
const openTray = atom<{ point: { x: number; y: number }; screen: { x: number; y: number } | null } | null>("stamps tray", null);

const icon = (
  <div>
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <path d="M6 3h6l-1 4h3v3H4V7h3z" />
      <path d="M3 13h12M5 15.5h8" strokeLinecap="round" />
    </svg>
  </div>
);

export function stampsToolItem(editor: Editor): TLUiToolItem {
  return {
    id: "stamps",
    label: "tool.stamps" as never,
    icon,
    onSelect: () => {
      if (openTray.get()) return void openTray.set(null);
      // by the button the pointer is on no place of the page: the middle of the view
      const { corner, screen } = cursorPlace(editor);
      const v = editor.getViewportPageBounds();
      openTray.set({ point: corner ?? { x: v.midX, y: v.midY }, screen });
    },
  };
}

const BUTTONS = '[data-testid="tools.stamps"], [data-testid="tools.more.stamps"]';
const TILE = 64;
const GAP = 6;
const PAD = 8;
const EDGE = 8;
const MOST = 8;
/** How far each further stamp of one opening lands from the one before (Shift + click), so none hides another. */
const STEP = 24;

export function StampsTray() {
  const open = useValue(openTray);
  return open ? <Tray key={`${open.point.x} ${open.point.y}`} point={open.point} screen={open.screen} /> : null;
}

function Tray({ point, screen }: { point: { x: number; y: number }; screen: { x: number; y: number } | null }) {
  const editor = useEditor();
  const list = useValue(stamps);
  const info = useValue(shelf);
  const picked = useValue("something is selected", () => editor.getSelectedShapeIds().length > 0, [editor]);
  const box = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ stamp: Stamp | null; x: number; y: number } | null>(null);
  const [today] = useState(() => todayLabel());
  /** The section the row shows; null: the pinned and the last used. */
  const [shown, setShown] = useState<string | null>(null);
  /** When each was last used, as the tray opened: no tile moves while it is open. */
  const [used, setUsed] = useState(() => info.of);
  const placed = useRef(0);
  const width = useValue("window width", () => editor.getViewportScreenBounds().w, [editor]);
  const fit = Math.max(2, Math.min(MOST, Math.floor((width - 2 * EDGE - 2 * PAD + GAP) / (TILE + GAP))));

  useEffect(() => void loadStamps().then(() => setUsed(shelf.get().of)), []);
  usePicturesInto(editor, box, true);

  // At the pointer (or under the button), moved so that all of it is in the window; again when it grows.
  useLayoutEffect(() => {
    const el = box.current!;
    const place = () => {
      const b = document.querySelector(BUTTONS)?.getBoundingClientRect() ?? document.querySelector(".gk-toolbar")?.getBoundingClientRect();
      const [w, h] = [el.offsetWidth, el.offsetHeight];
      const x = screen ? screen.x : (b ? b.left + b.width / 2 : window.innerWidth / 2) - w / 2;
      const y = screen ? screen.y : b ? b.bottom + 6 : 60;
      el.style.left = `${Math.max(EDGE, Math.min(x, document.documentElement.clientWidth - w - EDGE))}px`;
      el.style.top = `${Math.max(EDGE, Math.min(y, window.innerHeight - h - EDGE))}px`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    window.addEventListener("resize", place);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [screen]);

  useEffect(() => {
    // "Which category?" over it is not "elsewhere", and Escape closes that one first
    const press = (e: PointerEvent) => {
      if (!(e.target as Element).closest?.(`.gs-tray, .gw-pop, ${BUTTONS}`)) openTray.set(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || document.querySelector(".gw-pop")) return;
      e.preventDefault();
      e.stopPropagation();
      openTray.set(null);
    };
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("keydown", key, true);
    };
  }, []);

  const byId = useMemo(() => new Map(list.map((s) => [s.id, s])), [list]);
  const parts = useMemo(() => sections([...byId.keys()], info).filter((p) => p.key !== "pinned" && (categoryAt(p.key) || p.ids.length)), [byId, info]);
  const part = parts.find((p) => p.key === shown);
  const more = !!part && part.ids.length > fit;
  const row = part ? part.ids.slice(0, more ? fit - 1 : fit) : quickRow([...byId.keys()], info, used, fit - 1);

  const put = (stamp: Stamp | null, at: { x: number; y: number }, stay: boolean) => {
    if (!stay) openTray.set(null);
    putDown(editor, stamp, at);
  };
  const begin = (e: React.PointerEvent, stamp: Stamp | null) => {
    if (e.button !== 0) return;
    pressTile(e, {
      click: (u) => {
        const by = (STEP * placed.current++) / editor.getZoomLevel();
        put(stamp, { x: point.x + by, y: point.y + by }, u.shiftKey);
      },
      move: (m) => {
        setDrag({ stamp, x: m.clientX, y: m.clientY });
        const r = box.current!.getBoundingClientRect();
        if (m.clientX < r.left || m.clientX > r.right || m.clientY < r.top || m.clientY > r.bottom) box.current!.dataset.out = "";
      },
      drop: (u) => {
        const at = dropPoint(editor, u.clientX, u.clientY);
        if (at) put(stamp, at, u.shiftKey);
      },
      end: () => {
        if (box.current) delete box.current.dataset.out;
        setDrag(null);
      },
    });
  };
  const library = (section?: string) => {
    openTray.set(null);
    showLibrary(point, section);
  };

  return (
    <InLayer>
      <div
        ref={box}
        className="gs-tray gauntlet-island"
        role="dialog"
        aria-label="Stamps"
        data-testid="stamps-tray"
        style={{ width: 2 * PAD + fit * (TILE + GAP) - GAP }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="gs-tray-row" data-testid="stamps-row">
          {!part && (
            <div className="gs-stamp gs-stamp-today" data-testid="stamp-today" onPointerDown={(e) => begin(e, null)} title={`Today's date (${today})\nClick: put it on the page\nDrag: put it where you let go`}>
              <span className="gs-today-label">Today</span>
              <span className="gs-today-date">{today}</span>
            </div>
          )}
          {row.map((id) => {
            const s = byId.get(id)!;
            const name = info.of[id]?.name;
            return (
              <div key={id} className="gs-stamp" data-stamp={id} data-testid="stamp" onPointerDown={(e) => begin(e, s)} title={`${name ? `${name}\n` : ""}Click: put it on the page\nShift + click: put it, and keep this open\nDrag: put it where you let go`}>
                {s.thumbUrl ? <img src={s.thumbUrl} alt={name ?? ""} draggable={false} /> : "?"}
              </div>
            );
          })}
          {more && (
            <button type="button" className="gs-stamp gs-stamp-all" data-testid="stamps-see-all" onClick={() => library(part.key)}>
              See all {part.ids.length}
            </button>
          )}
          {list.length === 0 && <span className="gs-tray-empty">No stamps yet. Select something on the page, then press “+ Add selection”.</span>}
          {part && part.ids.length === 0 && <span className="gs-tray-empty">Nothing in {part.title} yet.</span>}
        </div>
        <div className="gs-tray-foot">
          <div className="gs-chips">
            {parts.map((p) => (
              <button key={p.key} type="button" className="gs-chip" data-testid="stamps-category" aria-pressed={p.key === shown} title={p.title} onClick={() => setShown(p.key === shown ? null : p.key)}>
                {p.title}
              </button>
            ))}
          </div>
          <button type="button" className="gs-tray-add" data-testid="stamps-add-selection" disabled={!picked} title={picked ? "Keep what is selected as a stamp" : "First select something on the page"} onClick={() => void addSelectionAndAsk(editor)}>
            + Add selection
          </button>
          <button type="button" className="gs-tray-all" data-testid="stamps-all" onClick={() => library()}>
            All stamps
          </button>
        </div>
      </div>
      {drag && !drag.stamp && <span className="gs-stamp-ghost gs-today-ghost" style={{ left: drag.x, top: drag.y }}>{today}</span>}
      {drag?.stamp?.thumbUrl && <img className="gs-stamp-ghost" src={drag.stamp.thumbUrl} alt="" style={{ left: drag.x, top: drag.y }} />}
    </InLayer>
  );
}
