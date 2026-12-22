import { Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, createShapePropsMigrationIds, createShapePropsMigrationSequence, resizeBox, type RecordProps, type TLResizeInfo, type TLShape, type TLShapeId } from "tldraw";

import { ExportStyles } from "../whiteboard/exportStyles";
import { retryableLazy } from "../widgets/lazyWidget";
import { WidgetBoundary } from "../widgets/WidgetBoundary";
import type { TypedLine } from "./lines";

export const LINES_TYPE = "lines";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [LINES_TYPE]: {
      /** The lines, in the order they were typed: all the widget has, so saves, backups and copies carry them. */
      lines: TypedLine[];
      /** GT-91: what it says on top ("Halftime lines"); "" = "Lines". */
      title: string;
      /** The box on the page: natural size x `scale` (boards/fit.ts). */
      w: number;
      h: number;
      /** How much it is scaled; 0 until first sized. */
      scale: number;
    };
  }
}

export type LinesShape = TLShape<typeof LINES_TYPE>;

const versions = createShapePropsMigrationIds(LINES_TYPE, { Title: 1 });
const linesMigrations = createShapePropsMigrationSequence({
  sequence: [
    {
      id: versions.Title,
      up(props: Record<string, unknown>) {
        props.title = "";
      },
      down(props: Record<string, unknown>) {
        delete props.title;
      },
    },
  ],
});

/** GT-91: the widgets just made whose first line opens for typing as soon as they are drawn. */
export const typeFirstLine = new Set<TLShapeId>();

const linesWidget = retryableLazy(() => import("./LinesWidget"));

/**
 * GT-88: a small list of lines typed by hand ("Cavs ML 1.80"), each with the time it was first typed and, under it, why
 * he cares. It sits on the page as an Injuries widget does: select, move, drag a corner to scale it.
 */
export class LinesShapeUtil extends BaseBoxShapeUtil<LinesShape> {
  static override type = LINES_TYPE;
  static override props: RecordProps<LinesShape> = {
    lines: T.arrayOf(T.object({ id: T.string, text: T.string, why: T.string, at: T.number })),
    title: T.string,
    w: T.number,
    h: T.number,
    scale: T.number,
  };

  static override migrations = linesMigrations;

  override getDefaultProps(): LinesShape["props"] {
    return { lines: [], title: "", w: 360, h: 90, scale: 0 };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: LinesShape, info: TLResizeInfo<LinesShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) } };
  }
  override component(shape: LinesShape) {
    const LinesWidget = linesWidget.get();
    return (
      <WidgetBoundary kind="lines" onRetry={() => linesWidget.retry()}>
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <Suspense fallback={null}>
            <LinesWidget shape={shape} />
          </Suspense>
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: LinesShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
