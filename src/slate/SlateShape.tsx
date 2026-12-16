import { lazy, Suspense } from "react";
import { ExportStyles } from "../whiteboard/exportStyles";
import { kitReady } from "./kit";
import { rememberSlateSize } from "./slateMemory";
import { BaseBoxShapeUtil, HTMLContainer, T, createShapePropsMigrationIds, createShapePropsMigrationSequence, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";
import { WidgetBoundary } from "../widgets/WidgetBoundary";
import { Frozen } from "../archive/Frozen";

export const SLATE_TYPE = "calendarkit-slate";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [SLATE_TYPE]: {
      /** The night shown (the NBA's date, YYYY-MM-DD): set when inserted,
          never changed by the clock (owner, 2026-10-31). */
      date: string;
      /** The box on the page: natural size x `scale` (boards/fit.ts). */
      w: number;
      h: number;
      /** How much the cards are scaled; 0 until first sized. */
      scale: number;
      /** The notes hidden (GT-7): the info-only cards of calendarkit's copy
          with notes hidden; shown (false, a new Slate's): the copy's cards with
          their note boxes. Always 2 columns, so notes growing a card never
          reflow the night under the drawings. Hiding never touches a note. */
      hideNotes: boolean;
      /** GT-24: every score hidden, and the games shown again while hidden (hideScores.tsx). */
      hideScores: boolean;
      shownScores: string[];
      /** GT-31: the box hugs the cards (true, a new Slate's). false: a Slate placed before GT-31, drawn with
          calendarkit's copy margin round its cards; its first sizing moves it by that margin, so its cards stay put. */
      snug: boolean;
      /** GT-34: the cards in 1, 2 or 3 columns (2, a new Slate's; on an NBA + Football Slate, per sport block: ../columns.ts). */
      cols: number;
      /** GT-34: where a last row that is not full sits: "left", "middle" or "right" (left, a new Slate's). */
      lastRow: string;
      /** GT-60: one game only (its id): page 1 of that game's board. "" (a Slate's as usual): the whole night. */
      onlyGame: string;
    };
  }
}

export type SlateShape = TLShape<typeof SLATE_TYPE>;

const versions = createShapePropsMigrationIds(SLATE_TYPE, { TwoColumns: 1, Scores: 2, Snug: 3, Columns: 4, OnlyGame: 5 });
/** GT-7: `cols` (columns chosen once at insert) goes, always 2 columns;
    `hideNotes` comes, notes shown. Saved Slates (and backups) switch to
    the new layout as they load. */
export const slateMigrations = createShapePropsMigrationSequence({
  sequence: [
    {
      id: versions.TwoColumns,
      up(props: Record<string, unknown>) {
        delete props.cols;
        props.hideNotes = false;
      },
      down(props: Record<string, unknown>) {
        delete props.hideNotes;
        props.cols = 2;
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
      // GT-31: Slates already on a board still have the margin's place round their cards (SlateWidget.tsx fit)
      id: versions.Snug,
      up(props: Record<string, unknown>) {
        props.snug = false;
      },
      down(props: Record<string, unknown>) {
        delete props.snug;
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
    {
      // GT-60: Slates already on a board show their whole night
      id: versions.OnlyGame,
      up(props: Record<string, unknown>) {
        props.onlyGame = "";
      },
      down(props: Record<string, unknown>) {
        delete props.onlyGame;
      },
    },
  ],
});

/** calendarkit's code, loaded with the first Slate widget a page shows. */
// GT-5: the widget waits for the kit (calendarkit's current Slate, else the pinned copy: kit.ts).
const SlateWidget = lazy(async () => {
  await kitReady();
  return import("./SlateWidget");
});

/**
 * One night of NBA games as calendarkit's Slate cards (game info + note
 * box), a widget on the whiteboard (owner, 2026-10-31, "Slate widget"
 * steps 1-5; this is step 2: static). It sits on the page as a board does:
 * select, move, drag a corner to scale it, cards and all; the cards are
 * real text, drawn on nothing (a tight grid since calendarkit v1.74, CK-7:
 * cards share a 1 px divider; the margin round them is the page's). The
 * shape stores its date and size, never the games: those come from the
 * live schedule (SlateWidget.tsx).
 */
export class SlateShapeUtil extends BaseBoxShapeUtil<SlateShape> {
  static override type = SLATE_TYPE;
  static override migrations = slateMigrations;
  static override props: RecordProps<SlateShape> = {
    date: T.string,
    w: T.number,
    h: T.number,
    scale: T.number,
    hideNotes: T.boolean,
    hideScores: T.boolean,
    shownScores: T.arrayOf(T.string),
    snug: T.boolean,
    cols: T.number,
    lastRow: T.string,
    onlyGame: T.string,
  };

  override getDefaultProps(): SlateShape["props"] {
    return { date: "", w: 480, h: 140, scale: 0, hideNotes: false, hideScores: false, shownScores: [], snug: true, cols: 2, lastRow: "left", onlyGame: "" };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: SlateShape, info: TLResizeInfo<SlateShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) } };
  }
  /** A resize by hand is the size the next NBA Slate arrives at (slateMemory.ts). */
  override onResizeEnd(_initial: SlateShape, current: SlateShape) {
    rememberSlateSize("nba", current.props.scale);
  }
  override component(shape: SlateShape) {
    return (
      <WidgetBoundary kind="slate">
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <Frozen shape={shape} />
          <Suspense fallback={null}>
            <SlateWidget shape={shape} />
          </Suspense>
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: SlateShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
