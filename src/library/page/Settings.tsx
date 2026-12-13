import { useEffect, useMemo, useRef, useState } from "react";

import { readKeep, writeKeep } from "../keep";
import type { ListedBoard } from "../list";
import { FixDays, fixGuesses } from "./FixDays";

/**
 * GT-46 (owner's pick, 2026-12-13): with the list page gone, a small ⚙ in
 * the bar holds what lived there: how many pages the whiteboard keeps (GT-32
 * step 5) and "Fix days" (GT-45). Also how many files can't be read.
 */
export function Settings({ boards, reload, unreadable }: { boards: readonly ListedBoard[]; reload: () => void; unreadable: number }) {
  const [open, setOpen] = useState(false);
  const [fixing, setFixing] = useState(false);
  const toFix = useMemo(() => fixGuesses(boards).length, [boards]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", away, true);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="lib-set" ref={box}>
      <button type="button" className="lib-bar-add lib-set-button" data-testid="saved-boards-settings" aria-expanded={open} aria-label="Settings" title="Settings" onClick={() => setOpen(!open)}>
        ⚙
      </button>
      {open && (
        <div className="lib-set-panel" data-testid="saved-boards-settings-panel">
          <KeepSetting />
          {toFix > 0 && (
            <p className="lib-fix-ask">
              <button
                type="button"
                data-testid="fix-days-open"
                onClick={() => {
                  setOpen(false);
                  setFixing(true);
                }}
              >
                Fix days
              </button>{" "}
              {toFix === 1 ? "1 board only knows" : `${toFix} boards only know`} the day {toFix === 1 ? "it was" : "they were"} saved.
            </p>
          )}
          {unreadable > 0 && (
            <p className="lib-set-note">
              {unreadable} saved {unreadable === 1 ? "file can't" : "files can't"} be read (damaged, or made by a newer gauntlet).
            </p>
          )}
        </div>
      )}
      {fixing && (
        <div className="lib-overlay">
          <div className="lib">
            <FixDays boards={boards} onDone={reload} onClose={() => setFixing(false)} />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * GT-32 step 5: how many pages the whiteboard keeps. Older pages move here
 * on their own (only once their copy here is checked).
 */
function KeepSetting() {
  const [keep, setKeep] = useState(readKeep);
  const [text, setText] = useState(String(keep));
  const n = Number(text);
  const ok = Number.isInteger(n) && n >= 1;
  return (
    <form
      className="lib-keep"
      data-testid="saved-boards-keep"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        writeKeep(n);
        setKeep(n);
      }}
    >
      <label>
        The whiteboard keeps its newest{" "}
        <input type="number" min={1} step={1} value={text} onChange={(e) => setText(e.target.value)} aria-label="How many pages the whiteboard keeps" data-testid="saved-boards-keep-number" />{" "}
        pages.
      </label>{" "}
      {ok && n !== keep && (
        <button type="submit" data-testid="saved-boards-keep-save">
          Save
        </button>
      )}
      <span className="lib-keep-help">
        Older pages move here on their own, so the whiteboard stays fast. To keep a page there, open it and pick "Keep this page in the whiteboard" in the menu (☰, top left).
      </span>
    </form>
  );
}
