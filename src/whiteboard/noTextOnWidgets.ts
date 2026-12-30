import type { Editor, StateNode, TLPointerEventInfo, TLShape } from "tldraw";

import { ANGLE_TYPE } from "../angle/AngleShape";
import { BETS_TYPE } from "../bets/BetsShape";
import { LADDER_TYPE } from "../bets/LadderShape";
import { LADDER_PART_TYPE } from "../bets/LadderPartShape";
import { PLANNED_TYPE } from "../bets/PlannedShape";
import { INJURIES_TYPE } from "../injuries/InjuriesShape";
import { LINES_TYPE } from "../lines/LinesShape";
import { PLAYS_TYPE } from "../plays/PlaysShape";
import { ROTATIONS_TYPE } from "../rotations/RotationsShape";
import { ROSTERS_TYPE } from "../rosters/RostersShape";
import { BOARD_TYPE } from "../boards/BoardShape";
import { CARD_TYPE } from "../cards/CardShape";
import { FREE_CARD_TYPE } from "../cards/FreeCardShape";
import { WEB_EMBED_TYPE } from "../embed/WebEmbedShape";
import { MAP_TYPE } from "../maps/MapShape";
import { SLATE_TYPE } from "../slate/SlateShape";
import { SPORT_SLATE_TYPE } from "../slate/sport/SportSlateShape";
import { STANDINGS_TYPE } from "../standings/StandingsShape";
import { TENNIS_SLATE_TYPE } from "../slate/tennis/TennisSlateShape";
import { STATS_TYPE } from "../stats/StatsShape";

// GT-55 (owner, 2026-12-13): "i shouldnt be able to create a writing box
// over a widget those should only be created by clicking on open space in
// the whiteboard". tldraw's select tool makes an empty text box on a
// double-click on empty canvas, and ALSO on a double-click on a shape it
// can't edit (Idle.onDoubleClick, case "shape": canEditShape false →
// handleDoubleClickOnCanvas): every widget here is such a shape. Its hit
// test also skips locked items and the inside of hollow ones. So the text
// box is refused whenever the point lies in a widget's box (its edge's hit
// margin too). The widget's own double-click (a card, a note, a map) is
// untouched: only tldraw's "make a text box" step is guarded. The text
// tool chosen from the toolbar is another state and still places text
// anywhere.

/** The things on the whiteboard a double-click must never put a text box
    on: the widgets, and pictures (a Cup table copied from CalendarKit is
    one), videos and tldraw's own embeds and bookmarks. */
export const NO_TEXT_ON: ReadonlySet<string> = new Set([
  SLATE_TYPE,
  SPORT_SLATE_TYPE,
  TENNIS_SLATE_TYPE,
  BETS_TYPE,
  LADDER_TYPE,
  LADDER_PART_TYPE,
  PLANNED_TYPE,
  INJURIES_TYPE,
  ROSTERS_TYPE,
  ROTATIONS_TYPE,
  STANDINGS_TYPE,
  LINES_TYPE,
  PLAYS_TYPE,
  ANGLE_TYPE,
  BOARD_TYPE,
  CARD_TYPE,
  FREE_CARD_TYPE,
  MAP_TYPE,
  STATS_TYPE,
  WEB_EMBED_TYPE,
  "image",
  "video",
  "embed",
  "bookmark",
]);

/** The widget whose box (plus `margin` page units) holds this page point,
    or null. Locked and hidden-inside ones count too. */
export function widgetAt(editor: Editor, at: { x: number; y: number }, margin = editor.getHitTestMargin()): TLShape | null {
  const shapes = editor.getCurrentPageShapesSorted();
  for (let i = shapes.length - 1; i >= 0; i--) {
    const s = shapes[i];
    if (!NO_TEXT_ON.has(s.type)) continue;
    const b = editor.getShapePageBounds(s);
    if (b && at.x >= b.minX - margin && at.x <= b.maxX + margin && at.y >= b.minY - margin && at.y <= b.maxY + margin) return s;
  }
  return null;
}

/** Turns the guard on for this editor. Returns a stop function. */
export function noTextOnWidgets(editor: Editor): () => void {
  const idle = editor.getStateDescendant("select.idle") as (StateNode & Record<string, unknown>) | undefined;
  if (!idle) return () => {};
  const original = idle.handleDoubleClickOnCanvas as ((info: TLPointerEventInfo) => void) | undefined;
  if (typeof original !== "function") return () => {};
  const guarded = function (this: StateNode, info: TLPointerEventInfo) {
    if (widgetAt(editor, editor.inputs.getCurrentPagePoint())) return;
    return original.call(this, info);
  };
  Object.defineProperty(idle, "handleDoubleClickOnCanvas", { value: guarded, configurable: true, writable: true });
  return () => {
    Object.defineProperty(idle, "handleDoubleClickOnCanvas", { value: original, configurable: true, writable: true });
  };
}
