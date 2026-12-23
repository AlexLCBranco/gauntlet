import { Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { ExportStyles } from "../whiteboard/exportStyles";
import { retryableLazy } from "../widgets/lazyWidget";
import { WidgetBoundary } from "../widgets/WidgetBoundary";
import type { PlayList, Stat } from "./plays";

export const PLAYS_TYPE = "play-check";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [PLAYS_TYPE]: {
      /** The NBA game id. */
      game: string;
      /** The game's day (YYYY-MM-DD), its start (ms; 0 not known yet) and its teams ("NYK"; "" not known yet), from the
          schedule. */
      day: string;
      tip: number;
      away: string;
      home: string;
      /** Who is looked at (ESPN's player id; "" nobody yet) and his full name. */
      player: string;
      name: string;
      /** "" = not picked yet. */
      stat: "" | Stat;
      /** What was read and marked, per player and stat ("3992:ast"): one looked at again has its marks. */
      lists: Record<string, PlayList>;
      /** The box on the page: natural size x `scale` (boards/fit.ts). */
      w: number;
      h: number;
      /** How much it is scaled; 0 until first sized. */
      scale: number;
    };
  }
}

export type PlaysShape = TLShape<typeof PLAYS_TYPE>;

const playsWidget = retryableLazy(() => import("./PlaysWidget"));

const line = T.object({
  id: T.string,
  q: T.number,
  clock: T.string,
  at: T.number,
  what: T.string,
  mark: T.literalEnum("", "good", "shaky"),
  gone: T.boolean,
});

/**
 * GT-92: every assist (or rebound, steal, block) of one player in one game, each to be marked Good or Shaky. The plays
 * are ESPN's; the lines and marks are kept here. Its box is as tall as its lines.
 */
export class PlaysShapeUtil extends BaseBoxShapeUtil<PlaysShape> {
  static override type = PLAYS_TYPE;
  static override props: RecordProps<PlaysShape> = {
    game: T.string,
    day: T.string,
    tip: T.number,
    away: T.string,
    home: T.string,
    player: T.string,
    name: T.string,
    stat: T.literalEnum("", "ast", "reb", "stl", "blk"),
    lists: T.dict(T.string, T.object({ read: T.number, final: T.boolean, box: T.number, lines: T.arrayOf(line) })),
    w: T.number,
    h: T.number,
    scale: T.number,
  };

  override getDefaultProps(): PlaysShape["props"] {
    return { game: "", day: "", tip: 0, away: "", home: "", player: "", name: "", stat: "", lists: {}, w: 460, h: 130, scale: 0 };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: PlaysShape, info: TLResizeInfo<PlaysShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) } };
  }
  override component(shape: PlaysShape) {
    const PlaysWidget = playsWidget.get();
    return (
      <WidgetBoundary kind="plays" onRetry={() => playsWidget.retry()}>
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <Suspense fallback={null}>
            <PlaysWidget shape={shape} />
          </Suspense>
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: PlaysShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
