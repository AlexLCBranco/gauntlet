import { useEffect, useRef, useState } from "react";

import { dayAndMonth } from "../flip";
import { listedDay, longDay, type ListedBoard } from "../list";
import { Thumb } from "./Thumb";
import { DayGames } from "../../games/GameBoardList";

/** How far past the list's edges pictures are read ahead (px). */
const AHEAD = 400;

/**
 * Owner, 2026-12-13 (replaces GT-47's strip along the bottom): "Pages" in the
 * bar opens a list down the left side, BESIDE the board, never over it (the
 * board gets narrower while it is open). A small picture of every saved
 * board, newest first, the day under each, the open one outlined and kept in
 * view. A click opens that board and the list stays, to pick another; the
 * Pages button, the list's ✕ or Escape close it. Only the pictures near the
 * visible part of the list are read from the folder.
 */
export function DayPicker({ boards, file, go, onClose }: { boards: readonly ListedBoard[]; file: string; go: (file: string) => void; onClose: () => void }) {
  const list = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState<ReadonlySet<string>>(() => new Set());
  const newestFirst = [...boards].reverse();

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);

  // Read a picture once its place comes near the view (and keep it).
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const seen = new IntersectionObserver(
      (entries) => {
        const add = entries.filter((e) => e.isIntersecting).map((e) => (e.target as HTMLElement).dataset.file!);
        if (add.length) setNear((was) => (add.every((f) => was.has(f)) ? was : new Set([...was, ...add])));
      },
      { root: el, rootMargin: `${AHEAD}px 0px` },
    );
    for (const item of el.querySelectorAll<HTMLElement>("[data-file]")) seen.observe(item);
    return () => seen.disconnect();
  }, [boards]);

  // The open board in view: in the middle when the list opens, and followed (as little as needed) on a flip.
  const opened = useRef(false);
  useEffect(() => {
    const el = list.current;
    const item = el?.querySelector<HTMLElement>(`[data-file="${CSS.escape(file)}"]`);
    if (!el || !item) return;
    if (!opened.current) {
      opened.current = true;
      el.scrollTop = item.offsetTop - el.offsetTop + item.offsetHeight / 2 - el.clientHeight / 2;
    } else item.scrollIntoView({ block: "nearest" });
  }, [file, boards]);

  return (
    <aside className="lib-pick" data-testid="day-picker" aria-label="Your pages">
      <div className="lib-pick-head">
        <span>Pages</span>
        <button type="button" className="lib-pick-close" data-testid="day-picker-close" aria-label="Close the list of pages" title="Close the list of pages (Esc)" onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="lib-pick-list" ref={list} data-testid="day-picker-list">
        {newestFirst.map((b) => {
          const day = listedDay(b);
          const open = b.file === file;
          return (
            <div key={b.file} className="lib-pick-cell">
            <button
              type="button"
              className="lib-pick-item"
              data-testid="pick-day"
              data-file={b.file}
              aria-current={open ? "true" : undefined}
              title={`${longDay(day)}: ${b.page}`}
              onClick={() => go(b.file)}
            >
              {near.has(b.file) ? <Thumb file={b.file} has={!!b.picture} day={dayAndMonth(day)} /> : <span className="lib-thumb lib-thumb--tile" />}
              <span className="lib-pick-day">{dayAndMonth(day)}</span>
            </button>
            {/* GT-61: that day's game boards, under its board */}
            <DayGames day={day} compact />
            </div>
          );
        })}
      </div>
    </aside>
  );
}
