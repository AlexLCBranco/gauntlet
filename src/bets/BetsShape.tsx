import { Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { Frozen } from "../archive/Frozen";
import { ExportStyles } from "../whiteboard/exportStyles";
import { retryableLazy } from "../widgets/lazyWidget";
import { WidgetBoundary } from "../widgets/WidgetBoundary";

export const BETS_TYPE = "bets-day";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [BETS_TYPE]: {
      /** The day shown (YYYY-MM-DD, bettracker's day): set when inserted, never changed by the clock; its ‹ › arrows change it (GT-38). */
      date: string;
      /** The box on the page: natural size x `scale` (boards/fit.ts). */
      w: number;
      h: number;
      /** How much the cards are scaled; 0 until first sized. */
      scale: number;
    };
  }
}

export type BetsShape = TLShape<typeof BETS_TYPE>;

/** The widget's code (and with it bettracker's betkit and the day's bets): loaded with the first Bets widget a page
    shows; loaded again by "Try again" when that failed (GT-36). */
const betsWidget = retryableLazy(() => import("./BetsWidget"));

/** GT-36: the crash screen's "Try again" starts over: the widget's code (when it did not load), bettracker's kit,
    then (the widget drawn again) the day. */
function startOver() {
  betsWidget.retry();
  void import("./betKit").then((m) => m.startBetKitAgain(), () => {});
}

/**
 * GT-27: one day's bets from bettracker as its own cards, a widget on the whiteboard next to the Slates. It sits on
 * the page as a Slate does: select, move, drag a corner to scale it, cards and all, and its box follows its content.
 * The shape stores its day and size, never the bets: those come from bettracker (BetsWidget.tsx). Read only.
 */
export class BetsShapeUtil extends BaseBoxShapeUtil<BetsShape> {
  static override type = BETS_TYPE;
  static override props: RecordProps<BetsShape> = {
    date: T.string,
    w: T.number,
    h: T.number,
    scale: T.number,
  };

  override getDefaultProps(): BetsShape["props"] {
    return { date: "", w: 420, h: 120, scale: 0 };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: BetsShape, info: TLResizeInfo<BetsShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) } };
  }
  override component(shape: BetsShape) {
    const BetsWidget = betsWidget.get();
    return (
      <WidgetBoundary kind="bets" onRetry={startOver}>
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <Frozen shape={shape} />
          <Suspense fallback={null}>
            <BetsWidget shape={shape} />
          </Suspense>
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: BetsShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
