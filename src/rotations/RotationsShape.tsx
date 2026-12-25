import { Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { ExportStyles } from "../whiteboard/exportStyles";
import { retryableLazy } from "../widgets/lazyWidget";
import { WidgetBoundary } from "../widgets/WidgetBoundary";
import { RANGES, VIEWS, type Choice } from "./rotations";

export const ROTATIONS_TYPE = "rotations";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [ROTATIONS_TYPE]: Choice & {
      /** The box on the page: natural size x `scale` (boards/fit.ts). */
      w: number;
      h: number;
      /** How much it is scaled; 0 until first sized. */
      scale: number;
    };
  }
}

export type RotationsShape = TLShape<typeof ROTATIONS_TYPE>;

/** The widget's code (and with it Hoop Rotations' kit): loaded with the first Rotations widget a page shows. */
const rotationsWidget = retryableLazy(() => import("./RotationsWidget"));

/**
 * GT-124: Hoop Rotations on the whiteboard, drawn by its own code: a player's rotation bars, one game's chart, or a
 * team's or player's usual first changes. The shape stores what it shows, never the numbers (RotationsWidget.tsx). It
 * sits on the page as a Bets widget does: select, move, drag a corner to scale it.
 */
export class RotationsShapeUtil extends BaseBoxShapeUtil<RotationsShape> {
  static override type = ROTATIONS_TYPE;
  static override props: RecordProps<RotationsShape> = {
    view: T.literalEnum(...VIEWS),
    player: T.number,
    team: T.string,
    game: T.string,
    name: T.string,
    range: T.literalEnum(...RANGES),
    w: T.number,
    h: T.number,
    scale: T.number,
  };

  override getDefaultProps(): RotationsShape["props"] {
    return { view: "player", player: 0, team: "", game: "", name: "", range: "10", w: 600, h: 300, scale: 0 };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: RotationsShape, info: TLResizeInfo<RotationsShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) } };
  }
  override component(shape: RotationsShape) {
    const RotationsWidget = rotationsWidget.get();
    return (
      <WidgetBoundary kind="rotations" onRetry={rotationsWidget.retry}>
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <Suspense fallback={null}>
            <RotationsWidget shape={shape} />
          </Suspense>
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: RotationsShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
