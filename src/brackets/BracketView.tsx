import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useEditor, useValue, type TLShapeId } from "tldraw";

import { frozenMark } from "../archive/format";
import { MapCanvas, MapStoreContext, MATCH_SIZE, resetFilledWhiteboardBracket, WhiteboardCanvasContext, type PageRect } from "../maps/linkkit";
import type { MapShift } from "../maps/MapView";
import { DateBar } from "../slate/DateBar";
import { useInExport } from "../whiteboard/exportStyles";
import { CLICK_SLOP } from "../widgets/holdPick";
import { useRightClick } from "../widgets/rightClick";
import { homeRow, seededWords, type BracketMark } from "./fill";
import { pickTeam, useShownBracket } from "./shown";
import "./brackets.css";

/** A second click this soon (ms) is the end of a double-click, not a new pick (as in LinkKit). */
const DOUBLE_MS = 350;

/**
 * GT-154: a bracket filled in by the whiteboard (AddBracket.ts), drawn by LinkKit and played right on the page. LinkKit's
 * drawing takes no pointer here, so each team's row has a clear button of ours over it: it lights the path and picks.
 * A press that moves is a drag of the widget.
 */
export function BracketView({ shapeId, mapId, mark, onContent }: { shapeId: TLShapeId; mapId: string; mark: BracketMark; onContent: (box: PageRect, shift: MapShift) => void }) {
  const editor = useEditor();
  const inExport = useInExport();
  const { status, store } = useShownBracket(mapId);
  const [box, setBox] = useState<PageRect | null>(null);
  const content = useCallback(
    (b: PageRect, shift: MapShift) => {
      setBox((old) => (old && old.left === b.left && old.top === b.top ? old : b));
      onContent(b, shift);
    },
    [onContent],
  );
  const canvas = useMemo(() => ({ editing: false, onContent: content }), [content]);
  const still = useValue("bracket only shown", () => editor.getIsReadonly() || !!frozenMark(editor.getShape(shapeId)?.meta), [editor, shapeId]) || inExport;

  const press = useRef<{ x: number; y: number; match: string; slot: 0 | 1 }>(undefined);
  const last = useRef({ at: -Infinity, row: "" });
  useEffect(() => {
    const up = (e: PointerEvent) => {
      const p = press.current;
      press.current = undefined;
      if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > CLICK_SLOP) return;
      const row = `${p.match}:${p.slot}`;
      const now = performance.now();
      const second = last.current.row === row && now - last.current.at < DOUBLE_MS;
      last.current = { at: second ? -Infinity : now, row };
      if (second) return;
      // LinkKit opens one map at a time
      if (editor.getEditingShapeId()) editor.setEditingShape(null);
      pickTeam(mapId, p.match, p.slot);
    };
    const cancel = () => (press.current = undefined);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", cancel, true);
    return () => {
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", cancel, true);
    };
  }, [editor, mapId]);

  const [asking, setAsking] = useState(false);
  const lone = useValue("bracket alone selected", () => editor.getOnlySelectedShapeId() === shapeId && editor.isIn("select.idle"), [editor, shapeId]);
  useEffect(() => {
    if (!lone) setAsking(false);
  }, [lone]);
  useRightClick(shapeId, !still, {
    // once the menu is gone, which takes the keys back to the whiteboard
    widget: () => [{ id: "bracket-reset", label: "Reset to the seeds…", run: () => setTimeout(() => (editor.select(shapeId), setAsking(true))) }],
  });
  const back = () => {
    setAsking(false);
    editor.getContainer().focus({ preventScroll: true });
    editor.focus();
  };
  const reset = () => {
    const no = resetFilledWhiteboardBracket(mapId, mark.filled);
    if (no) console.warn("Gauntlet: the bracket was not reset", no.refused);
    back();
  };

  if (status !== "ok" || !store) {
    return (
      <div className="gbr-gone" role="status">
        {status === "deleted" ? "This bracket was deleted in LinkKit. You can get it back there, in Recently deleted." : "This bracket is not in this browser."}
      </div>
    );
  }
  const { nodes, players } = store.getState().map;
  const matches = Object.values(nodes).flatMap((n) => (n.match ? [{ id: n.id as string, x: n.x, y: n.y, ...n.match }] : []));
  const lastRound = Math.max(...matches.map((m) => m.round));
  const hover = (id: string | null, slot: 0 | 1 | null) => store.setState({ hovered: id as never, hoveredSlot: slot });
  const rowHeight = MATCH_SIZE.height / 2;
  return (
    <div className="gbr" data-testid="bracket-widget" data-kind={mark.kind}>
      <MapStoreContext.Provider value={store}>
        <WhiteboardCanvasContext.Provider value={canvas}>
          <div className="gbr-map" data-linkkit-map="" data-map-id={mapId} data-editing="false">
            <MapCanvas key={mapId} />
          </div>
        </WhiteboardCanvasContext.Provider>
      </MapStoreContext.Provider>
      {box &&
        matches.flatMap((m) => {
          const names = m.slots.map((p) => (p ? (players?.[p]?.name ?? "") : "")) as [string, string];
          const known = !!names[0] && !!names[1];
          const round = m.round === lastRound ? "finals" : m.round === lastRound - 1 ? "conference finals" : null;
          const home = known && mark.places && round ? homeRow(mark.places, round, ...names) : null;
          return ([0, 1] as const).map((slot) => {
            const name = names[slot];
            const winner = m.slots[slot] !== null && m.winner === m.slots[slot];
            const can = known && !still;
            const does = !name ? (m.slots[slot] ? "This team is not known yet" : "Pick the game before this one first") : !known ? "Waiting for the other team" : winner ? `Click to take ${name} back` : `Click if ${name} win`;
            return (
              <div
                key={`${m.id}:${slot}`}
                role="button"
                aria-disabled={!can}
                aria-pressed={winner}
                aria-label={name || "Not known yet"}
                className="gbr-row"
                data-bracket-pick={can ? "" : undefined}
                data-round={m.round}
                data-winner={winner ? "" : undefined}
                title={[m.hover, still ? "" : does].filter(Boolean).join("\n")}
                style={{ left: m.x - MATCH_SIZE.width / 2 - box.left, top: m.y - MATCH_SIZE.height / 2 + slot * rowHeight - box.top, width: MATCH_SIZE.width, height: rowHeight }}
                onPointerEnter={() => hover(m.id, slot)}
                onPointerLeave={() => hover(null, null)}
                onPointerDownCapture={(e: ReactPointerEvent) => {
                  const plain = e.button === 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && editor.getCurrentToolId() === "select";
                  press.current = can && plain ? { x: e.clientX, y: e.clientY, match: m.id, slot } : undefined;
                }}
              >
                {home === slot && <span className="gbr-home">HOME</span>}
              </div>
            );
          });
        })}
      {lone && !still && (
        <DateBar editor={editor} id={shapeId} unit="day">
          {asking ? (
            <>
              <span data-testid="bracket-ask">Your picks will go away. Start again?</span>
              <button type="button" className="gbr-bar" data-testid="bracket-reset-yes" onClick={reset}>
                Yes, reset
              </button>
              <button type="button" className="gbr-bar" data-testid="bracket-reset-no" onClick={back}>
                No, keep them
              </button>
            </>
          ) : (
            <>
              <span data-testid="bracket-seeded">{seededWords(mark)}</span>
              <button type="button" className="gbr-bar" data-testid="bracket-reset" onClick={() => setAsking(true)}>
                Reset to the seeds
              </button>
            </>
          )}
        </DateBar>
      )}
    </div>
  );
}
