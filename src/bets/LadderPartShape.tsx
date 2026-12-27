import { Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { ExportStyles } from "../whiteboard/exportStyles";
import { retryableLazy } from "../widgets/lazyWidget";
import { WidgetBoundary } from "../widgets/WidgetBoundary";

export const LADDER_PART_TYPE = "ladder-part";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [LADDER_PART_TYPE]: {
      /** The ladder's id in bettracker. */
      ladder: string;
      /** The rung it shows, by the ids of its bets; none: what comes next (the games now, the picks planned, the bets skipped). */
      bets: string[];
      /** What the rung was called, for when it is gone. */
      name: string;
      /** The box on the page: natural size x `scale` (boards/fit.ts). */
      w: number;
      h: number;
      /** How much it is scaled; 0 until first sized. */
      scale: number;
    };
  }
}

export type LadderPartShape = TLShape<typeof LADDER_PART_TYPE>;

const partWidget = retryableLazy(() => import("./LadderPartWidget"));

/**
 * GT-138: a part of a ladder on its own board (src/games/rungPages.ts puts them there): one rung with its bets, their
 * notes and its games, or what comes next. It sits on the page as the Ladder widget does.
 */
export class LadderPartShapeUtil extends BaseBoxShapeUtil<LadderPartShape> {
  static override type = LADDER_PART_TYPE;
  static override props: RecordProps<LadderPartShape> = {
    ladder: T.string,
    bets: T.arrayOf(T.string),
    name: T.string,
    w: T.number,
    h: T.number,
    scale: T.number,
  };

  override getDefaultProps(): LadderPartShape["props"] {
    return { ladder: "", bets: [], name: "", w: 440, h: 160, scale: 0 };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: LadderPartShape, info: TLResizeInfo<LadderPartShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) } };
  }
  override component(shape: LadderPartShape) {
    const LadderPartWidget = partWidget.get();
    return (
      <WidgetBoundary kind="ladder" onRetry={() => partWidget.retry()}>
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <Suspense fallback={null}>
            <LadderPartWidget shape={shape} />
          </Suspense>
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: LadderPartShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
