import { useEffect, useMemo, useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type RefObject, type SyntheticEvent } from "react";
import { react, type Editor } from "tldraw";
import type { CalendarData } from "calendarkit/src/data/model";

import { InLayer, popLayer } from "../slate/popLayer";
import { installPopupAim } from "../slate/popupAim";
import { SLATE_TIME_ZONE } from "../slate/today";
import { CLICK_SLOP } from "../widgets/holdPick";
import { CELL_ATTR, cellGames, CellGamesList, claimPopup, hoopsjunkieLink, releasePopup, useHoverPopup, useStreakPopup, useTooltip, type CellGamesKey } from "./table";

// GT-152: the hover and the clicks of CalendarKit's Standings on the whiteboard, as ../slate/hover.tsx has them for the
// Slate: its pop-ups are drawn in the layer over the whiteboard, and since the whiteboard keeps every press, a press
// released where it started is the click (a press that moves moves the widget).

/** What a click pins the pop-up of. */
const PINS = `[${CELL_ATTR}], [data-streak], [data-tip]`;
const HEADS = ".ck-st-cols button";

const nothing = () => {};
/** Closes the open pop-up at once, a pinned one too. */
function closeNow() {
  claimPopup(nothing, true);
  releasePopup(nothing);
}

/** `games`: the schedule as of the table, for the lists of games. */
export function useTableHover(editor: Editor, root: RefObject<HTMLElement | null>, data: CalendarData | undefined, games: CalendarData["games"]) {
  const tooltip = useTooltip();
  const streak = useStreakPopup(data, { gameLink: hoopsjunkieLink });
  // the table has this pop-up itself, but drawn inside the widget, where its scale would misplace it
  const cells = useHoverPopup(
    CELL_ATTR,
    (v) => {
      const [team, cell] = v.split(":") as [string, CellGamesKey];
      return <CellGamesList teamId={Number(team)} cell={cell} games={cellGames(games, Number(team), cell)} gameLink={hoopsjunkieLink} timeZone={SLATE_TIME_ZONE} />;
    },
    { className: "ck-series-pop ck-st-games-pop", label: "Games", testId: "st-games-popup", pin: true },
  );
  const all = [tooltip, streak, cells];
  const now = useRef(all);
  now.current = all;

  const press = useRef<{ x: number; y: number; el: HTMLElement }>(undefined);
  useEffect(() => {
    installPopupAim();
    let first = true;
    const stop = react("standings pop-ups follow the camera", () => {
      editor.getCamera();
      if (!first) closeNow();
      first = false;
    });
    const down = (e: PointerEvent) => {
      const t = e.target instanceof Element ? e.target : null;
      if (e.button === 0 && t && root.current?.contains(t.closest(PINS))) return;
      if (!t || !popLayer().contains(t)) closeNow();
    };
    const move = (e: PointerEvent) => {
      const p = press.current;
      if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) <= CLICK_SLOP) return;
      press.current = undefined;
      closeNow();
    };
    const up = (e: PointerEvent) => {
      const el = press.current?.el;
      press.current = undefined;
      if (!el?.isConnected || e.button !== 0) return;
      if (el instanceof HTMLAnchorElement) return void window.open(el.href, "_blank", "noopener");
      // after the whiteboard's own handling of the release
      if (el instanceof HTMLButtonElement) return void setTimeout(() => el.click());
      for (const h of now.current) (h.handlers as { onClick?: (e: SyntheticEvent) => void }).onClick?.({ target: el, currentTarget: el } as unknown as SyntheticEvent);
    };
    const cancel = () => (press.current = undefined);
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", cancel, true);
    return () => {
      stop();
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", cancel, true);
    };
  }, [editor, root]);

  const handlers = useMemo(() => {
    const inside = (e: SyntheticEvent) => !!root.current?.contains(e.target as Node);
    return {
      // on the way down, and no further: the table's own pop-up of the games must not open too
      onMouseOverCapture: (e: SyntheticEvent) => {
        now.current.forEach((h) => h.handlers.onMouseOver(e));
        if (inside(e)) e.stopPropagation();
      },
      onFocusCapture: (e: SyntheticEvent) => {
        now.current.forEach((h) => h.handlers.onFocus(e));
        if (inside(e)) e.stopPropagation();
      },
      onMouseLeave: () => now.current.forEach((h) => h.handlers.onMouseLeave()),
      onPointerDownCapture: (e: ReactPointerEvent) => {
        const plain = e.button === 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && editor.getCurrentToolId() === "select";
        const el = plain && inside(e) ? (e.target as Element).closest<HTMLElement>(`a[href], ${HEADS}`) ?? (e.target as Element).closest<HTMLElement>(PINS) : null;
        press.current = el ? { x: e.clientX, y: e.clientY, el } : undefined;
      },
      // a mouse's own click on the table, should one arrive: it was done on the release
      onClickCapture: (e: ReactMouseEvent) => {
        if (!inside(e) || !e.isTrusted || !(e.target as Element).closest(".ck-standings")) return;
        e.preventDefault();
        e.stopPropagation();
      },
    };
  }, [editor, root]);

  return {
    handlers,
    node: (tooltip.node || streak.node || cells.node) && (
      <InLayer>
        {tooltip.node}
        {streak.node}
        {cells.node}
      </InLayer>
    ),
  };
}
