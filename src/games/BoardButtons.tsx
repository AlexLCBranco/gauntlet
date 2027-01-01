import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";

import { addGameBoard, CURRENT_GAME, gameAddress, gameBoardIds, matchKey, setGameScores, subscribeGameBoards, type GameBoard } from "./gameBoards";
import type { Editor } from "tldraw";
import "./games.css";

// GT-60: the "Board" button on every card of a Slate (NBA; GT-145: football too). Drawn by the
// whiteboard over the card, as "Show score" is (../slate/hideScores.tsx): the kits' cards are never changed. It shows
// while the pointer is over the card; a game that already has a board shows a small mark all the time. A click makes
// the board (only then) and opens it.

/** A game's card: calendarkit's (NBA) or footykit's (football). */
const CARD = ".ck-slate-card[data-game-id], .fk-card[data-game-id]";
/** The board's id of a card's game. */
const boardIdOf = (card: Element | null | undefined) => {
  const id = card?.getAttribute("data-game-id");
  return id ? (card!.matches(".fk-card") ? matchKey(id) : id) : null;
};
/** How far a press may move and still be a click. */
const CLICK_SLOP = 4;

/** What a board is called, from the game's id (null: not a game on this Slate). */
export type GameInfo = (gameId: string) => Omit<GameBoard, "made"> | null;

/** Where a card's top right corner is, in the widget's own pixels (before its scale). GT-165: a football card with its eyes
    in that corner (footykit FK-163) has the button in the bottom right one (`bottom`) and the mark left of the eyes
    (`eyes`), both as small as the card is drawn (`zoom`). */
type Spot = { id: string; right: number; top: number; bottom: number; eyes: number | null; zoom: number };
const same = (a: Spot[], b: Spot[]) => JSON.stringify(a) === JSON.stringify(b);

/** Opens a game's board in this tab, making it first if it has none. The press on the button also picked the Slate
    (the whiteboard takes every press); that pick is dropped, so coming back finds nothing picked (a picked Slate's
    date bar would cover its top cards' buttons). */
export function openGameBoard(editor: Editor, id: string, info: GameInfo) {
  const g = info(id);
  if (!g) return;
  editor.selectNone();
  addGameBoard(id, g);
  // GT-72: opened from a Slate that hides this score: its board doesn't give it away, also one made before
  if (g.hideScore) setGameScores(id, true);
  window.location.assign(gameAddress(id));
}

export function BoardButtons({ editor, root, info, off }: { editor: Editor; root: RefObject<HTMLElement | null>; info: GameInfo; off?: boolean }) {
  const [spots, setSpots] = useState<Spot[]>([]);
  const [over, setOver] = useState<string | null>(null);
  const boards = useSyncExternalStore(subscribeGameBoards, gameBoardIds);
  const infoRef = useRef(info);
  infoRef.current = info;

  // not a layout effect: on a Slate drawn with the games already here, `root` is set only after those have run
  useEffect(() => {
    const el = root.current;
    if (!el || off) {
      setSpots((s) => (s.length ? [] : s));
      return;
    }
    let raf = 0;
    const read = () => {
      raf = 0;
      const box = el.getBoundingClientRect();
      const k = box.width ? el.offsetWidth / box.width : 1;
      const next: Spot[] = [];
      for (const card of el.querySelectorAll(CARD)) {
        const id = boardIdOf(card);
        // GT-73: never on the card of the game whose board this is
        if (!id || id === CURRENT_GAME) continue;
        const r = card.getBoundingClientRect();
        const eyes = card.querySelector(".fk-card-eyes")?.getBoundingClientRect();
        const zoom = Number(card.closest<HTMLElement>("[data-gs-zoom]")?.dataset.gsZoom) || 1;
        next.push({ id, right: Math.round((r.right - box.left) * k), top: Math.round((r.top - box.top) * k), bottom: Math.round((r.bottom - box.top) * k), eyes: eyes ? Math.round((eyes.left - box.left) * k) : null, zoom });
      }
      setSpots((prev) => (same(prev, next) ? prev : next));
    };
    const ask = () => {
      raf ||= requestAnimationFrame(read);
    };
    read();
    const mo = new MutationObserver(ask);
    mo.observe(el, { childList: true, subtree: true });
    const ro = new ResizeObserver(ask);
    ro.observe(el);
    // Which card the pointer is over (the button itself counts as its card's).
    const move = (e: PointerEvent) => {
      const t = e.target as Element | null;
      const btn = t?.closest?.("[data-board-game]");
      const id = btn ? btn.getAttribute("data-board-game") : boardIdOf(t?.closest?.(CARD));
      setOver((o) => (o === id ? o : id));
    };
    const leave = () => setOver(null);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      ro.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [root, off]);

  // The whiteboard keeps every press (a click never reaches the widget), so a button pressed and released on the
  // spot is opened here; a press that moves still moves the widget (as hideScores.tsx).
  const press = useRef<{ x: number; y: number; id: string }>(undefined);
  useEffect(() => {
    const up = (e: PointerEvent) => {
      const p = press.current;
      press.current = undefined;
      if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) <= CLICK_SLOP) openGameBoard(editor, p.id, infoRef.current);
    };
    window.addEventListener("pointerup", up, true);
    return () => window.removeEventListener("pointerup", up, true);
  }, [editor]);

  if (off || !spots.length) return null;
  return (
    <div className="gs-board-buttons">
      {spots.map((s) => {
        const has = boards.has(s.id);
        if (over === s.id)
          return (
            <button
              key={s.id}
              type="button"
              className={`gs-board-button${s.eyes === null ? "" : " gs-board-low"}`}
              data-testid="game-board-button"
              data-board-game={s.id}
              data-has-board={has ? "true" : "false"}
              title={has ? "Open this game's board" : "Make a board for this game"}
              style={s.eyes === null ? { left: s.right, top: s.top } : { left: s.right, top: s.bottom, scale: String(s.zoom) }}
              onPointerDown={(e) => {
                if (e.button === 0) press.current = { x: e.clientX, y: e.clientY, id: s.id };
              }}
              onClick={() => openGameBoard(editor, s.id, infoRef.current)}
            >
              Board
            </button>
          );
        return has ? (
          <span key={s.id} className={`gs-board-mark${s.eyes === null ? "" : " gs-board-by-eyes"}`} data-testid="game-board-mark" data-board-game={s.id} title="This game has a board" style={s.eyes === null ? { left: s.right, top: s.top } : { left: s.eyes, top: s.top, scale: String(s.zoom) }} />
        ) : null;
      })}
    </div>
  );
}
