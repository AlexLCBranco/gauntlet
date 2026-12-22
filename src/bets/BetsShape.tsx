import { Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, createShapePropsMigrationIds, createShapePropsMigrationSequence, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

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
      /** GT-77: one list of even rows ("rows") or bettracker's cards side by side ("cards"). */
      layout: BetsLayout;
      /** GT-89: only the bets on this game ("Knicks @ Cavaliers"), each with its notes; "" = every bet of the day. */
      only: string;
    };
  }
}

export type BetsShape = TLShape<typeof BETS_TYPE>;

/** GT-77: how the day's bets are drawn. */
export const BETS_LAYOUTS = ["rows", "cards"] as const;
export type BetsLayout = (typeof BETS_LAYOUTS)[number];

const versions = createShapePropsMigrationIds(BETS_TYPE, { Layout: 1, Rows: 2, Only: 3 });
/** Bets widgets already on a board (and in saved boards, backups): GT-53 gave them a layout (cards in a row or a
    column); GT-77: they all show as rows; GT-89: with every bet of their day, as before. */
export const betsMigrations = createShapePropsMigrationSequence({
  sequence: [
    {
      id: versions.Layout,
      up(props: Record<string, unknown>) {
        props.layout = "row";
      },
      down(props: Record<string, unknown>) {
        delete props.layout;
      },
    },
    {
      id: versions.Rows,
      up(props: Record<string, unknown>) {
        props.layout = "rows";
      },
      down(props: Record<string, unknown>) {
        props.layout = "row";
      },
    },
    {
      id: versions.Only,
      up(props: Record<string, unknown>) {
        props.only = "";
      },
      down(props: Record<string, unknown>) {
        delete props.only;
      },
    },
  ],
});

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
 * GT-27: one day's bets from bettracker as it draws them (GT-77: rows, or its cards), a widget on the whiteboard next to the Slates. It sits on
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
    layout: T.literalEnum(...BETS_LAYOUTS),
    only: T.string,
  };
  static override migrations = betsMigrations;

  override getDefaultProps(): BetsShape["props"] {
    return { date: "", w: 420, h: 120, scale: 0, layout: "rows", only: "" };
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
