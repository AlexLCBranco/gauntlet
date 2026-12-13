import { useEffect, useRef, useState } from "react";

import { dayAndMonth } from "../flip";
import { listedDay, longDay, type ListedBoard } from "../list";
import { Thumb } from "./Thumb";

/** Where "Hide days" is remembered (this browser). */
export const STRIP_KEY = "gauntlet:library:strip";
export const readStripHidden = (): boolean => {
  try {
    return localStorage.getItem(STRIP_KEY) === "hidden";
  } catch {
    return false;
  }
};
export const writeStripHidden = (hidden: boolean): void => {
  try {
    if (hidden) localStorage.setItem(STRIP_KEY, "hidden");
    else localStorage.removeItem(STRIP_KEY);
  } catch {
    // Not remembered: it is as asked until the page is loaded again.
  }
};

/** How far past the row's edges pictures are read ahead (px). */
const AHEAD = 480;

/**
 * GT-47 (owner, 2026-12-11): the small pictures of the saved boards (GT-44)
 * in a row along the bottom, oldest on the left, the day under each; the
 * open one outlined and kept in the middle. A click opens that board; the
 * wheel or a drag scrolls the row. Only the pictures near the visible part
 * of the row are read from the folder.
 */
export function DayStrip({ boards, file, go, onHide }: { boards: readonly ListedBoard[]; file: string; go: (file: string) => void; onHide: () => void }) {
  const row = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState<ReadonlySet<string>>(() => new Set());

  // Read a picture once its place comes near the view (and keep it).
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const seen = new IntersectionObserver(
      (entries) => {
        const add = entries.filter((e) => e.isIntersecting).map((e) => (e.target as HTMLElement).dataset.file!);
        if (add.length) setNear((was) => (add.every((f) => was.has(f)) ? was : new Set([...was, ...add])));
      },
      { root: el, rootMargin: `0px ${AHEAD}px` },
    );
    for (const item of el.querySelectorAll<HTMLElement>("[data-file]")) seen.observe(item);
    return () => seen.disconnect();
  }, [boards]);

  // The open board in the middle of the row.
  useEffect(() => {
    const el = row.current;
    const item = el?.querySelector<HTMLElement>(`[data-file="${CSS.escape(file)}"]`);
    if (!el || !item) return;
    el.scrollLeft = item.offsetLeft + item.offsetWidth / 2 - el.clientWidth / 2;
  }, [file, boards]);

  // The wheel scrolls the row sideways; a drag scrolls it too (and is not a click).
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  return (
    <nav className="lib-strip" data-testid="day-strip" aria-label="Your days">
      <button type="button" className="lib-strip-hide" data-testid="strip-toggle" title="Hide the days, so the board has the whole screen (↓ key)" onClick={onHide}>
        Hide days
      </button>
      <div
        className="lib-strip-row"
        ref={row}
        data-testid="day-strip-row"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          drag.current = { x: e.clientX, left: row.current!.scrollLeft, moved: false };
          dragged.current = false;
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          if (!d.moved && Math.abs(e.clientX - d.x) > 6) {
            d.moved = true;
            row.current!.setPointerCapture(e.pointerId);
          }
          if (d.moved) row.current!.scrollLeft = d.left - (e.clientX - d.x);
        }}
        onPointerUp={() => {
          dragged.current = !!drag.current?.moved;
          drag.current = null;
        }}
        onPointerCancel={() => (drag.current = null)}
      >
        {boards.map((b) => {
          const day = listedDay(b);
          const open = b.file === file;
          return (
            <button
              key={b.file}
              type="button"
              className="lib-strip-item"
              data-testid="strip-day"
              data-file={b.file}
              aria-current={open ? "true" : undefined}
              title={`${longDay(day)}: ${b.page}`}
              onClick={() => {
                if (dragged.current) return;
                go(b.file);
              }}
            >
              {near.has(b.file) ? <Thumb file={b.file} has={!!b.picture} day={dayAndMonth(day)} /> : <span className="lib-thumb lib-thumb--tile" />}
              <span className="lib-strip-day">{dayAndMonth(day)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
