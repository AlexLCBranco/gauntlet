import { lazy, Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { ExportStyles } from "../../whiteboard/exportStyles";
import { WidgetBoundary } from "../../widgets/WidgetBoundary";
import { rememberSlateSize } from "../slateMemory";
import { footyKitReady } from "./footyKit";

export const SPORT_SLATE_TYPE = "sport-slate";

/** What a sport Slate shows: football only (GT-14), or football and NBA
    games together in start-time order (GT-21). */
export type SlateSports = "football" | "nba+football";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [SPORT_SLATE_TYPE]: {
      /** The Slate day shown (YYYY-MM-DD, São Paulo time, a day starting at
          05:00: ../today.ts slateDayOf): set when inserted, never changed by
          the clock. */
      date: string;
      /** Which games: see SlateSports. */
      sports: string;
      /** The box on the page: natural size x `scale` (boards/fit.ts). */
      w: number;
      h: number;
      /** How much the cards are scaled; 0 until first sized. */
      scale: number;
    };
  }
}

export type SportSlateShape = TLShape<typeof SPORT_SLATE_TYPE>;

/** footykit's code, loaded with the first sport Slate a page shows: its
    current Slate kit, else the pinned copy (footyKit.ts). */
const SportSlateWidget = lazy(async () => {
  await footyKitReady();
  return import("./SportSlateWidget");
});

/**
 * One day of football matches as footykit's Slate cards, a widget on the
 * whiteboard next to the NBA Slate (GT-14); as a Combined Slate (GT-21),
 * the day's NBA games too (calendarkit's cards), all in start-time order. It sits on the page as the NBA
 * Slate does: select, move, drag a corner to scale it, cards and all. The
 * shape stores its day and size, never the matches: those come from
 * footykit's data (SportSlateWidget.tsx).
 */
export class SportSlateShapeUtil extends BaseBoxShapeUtil<SportSlateShape> {
  static override type = SPORT_SLATE_TYPE;
  static override props: RecordProps<SportSlateShape> = {
    date: T.string,
    sports: T.string,
    w: T.number,
    h: T.number,
    scale: T.number,
  };

  override getDefaultProps(): SportSlateShape["props"] {
    return { date: "", sports: "football", w: 480, h: 140, scale: 0 };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: SportSlateShape, info: TLResizeInfo<SportSlateShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) } };
  }
  /** A resize by hand is the size the next Slate of this kind arrives at (../slateMemory.ts). */
  override onResizeEnd(_initial: SportSlateShape, current: SportSlateShape) {
    rememberSlateSize(current.props.sports, current.props.scale);
  }
  override component(shape: SportSlateShape) {
    return (
      <WidgetBoundary kind="slate">
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <Suspense fallback={null}>
            <SportSlateWidget shape={shape} />
          </Suspense>
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: SportSlateShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
