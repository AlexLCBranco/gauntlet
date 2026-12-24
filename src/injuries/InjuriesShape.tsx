import { Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { ExportStyles } from "../whiteboard/exportStyles";
import { retryableLazy } from "../widgets/lazyWidget";
import { WidgetBoundary } from "../widgets/WidgetBoundary";
import type { Line } from "./injuries";

export const INJURIES_TYPE = "injuries";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [INJURIES_TYPE]: {
      /** The day shown (YYYY-MM-DD); its ‹ › arrows change it. */
      date: string;
      /** Only the watched players: the small version. */
      watchedOnly: boolean;
      /** Each day's lines as last drawn: ESPN only tells who is hurt now, so a day that is over is drawn from here. */
      kept: Record<string, Line[]>;
      /** The box on the page: natural size x `scale` (boards/fit.ts). */
      w: number;
      h: number;
      /** How much it is scaled; 0 until first sized. */
      scale: number;
    };
  }
}

export type InjuriesShape = TLShape<typeof INJURIES_TYPE>;

/** How many days' lines one widget keeps. */
export const KEEP_DAYS = 7;

const injuriesWidget = retryableLazy(() => import("./InjuriesWidget"));

const line = T.object({
  id: T.string,
  team: T.string,
  name: T.string,
  full: T.string,
  status: T.literalEnum("out", "doubtful", "questionable", "probable", "maybe", "back", "none", "playing"),
  why: T.string,
  at: T.string,
  back: T.string,
  game: T.number,
  mine: T.literal(true).optional(),
  note: T.string.optional(),
});

/**
 * GT-80: who is out or doubtful for a day's NBA games, from ESPN's injury list, as a short live list. It sits on the
 * page as a Bets widget does: select, move, drag a corner to scale it; its box is as tall as its lines.
 */
export class InjuriesShapeUtil extends BaseBoxShapeUtil<InjuriesShape> {
  static override type = INJURIES_TYPE;
  static override props: RecordProps<InjuriesShape> = {
    date: T.string,
    watchedOnly: T.boolean,
    kept: T.dict(T.string, T.arrayOf(line)),
    w: T.number,
    h: T.number,
    scale: T.number,
  };

  override getDefaultProps(): InjuriesShape["props"] {
    return { date: "", watchedOnly: false, kept: {}, w: 400, h: 200, scale: 0 };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: InjuriesShape, info: TLResizeInfo<InjuriesShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) } };
  }
  override component(shape: InjuriesShape) {
    const InjuriesWidget = injuriesWidget.get();
    return (
      <WidgetBoundary kind="injuries" onRetry={() => injuriesWidget.retry()}>
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <Suspense fallback={null}>
            <InjuriesWidget shape={shape} />
          </Suspense>
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: InjuriesShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
