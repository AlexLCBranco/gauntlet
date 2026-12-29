import { BaseBoxShapeUtil, HTMLContainer, T, createShapePropsMigrationIds, createShapePropsMigrationSequence, resizeBox, type RecordProps, type TLResizeInfo, type TLShape } from "tldraw";

import { ExportStyles } from "../whiteboard/exportStyles";
import { WidgetBoundary } from "../widgets/WidgetBoundary";
import { STATS_KINDS, type OutPlayer, type StatGame, type StatsKind } from "./espn";
import { RESULT, type PlayerLine } from "./teamStats";
import { StatsWidget } from "./StatsWidget";

export const STATS_TYPE = "player-stats";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [STATS_TYPE]: {
      /** One player's games, a team's games, or a team's players. */
      kind: StatsKind;
      /** The team (ESPN's short name) for a team's games or players; "" for one player. */
      team: string;
      /** Only games these players missed; none = every game. */
      out: OutPlayer[];
      /** The players and their averages ("players" only), as ESPN gave them. */
      lines: PlayerLine[];
      /** The season the numbers are from ("2027" = 2026-27) when only one is counted; else "". */
      season: string;
      /** The player: ESPN's id and his name ("" for a team). */
      espn: string;
      player: string;
      /** ESPN's short name of the other team ("BOS"), or "" for any team. */
      opp: string;
      /** How many games: the last N; 0 = every game of the season. */
      last: number;
      /** The numbers shown, by ESPN's label (MIN, PTS, …; a team's games also "Result", OPP, DIFF: teamStats.ts), in
          this order. */
      stats: string[];
      /** StatMuse's page for the question when the paste gave one; "" = made from the question. */
      statmuse: string;
      /** The games, newest first, as ESPN gave them the last time it answered (kept: ESPN is never asked to draw). */
      games: StatGame[];
      /** When ESPN gave them (ISO); "" = not asked yet. */
      asOf: string;
      /** The box on the page: natural size x `scale` (boards/fit.ts). */
      w: number;
      h: number;
      /** How much it is scaled; 0 until first sized. */
      scale: number;
    };
  }
}

export type StatsShape = TLShape<typeof STATS_TYPE>;

const gameValidator = T.object({
  id: T.string,
  date: T.string,
  home: T.boolean,
  opp: T.string,
  oppName: T.string,
  result: T.string,
  score: T.string,
  s: T.dict(T.string, T.string),
});

const versions = createShapePropsMigrationIds(STATS_TYPE, { Teams: 1, Result: 2 });
/** Stats widgets already on a board (and in backups) are about one player, with nobody left out (1); a team's games
    always had the result, before it could be picked (2). */
export const statsMigrations = createShapePropsMigrationSequence({
  sequence: [
    {
      id: versions.Teams,
      up(props: Record<string, unknown>) {
        Object.assign(props, { kind: "player", team: "", out: [], lines: [], season: "" });
      },
      down(props: Record<string, unknown>) {
        for (const k of ["kind", "team", "out", "lines", "season"]) delete props[k];
      },
    },
    {
      id: versions.Result,
      up(props: Record<string, unknown>) {
        const stats = props.stats as string[];
        if (props.kind === "games" && !stats.includes(RESULT)) props.stats = [RESULT, ...stats];
      },
      down(props: Record<string, unknown>) {
        props.stats = (props.stats as string[]).filter((l) => ![RESULT, "OPP", "DIFF"].includes(l));
      },
    },
  ],
});

/**
 * GT-35: a player's last games as a small live table (one row per game and an Average row), instead of a StatMuse
 * screenshot. The numbers are kept in the shape (the day they were got is shown under the table); ⟳ asks ESPN
 * again. It sits on the page as a Bets widget does: select, move, drag a corner to scale it.
 */
export class StatsShapeUtil extends BaseBoxShapeUtil<StatsShape> {
  static override type = STATS_TYPE;
  static override migrations = statsMigrations;
  static override props: RecordProps<StatsShape> = {
    kind: T.literalEnum(...STATS_KINDS),
    team: T.string,
    out: T.arrayOf(T.object({ espn: T.string, name: T.string })),
    lines: T.arrayOf(T.object({ id: T.string, name: T.string, games: T.number, s: T.dict(T.string, T.string) })),
    season: T.string,
    espn: T.string,
    player: T.string,
    opp: T.string,
    last: T.number,
    stats: T.arrayOf(T.string),
    statmuse: T.string,
    games: T.arrayOf(gameValidator),
    asOf: T.string,
    w: T.number,
    h: T.number,
    scale: T.number,
  };

  override getDefaultProps(): StatsShape["props"] {
    return { kind: "player", team: "", out: [], lines: [], season: "", espn: "", player: "", opp: "", last: 5, stats: ["MIN", "PTS", "REB", "AST"], statmuse: "", games: [], asOf: "", w: 520, h: 200, scale: 0 };
  }
  override canEdit() {
    return false;
  }
  override isAspectRatioLocked() {
    return true;
  }
  override onResize(shape: StatsShape, info: TLResizeInfo<StatsShape>) {
    const next = resizeBox(shape, info);
    const from = info.initialShape.props;
    return { ...next, props: { ...next.props, scale: (from.scale || 1) * (next.props.w / from.w) } };
  }
  override component(shape: StatsShape) {
    return (
      <WidgetBoundary kind="stats">
        <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
          <ExportStyles shapeId={shape.id} />
          <StatsWidget shape={shape} />
        </HTMLContainer>
      </WidgetBoundary>
    );
  }
  override getIndicatorPath(shape: StatsShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, shape.props.h);
    return path;
  }
}
