import { Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { ExportStyles } from "../whiteboard/exportStyles";
import { retryableLazy } from "../widgets/lazyWidget";
import { WidgetBoundary } from "../widgets/WidgetBoundary";
import type { AnglePick, Final, Held, Side, When } from "./angle";

export const ANGLE_TYPE = "angle";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [ANGLE_TYPE]: {
      /** The NBA game id, its teams as the board names them ("Knicks @ Cavaliers") and its day (YYYY-MM-DD). */
      game: string;
      name: string;
      day: string;
      /** The team he likes; "" = not picked yet. */
      side: "" | Side;
      reason: string;
      /** How sure he is, 1 to 5; 0 = not said. */
      sure: number;
      /** Each team's odds to win: typed here, and the last ones the game bar had; 0 = none. */
      typed: { away: number; home: number };
      bar: { away: number; home: number };
      /** The picks it put on bettracker's plan, oldest first, with what became of them. */
      picks: AnglePick[];
      /** GT-112: the card counts only if this player is out, or plays; missing: it always counts. */
      when?: When | undefined;
      /** GT-113: the final score once the game is over, and whether the reason held; missing: not yet. */
      final?: Final | undefined;
      held?: Held | undefined;
      /** The box on the page: natural size x `scale` (boards/fit.ts). */
      w: number;
      h: number;
      /** How much it is scaled; 0 until first sized. */
      scale: number;
    };
  }
}

export type AngleShape = TLShape<typeof ANGLE_TYPE>;

const angleWidget = retryableLazy(() => import("./AngleWidget"));

const odds = T.object({ away: T.number, home: T.number });
const placed = T.object({ id: T.string, text: T.string, odds: T.number, result: T.string, url: T.string });
const pick = T.object({
  id: T.string,
  bet: T.literalEnum("ML", "Edge"),
  choice: T.literalEnum("ML", "Edge", "Both"),
  text: T.string,
  odds: T.number,
  state: T.literalEnum("waiting", "placed", "skipped", "not-placed", "gone"),
  bets: T.arrayOf(placed),
});
const when = T.object({
  full: T.string,
  name: T.string,
  team: T.string,
  is: T.literalEnum("out", "plays"),
  saw: T.literalEnum("", "plays", "out", "doubtful", "questionable", "probable", "maybe"),
  tip: T.number,
});

/**
 * GT-111: why he likes a team, the four outcomes and which bet pays in each, and the buttons that put the bets on
 * bettracker's plan. On a game's board only. Its box is as tall as what it says.
 */
export class AngleShapeUtil extends BaseBoxShapeUtil<AngleShape> {
  static override type = ANGLE_TYPE;
  static override props: RecordProps<AngleShape> = {
    game: T.string,
    name: T.string,
    day: T.string,
    side: T.literalEnum("", "away", "home"),
    reason: T.string,
    sure: T.number,
    typed: odds,
    bar: odds,
    picks: T.arrayOf(pick),
    when: when.optional(),
    final: odds.optional(),
    held: T.object({ is: T.boolean.nullable(), told: T.arrayOf(T.string) }).optional(),
    w: T.number,
    h: T.number,
    scale: T.number,
  };

  override getDefaultProps(): AngleShape["props"] {
    return { game: "", name: "", day: "", side: "", reason: "", sure: 0, typed: { away: 0, home: 0 }, bar: { away: 0, home: 0 }, picks: [], w: 380, h: 270, scale: 0 };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: AngleShape, info: TLResizeInfo<AngleShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) } };
  }
  override component(shape: AngleShape) {
    const AngleWidget = angleWidget.get();
    return (
      <WidgetBoundary kind="angle" onRetry={() => angleWidget.retry()}>
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <Suspense fallback={null}>
            <AngleWidget shape={shape} />
          </Suspense>
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: AngleShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
