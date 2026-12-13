import { useCallback, useEffect, useMemo, useState } from "react";

import { reconnectFolder } from "../../backup/folder";
import { readKeep, writeKeep } from "../keep";
import { longDay, listedDay, matches, newestFirst } from "../list";
import { readShelf, type Shelf } from "../shelf";
import { go } from "./nav";
import { Thumb } from "./Thumb";
import { FixDays, fixGuesses } from "./FixDays";

const time = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(Date.parse(iso));

/** GT-32 step 2: every saved board, newest day first, with a search. One click opens one. */
export function SavedList() {
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const [search, setSearch] = useState("");
  const [fixing, setFixing] = useState(false);
  const load = useCallback(() => void readShelf().then(setShelf), []);
  useEffect(load, [load]);
  const toFix = useMemo(() => (shelf?.state === "ready" ? fixGuesses(shelf.boards).length : 0), [shelf]);
  const shown = useMemo(() => (shelf?.state === "ready" ? newestFirst(shelf.boards).filter((b) => matches(b, search)) : []), [shelf, search]);

  return (
    <main className="lib" data-testid="saved-boards">
      <header className="lib-head">
        <h1>Saved boards</h1>
        <a className="lib-back" href="/">
          ← Back to the whiteboard
        </a>
      </header>
      <p className="lib-lead">Every page of your whiteboard is saved here on its own. Click one to look at it. It still works: point at things, click links.</p>
      <KeepSetting />
      {!shelf && <p className="lib-wait">Reading your save folder…</p>}
      {shelf?.state === "no-folder" && (
        <p className="lib-note" data-testid="saved-boards-no-folder">
          No save folder yet. On the whiteboard, click the save status (bottom right) and pick a folder. Your pages are saved there, and they show up here.
        </p>
      )}
      {shelf?.state === "needs-permission" && (
        <div className="lib-note" data-testid="saved-boards-permission">
          <p>The browser needs your OK to read your save folder.</p>
          <button type="button" onClick={() => void reconnectFolder().then(load)}>
            Let this page read the folder
          </button>
        </div>
      )}
      {shelf?.state === "ready" && fixing && <FixDays boards={shelf.boards} onDone={load} onClose={() => setFixing(false)} />}
      {shelf?.state === "ready" && !fixing && (
        <>
          {toFix > 0 && (
            <p className="lib-fix-ask">
              <button type="button" data-testid="fix-days-open" onClick={() => setFixing(true)}>
                Fix days
              </button>{" "}
              {toFix === 1 ? "1 board only knows" : `${toFix} boards only know`} the day {toFix === 1 ? "it was" : "they were"} saved.
            </p>
          )}
          <input
            className="lib-search"
            type="search"
            placeholder="Search by name or day (like 8/12 or Tuesday)"
            aria-label="Search saved boards"
            data-testid="saved-boards-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
          {!shelf.boards.length && <p className="lib-note">Nothing saved yet. A page is saved about 20 seconds after you change it.</p>}
          {!!shelf.boards.length && !shown.length && <p className="lib-note">No saved board has "{search}" in its name or day.</p>}
          <ul className="lib-list">
            {shown.map((b) => (
              <li key={b.file}>
                <button type="button" className="lib-item" data-testid="saved-board" data-file={b.file} onClick={() => go(b.file)}>
                  <Thumb file={b.file} has={!!b.picture} day={longDay(listedDay(b))} />
                  <span className="lib-day">{longDay(listedDay(b))}</span>
                  <span className="lib-name">{b.page}</span>
                  <span className="lib-meta">
                    {b.things} {b.things === 1 ? "thing" : "things"} · saved {time(b.savedAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {shelf.unreadable > 0 && (
            <p className="lib-note">
              {shelf.unreadable} saved {shelf.unreadable === 1 ? "file can't" : "files can't"} be read (damaged, or made by a newer gauntlet).
            </p>
          )}
        </>
      )}
    </main>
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
