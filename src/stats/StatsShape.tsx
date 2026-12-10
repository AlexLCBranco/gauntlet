import { BaseBoxShapeUtil, HTMLContainer, T, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { ExportStyles } from "../whiteboard/exportStyles";
import { WidgetBoundary } from "../widgets/WidgetBoundary";
import type { StatGame } from "./espn";
import { StatsWidget } from "./StatsWidget";

export const STATS_TYPE = "player-stats";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [STATS_TYPE]: {
      /** The player: ESPN's id and his name. */
      espn: string;
      player: string;
      /** ESPN's short name of the other team ("BOS"), or "" for any team. */
      opp: string;
      /** How many games: the last N. */
      last: number;
      /** The numbers shown, by ESPN's label (MIN, PTS, …), in this order. */
      stats: string[];
      /** StatMuse's page for the question when the paste gave one; "" = made from the question. */
      statmuse: string;
      /** The games, newest first, as ESPN gave them the last time it answered (kept: ESPN is never asked to draw). */
      games: StatGame[];
      /** When ESPN gave them (ISO); "" = not asked yet. */
      asOf: string;
      /** The box on the page: natural size x `scale` (boards/fit.ts). */
      w: number;
      h: number;
      /** How much it is scaled; 0 until first sized. */
      scale: number;
    };
  }
}

export type StatsShape = TLShape<typeof STATS_TYPE>;

const gameValidator = T.object({
  id: T.string,
  date: T.string,
  home: T.boolean,
  opp: T.string,
  oppName: T.string,
  result: T.string,
  score: T.string,
  s: T.dict(T.string, T.string),
});

/**
 * GT-35: a player's last games as a small live table (one row per game and an Average row), instead of a StatMuse
 * screenshot. The numbers are kept in the shape (the day they were got is shown under the table); ⟳ asks ESPN
 * again. It sits on the page as a Bets widget does: select, move, drag a corner to scale it.
 */
export class StatsShapeUtil extends BaseBoxShapeUtil<StatsShape> {
  static override type = STATS_TYPE;
  static override props: RecordProps<StatsShape> = {
    espn: T.string,
    player: T.string,
    opp: T.string,
    last: T.number,
    stats: T.arrayOf(T.string),
    statmuse: T.string,
    games: T.arrayOf(gameValidator),
    asOf: T.string,
    w: T.number,
    h: T.number,
    scale: T.number,
  };

  override getDefaultProps(): StatsShape["props"] {
    return { espn: "", player: "", opp: "", last: 5, stats: ["MIN", "PTS", "REB", "AST"], statmuse: "", games: [], asOf: "", w: 520, h: 200, scale: 0 };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: StatsShape, info: TLResizeInfo<StatsShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) } };
  }
  override component(shape: StatsShape) {
    return (
      <WidgetBoundary kind="stats">
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <StatsWidget shape={shape} />
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: StatsShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
