import { lazy, Suspense } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, createShapePropsMigrationIds, createShapePropsMigrationSequence, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { ExportStyles } from "../../whiteboard/exportStyles";
import { WidgetBoundary } from "../../widgets/WidgetBoundary";
import { rememberSlateSize } from "../slateMemory";
import { footyKitReady } from "./footyKit";

export const SPORT_SLATE_TYPE = "sport-slate";

/** What a sport Slate shows: football only (GT-14), football and NBA
    games together in start-time order (GT-21), or "My Slate" (GT-33): only
    the football matches starred in footykit; GT-54: "NBA + My Slate", the Combined Slate with only those
    football matches. */
export type SlateSports = "football" | "nba+football" | "my-football" | "nba+my-football";
/** GT-54: the Slates that show only the football matches starred in footykit (its "My Slate"). */
export const isMine = (sports: string) => sports === "my-football" || sports === "nba+my-football";
/** The Slates that show the day's NBA games too (GT-21, GT-54). */
export const withNba = (sports: string) => sports === "nba+football" || sports === "nba+my-football";
/** GT-33: a new "My Slate" has its notes on show, as the NBA Slate (a few picked matches); every other sport Slate
    starts with them hidden (a whole day "would be way too big", owner 2026-12-08). */
export const notesHiddenAtFirst = (sports: string) => !isMine(sports);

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
      /** GT-24: the note boxes hidden (true, a new sport Slate's: with notes on show a whole day "would be way too
          big", owner 2026-12-08) or on show. Every card has a note box (NBA: GT-24; football: GT-29). Hiding never
          touches a note. */
      hideNotes: boolean;
      /** GT-24: every score hidden, and the games shown again while hidden (../hideScores.tsx). */
      hideScores: boolean;
      shownScores: string[];
      /** GT-34: the cards in 1, 2 or 3 columns (2, a new Slate's; on an NBA + Football Slate, per sport block: ../columns.ts). */
      cols: number;
      /** GT-34: where a last row that is not full sits: "left", "middle" or "right" (left, a new Slate's). */
      lastRow: string;
    };
  }
}

export type SportSlateShape = TLShape<typeof SPORT_SLATE_TYPE>;

const versions = createShapePropsMigrationIds(SPORT_SLATE_TYPE, { Notes: 1, Scores: 2, Columns: 3 });
/** GT-24: `hideNotes` comes; sport Slates already on a board keep their notes hidden, as they were drawn. */
export const sportSlateMigrations = createShapePropsMigrationSequence({
  sequence: [
    {
      id: versions.Notes,
      up(props: Record<string, unknown>) {
        props.hideNotes = true;
      },
      down(props: Record<string, unknown>) {
        delete props.hideNotes;
      },
    },
    {
      // GT-24: "Hide scores": Slates already on a board keep their scores on show
      id: versions.Scores,
      up(props: Record<string, unknown>) {
        props.hideScores = false;
        props.shownScores = [];
      },
      down(props: Record<string, unknown>) {
        delete props.hideScores;
        delete props.shownScores;
      },
    },
    {
      // GT-34: Slates already on a board keep their 2 columns, the last row from the left
      id: versions.Columns,
      up(props: Record<string, unknown>) {
        props.cols = 2;
        props.lastRow = "left";
      },
      down(props: Record<string, unknown>) {
        delete props.cols;
        delete props.lastRow;
      },
    },
  ],
});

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
  static override migrations = sportSlateMigrations;
  static override props: RecordProps<SportSlateShape> = {
    date: T.string,
    sports: T.string,
    w: T.number,
    h: T.number,
    scale: T.number,
    hideNotes: T.boolean,
    hideScores: T.boolean,
    shownScores: T.arrayOf(T.string),
    cols: T.number,
    lastRow: T.string,
  };

  override getDefaultProps(): SportSlateShape["props"] {
    return { date: "", sports: "football", w: 480, h: 140, scale: 0, hideNotes: true, hideScores: false, shownScores: [], cols: 2, lastRow: "left" };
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
