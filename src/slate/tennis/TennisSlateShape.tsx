import { Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { ExportStyles } from "../../whiteboard/exportStyles";
import { retryableLazy } from "../../widgets/lazyWidget";
import { WidgetBoundary } from "../../widgets/WidgetBoundary";

export const TENNIS_SLATE_TYPE = "tennis-slate";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [TENNIS_SLATE_TYPE]: {
      /** The day shown (YYYY-MM-DD, the day at the tournament): never changed by the clock. */
      date: string;
      /** TennisKit's ids of the tournaments ticked in "Tournaments"; none = all of them. */
      tournaments: string[];
      /** The box on the page: natural size x `scale`. */
      w: number;
      h: number;
      /** How much it is scaled; 0 until first sized. */
      scale: number;
      /** Every score hidden, and the matches shown again while hidden (../hideScores.tsx). */
      hideScores: boolean;
      shownScores: string[];
    };
  }
}

export type TennisSlateShape = TLShape<typeof TENNIS_SLATE_TYPE>;

/** The widget's code (and with it TennisKit's kit): loaded with the first Tennis Slate a page shows. */
const tennisWidget = retryableLazy(() => import("./TennisSlateWidget"));

/**
 * GT-156: every tennis match of a day, drawn by TennisKit's own code, live from TennisKit running on the owner's PC. It
 * sits on the page as the other Slates do. The shape stores its day, its tournaments and its size, never the matches.
 */
export class TennisSlateShapeUtil extends BaseBoxShapeUtil<TennisSlateShape> {
  static override type = TENNIS_SLATE_TYPE;
  static override props: RecordProps<TennisSlateShape> = {
    date: T.string,
    tournaments: T.arrayOf(T.string),
    w: T.number,
    h: T.number,
    scale: T.number,
    hideScores: T.boolean,
    shownScores: T.arrayOf(T.string),
  };

  override getDefaultProps(): TennisSlateShape["props"] {
    return { date: "", tournaments: [], w: 480, h: 140, scale: 0, hideScores: false, shownScores: [] };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: TennisSlateShape, info: TLResizeInfo<TennisSlateShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) } };
  }
  override component(shape: TennisSlateShape) {
    const TennisSlateWidget = tennisWidget.get();
    return (
      <WidgetBoundary kind="slate" onRetry={tennisWidget.retry}>
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <Suspense fallback={null}>
            <TennisSlateWidget shape={shape} />
          </Suspense>
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: TennisSlateShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
