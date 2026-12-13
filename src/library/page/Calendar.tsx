import { useEffect, useMemo, useState } from "react";

import { dayAndMonth } from "../flip";
import { listedDay, type ListedBoard } from "../list";
import { boardHas } from "../words";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** "2026-11" moved by `by` months. */
function addMonths(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y!, m! - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** The days of a month's grid, Monday first ("" for the blanks before the 1st). */
function monthDays(month: string): string[] {
  const [y, m] = month.split("-").map(Number);
  const first = (new Date(Date.UTC(y!, m! - 1, 1)).getUTCDay() + 6) % 7;
  const n = new Date(Date.UTC(y!, m!, 0)).getUTCDate();
  return [...Array<string>(first).fill(""), ...Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
}

/**
 * GT-48 (owner, 2026-12-11): a click on the day at the top opens a month
 * calendar. Days with a board are lit, the others dim; a click on a lit day
 * opens its board. Arrows change the month; Esc or its ✕ closes. Down the
 * left side of the board, never over it (owner, 2026-12-13).
 * Its search keeps lit only the days whose boards have the words typed,
 * with a short list of them under the calendar.
 */
export function Calendar({ boards, file, go, onClose }: { boards: readonly ListedBoard[]; file: string; go: (file: string) => void; onClose: () => void }) {
  const openDay = listedDay(boards.find((b) => b.file === file) ?? boards.at(-1)!);
  const [month, setMonth] = useState(openDay.slice(0, 7));
  const [search, setSearch] = useState("");
  const hits = useMemo(() => boards.filter((b) => boardHas(b, search)), [boards, search]);
  /** Each lit day's first board. */
  const byDay = useMemo(() => {
    const m = new Map<string, string>();
    for (const b of hits) if (!m.has(listedDay(b))) m.set(listedDay(b), b.file);
    return m;
  }, [hits]);

  // Beside the board (owner, 2026-12-13: never over it), so a click on the board leaves it open; Esc or its ✕ close it.
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [onClose]);

  const pick = (f: string) => {
    go(f);
    onClose();
  };
  const [y, m] = month.split("-").map(Number);
  const typed = search.trim() !== "";

  return (
    <aside className="lib-cal" data-testid="calendar" aria-label="Pick a day">
      <div className="lib-side-head">
        <span>Pick a day</span>
        <button type="button" className="lib-side-close" data-testid="calendar-close" aria-label="Close the calendar" title="Close the calendar (Esc)" onClick={onClose}>
          ✕
        </button>
      </div>
      <input
        className="lib-cal-search"
        type="search"
        placeholder="Find a team or a word"
        aria-label="Find a team or a word"
        data-testid="calendar-search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        autoFocus
      />
      <div className="lib-cal-head">
        <button type="button" data-testid="calendar-prev" aria-label="The month before" onClick={() => setMonth(addMonths(month, -1))}>
          ‹
        </button>
        <span data-testid="calendar-month">
          {MONTHS[m! - 1]} {y}
        </span>
        <button type="button" data-testid="calendar-next" aria-label="The month after" onClick={() => setMonth(addMonths(month, 1))}>
          ›
        </button>
      </div>
      <div className="lib-cal-grid">
        {WEEK.map((w) => (
          <span key={w} className="lib-cal-week">
            {w}
          </span>
        ))}
        {monthDays(month).map((d, i) => {
          if (!d) return <span key={`blank-${i}`} />;
          const f = byDay.get(d);
          return (
            <button
              key={d}
              type="button"
              className="lib-cal-day"
              data-testid="calendar-day"
              data-day={d}
              data-lit={f ? "yes" : "no"}
              aria-current={d === openDay ? "date" : undefined}
              disabled={!f}
              title={f ? undefined : typed ? "No board with these words on this day" : "No board on this day"}
              onClick={() => f && pick(f)}
            >
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
      {typed && (
        <div className="lib-cal-hits" data-testid="calendar-hits">
          {!hits.length && <p className="lib-cal-none">No board has "{search.trim()}".</p>}
          {hits.length > 0 && (
            <p className="lib-cal-count">
              {hits.length} {hits.length === 1 ? "board has it" : "boards have it"}:
            </p>
          )}
          <ul>
            {[...hits].reverse().map((b) => (
              <li key={b.file}>
                <button type="button" data-testid="calendar-hit" data-file={b.file} onClick={() => pick(b.file)}>
                  {dayAndMonth(listedDay(b))} · {b.page}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}
