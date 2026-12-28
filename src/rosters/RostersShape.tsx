import { Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { ExportStyles } from "../whiteboard/exportStyles";
import { retryableLazy } from "../widgets/lazyWidget";
import { WidgetBoundary } from "../widgets/WidgetBoundary";
import type { Kept } from "./rosters";

export const ROSTERS_TYPE = "rosters";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [ROSTERS_TYPE]: {
      /** The NBA game id. */
      game: string;
      /** The game's day (YYYY-MM-DD), its start (ms; 0 not known yet) and its teams ("NYK"; "" not known yet), from the
          schedule: kept here so a game that is over needs no schedule. */
      day: string;
      tip: number;
      away: string;
      home: string;
      /** The bigger version: full names, games, the reason of a status. */
      full: boolean;
      /** The lines as last drawn. From the game's start on, the widget is drawn from here and asks nothing. */
      kept: Kept | null;
      /** The box on the page: natural size x `scale` (boards/fit.ts). */
      w: number;
      h: number;
      /** How much it is scaled; 0 until first sized. */
      scale: number;
    };
  }
}

export type RostersShape = TLShape<typeof ROSTERS_TYPE>;

const rostersWidget = retryableLazy(() => import("./RostersWidget"));

const line = T.object({
  id: T.number,
  name: T.string,
  full: T.string,
  gp: T.number,
  min: T.number,
  status: T.literalEnum("", "out", "doubtful", "questionable", "probable", "maybe"),
  why: T.string,
  mine: T.boolean,
  note: T.string.optional(),
});

/**
 * GT-81: both teams of one game, most minutes first, with who is out: Hoop Rotations' rosters, ESPN's injury list and
 * the owner's own marks. It sits on the page as a Bets widget does; its box is as tall as its lines, until
 * he sizes it (GT-143: arrive.ts).
 */
export class RostersShapeUtil extends BaseBoxShapeUtil<RostersShape> {
  static override type = ROSTERS_TYPE;
  static override props: RecordProps<RostersShape> = {
    game: T.string,
    day: T.string,
    tip: T.number,
    away: T.string,
    home: T.string,
    full: T.boolean,
    kept: T.nullable(T.object({ at: T.number, late: T.boolean, away: T.arrayOf(line), home: T.arrayOf(line), hidden: T.arrayOf(T.number) })),
    w: T.number,
    h: T.number,
    scale: T.number,
  };

  override getDefaultProps(): RostersShape["props"] {
    return { game: "", day: "", tip: 0, away: "", home: "", full: false, kept: null, w: 340, h: 440, scale: 0 };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: RostersShape, info: TLResizeInfo<RostersShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    // GT-143: from now on the size is the owner's (arrive.ts)
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) }, meta: { ...shape.meta, auto: false, arriving: false } };
  }
  override component(shape: RostersShape) {
    const RostersWidget = rostersWidget.get();
    return (
      <WidgetBoundary kind="rosters" onRetry={() => rostersWidget.retry()}>
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <Suspense fallback={null}>
            <RostersWidget shape={shape} />
          </Suspense>
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: RostersShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
