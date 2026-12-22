import { Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { Frozen } from "../archive/Frozen";
import { ExportStyles } from "../whiteboard/exportStyles";
import { retryableLazy } from "../widgets/lazyWidget";
import { WidgetBoundary } from "../widgets/WidgetBoundary";

export const LADDER_TYPE = "bets-ladder";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [LADDER_TYPE]: {
      /** The ladder's id in bettracker. */
      ladder: string;
      /** Its name when it was put here, for the messages shown when bettracker has no ladder to give. */
      name: string;
      /** The box on the page: natural size x `scale` (boards/fit.ts). */
      w: number;
      h: number;
      /** How much it is scaled; 0 until first sized. */
      scale: number;
    };
  }
}

export type LadderShape = TLShape<typeof LADDER_TYPE>;

/** The widget's code (and with it bettracker's betkit): loaded with the first Ladder widget a page shows. */
const ladderWidget = retryableLazy(() => import("./LadderWidget"));

/** The crash screen's "Try again" starts over, as the Bets widget's (BetsShape.tsx). */
function startOver() {
  ladderWidget.retry();
  void import("./betKit").then((m) => m.startBetKitAgain(), () => {});
}

/**
 * GT-79: one ladder from bettracker as bettracker draws it: how far it is, its rungs, what is next. It sits on the
 * page as a Bets widget does: select, move, drag a corner to scale it; its box follows its content. The shape stores
 * which ladder and the size, never the bets: those come from bettracker (LadderWidget.tsx). Read only.
 */
export class LadderShapeUtil extends BaseBoxShapeUtil<LadderShape> {
  static override type = LADDER_TYPE;
  static override props: RecordProps<LadderShape> = {
    ladder: T.string,
    name: T.string,
    w: T.number,
    h: T.number,
    scale: T.number,
  };

  override getDefaultProps(): LadderShape["props"] {
    return { ladder: "", name: "", w: 420, h: 160, scale: 0 };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: LadderShape, info: TLResizeInfo<LadderShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) } };
  }
  override component(shape: LadderShape) {
    const LadderWidget = ladderWidget.get();
    return (
      <WidgetBoundary kind="ladder" onRetry={startOver}>
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <Frozen shape={shape} />
          <Suspense fallback={null}>
            <LadderWidget shape={shape} />
          </Suspense>
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: LadderShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
