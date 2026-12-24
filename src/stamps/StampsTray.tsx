import { useEffect, useRef, useState } from "react";
import { atom, useEditor, useValue, type TLUiToolItem } from "tldraw";

import { lastPointOnPage } from "../widgets/WidgetPicker";
import { addSelectionAndAsk } from "./AskCategory";
import { dropPoint, pressTile, putDown, usePicturesInto } from "./put";
import { showLibrary } from "./StampLibrary";
import { deleteStamp, loadStamps, moveStamp, stamps, type Stamp } from "./store";
import { todayLabel } from "./today";
import "./stamps.css";

// The stamps tray's panel (owner, Edges round item 6; store.ts): opened and
// closed by its toolbar button (key Y). A click on a sticker puts a copy
// where the pointer last was on the page (else the middle of the view); a
// drag puts it where it is let go. "+ Add selection" (or right-click →
// "Add to stamps") keeps what is selected; a picture pasted or dropped onto
// the tray becomes a sticker. × deletes; drag within the tray reorders.

export const trayOpen = atom("stamps tray open", false);

const icon = (
  <div>
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <path d="M6 3h6l-1 4h3v3H4V7h3z" />
      <path d="M3 13h12M5 15.5h8" strokeLinecap="round" />
    </svg>
  </div>
);

export function stampsToolItem(): TLUiToolItem {
  return {
    id: "stamps",
    label: "tool.stamps" as never,
    icon,
    onSelect: () => trayOpen.set(!trayOpen.get()),
  };
}

export function StampsTray() {
  const editor = useEditor();
  const open = useValue(trayOpen);
  const list = useValue(stamps);
  const box = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ stamp: Stamp | null; x: number; y: number } | null>(null);
  // The date the Today item shows (and drops), checked again each time the tray opens.
  const [today, setToday] = useState(() => todayLabel());
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      void loadStamps();
      setToday(todayLabel());
    }
  }, [open]);

  usePicturesInto(editor, box, open);

  if (!open) return null;

  const begin = (e: React.PointerEvent, stamp: Stamp | null) => {
    if (e.button !== 0 || (e.target as Element).closest(".gs-stamp-del")) return;
    pressTile(e, {
      click: () => putDown(editor, stamp, lastPointOnPage(editor)),
      move: (m) => setDrag({ stamp, x: m.clientX, y: m.clientY }),
      drop: (u) => {
        // Let go over the tray: reorder, before the sticker under the pointer (after it, when it came from before it).
        const over = document.elementFromPoint(u.clientX, u.clientY)?.closest<HTMLElement>("[data-stamp]");
        if (over && box.current?.contains(over)) {
          const ids = stamps.get().map((s) => s.id);
          if (stamp) void moveStamp(stamp.id, over.dataset.stamp!, ids.indexOf(stamp.id) < ids.indexOf(over.dataset.stamp!));
          return;
        }
        const at = dropPoint(editor, u.clientX, u.clientY);
        if (at) putDown(editor, stamp, at);
      },
      end: () => setDrag(null),
    });
  };

  return (
    <div
      ref={box}
      className="gs-tray gauntlet-island"
      role="dialog"
      aria-label="Stamps tray"
      data-testid="stamps-tray"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="gs-tray-head">
        <b>Stamps</b>
        <button
          type="button"
          className="gs-tray-add"
          data-testid="stamps-add-selection"
          disabled={busy}
          title="Keep what is selected as a sticker"
          onClick={async () => {
            setBusy(true);
            await addSelectionAndAsk(editor);
            setBusy(false);
          }}
        >
          + Add selection
        </button>
      </div>
      <button type="button" className="gs-tray-all" data-testid="stamps-all" onClick={() => (showLibrary(lastPointOnPage(editor)), trayOpen.set(false))}>
        All stamps
      </button>
      <div className="gs-tray-grid">
        <div className="gs-stamp gs-stamp-today" data-testid="stamp-today" onPointerDown={(e) => begin(e, null)} title={`Today's date (${today}): click to put it on the page, or drag it there`}>
          <span className="gs-today-label">Today</span>
          <span className="gs-today-date">{today}</span>
        </div>
          {list.map((s) => (
            <div key={s.id} className="gs-stamp" data-stamp={s.id} data-testid="stamp" onPointerDown={(e) => begin(e, s)} title="Click: put one on the page · drag: put it there, or to another place in the tray">
              {s.thumbUrl ? <img src={s.thumbUrl} alt="" draggable={false} /> : <span>?</span>}
              <button
                type="button"
                className="gs-stamp-del"
                aria-label="Delete this sticker"
                data-testid="stamp-delete"
                onClick={(e) => {
                  e.stopPropagation();
                  void deleteStamp(s.id);
                }}
              >
                ×
              </button>
            </div>
          ))}
      </div>
      {list.length === 0 && <div className="gs-tray-empty">Select something and press “+ Add selection”, or paste or drop a picture here.</div>}
      {drag && !drag.stamp && <span className="gs-stamp-ghost gs-today-ghost" style={{ left: drag.x, top: drag.y }}>{today}</span>}
      {drag?.stamp?.thumbUrl && <img className="gs-stamp-ghost" src={drag.stamp.thumbUrl} alt="" style={{ left: drag.x, top: drag.y }} />}
    </div>
  );
}
