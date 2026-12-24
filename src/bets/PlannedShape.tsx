import { Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, resizeBox, type JsonValue, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { ExportStyles } from "../whiteboard/exportStyles";
import { retryableLazy } from "../widgets/lazyWidget";
import { WidgetBoundary } from "../widgets/WidgetBoundary";

export const PLANNED_TYPE = "bets-planned";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [PLANNED_TYPE]: {
      /** The day shown (YYYY-MM-DD, bettracker's day); its ‹ › arrows change it. */
      date: string;
      /** Each day's lines as bettracker last gave them (its whole answer, checked when drawn: planned.ts): a day that is
          over, and a saved board, are drawn from here. */
      kept: Record<string, JsonValue>;
      /** The box on the page: natural size x `scale` (boards/fit.ts). */
      w: number;
      h: number;
      /** How much it is scaled; 0 until first sized. */
      scale: number;
    };
  }
}

export type PlannedShape = TLShape<typeof PLANNED_TYPE>;

/** The widget's code (and with it bettracker's betkit): loaded with the first Planned widget a page shows. */
const plannedWidget = retryableLazy(() => import("./PlannedWidget"));

/** The crash screen's "Try again" starts over, as the Bets widget's (BetsShape.tsx). */
function startOver() {
  plannedWidget.retry();
  void import("./betKit").then((m) => m.startBetKitAgain(), () => {});
}

/**
 * GT-105: a day's planned picks from bettracker, one line each: still to place (with "Place"), placed, skipped or not
 * placed. It sits on the page as a Bets widget does: select, move, drag a corner to scale it; its box follows its
 * content. The lines are kept in the shape, so board files and saved boards have them with no code of their own.
 */
export class PlannedShapeUtil extends BaseBoxShapeUtil<PlannedShape> {
  static override type = PLANNED_TYPE;
  static override props: RecordProps<PlannedShape> = {
    date: T.string,
    kept: T.dict(T.string, T.jsonValue),
    w: T.number,
    h: T.number,
    scale: T.number,
  };

  override getDefaultProps(): PlannedShape["props"] {
    return { date: "", kept: {}, w: 420, h: 120, scale: 0 };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: PlannedShape, info: TLResizeInfo<PlannedShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) } };
  }
  override component(shape: PlannedShape) {
    const PlannedWidget = plannedWidget.get();
    return (
      <WidgetBoundary kind="planned" onRetry={startOver}>
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <Suspense fallback={null}>
            <PlannedWidget shape={shape} />
          </Suspense>
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: PlannedShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
