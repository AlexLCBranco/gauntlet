import { Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { ExportStyles } from "../whiteboard/exportStyles";
import { retryableLazy } from "../widgets/lazyWidget";
import { WidgetBoundary } from "../widgets/WidgetBoundary";

export const STANDINGS_TYPE = "standings";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [STANDINGS_TYPE]: {
      /** The day it is pinned to (YYYY-MM-DD); "" = the day of its page, or today on a page with none. */
      pin: string;
      /** The day of its page as last seen on the whiteboard ("" = none): a saved copy of the page is read by it. */
      day: string;
      /** The box on the page: always the shape of NATURAL (standings.ts), so its width says how much it is scaled. */
      w: number;
      h: number;
    };
  }
}

export type StandingsShape = TLShape<typeof STANDINGS_TYPE>;

/** The widget's code (and with it CalendarKit's table): loaded with the first one a page shows. */
const standingsWidget = retryableLazy(() => import("./StandingsWidget"));

/** GT-152: the NBA standings, West and East side by side, drawn by CalendarKit's own table. Only its days and its size are kept. */
export class StandingsShapeUtil extends BaseBoxShapeUtil<StandingsShape> {
  static override type = STANDINGS_TYPE;
  static override props: RecordProps<StandingsShape> = { pin: T.string, day: T.string, w: T.number, h: T.number };

  override getDefaultProps(): StandingsShape["props"] {
    return { pin: "", day: "", w: 1240, h: 656 };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: StandingsShape, info: TLResizeInfo<StandingsShape>) {
    return resizeBox(shape, info);
  }
  override component(shape: StandingsShape) {
    const StandingsWidget = standingsWidget.get();
    return (
      <WidgetBoundary kind="standings" onRetry={() => standingsWidget.retry()}>
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <Suspense fallback={null}>
            <StandingsWidget shape={shape} />
          </Suspense>
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: StandingsShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
