import { AngleShapeUtil } from "../angle/AngleShape";
import { BetsShapeUtil } from "../bets/BetsShape";
import { LadderShapeUtil } from "../bets/LadderShape";
import { LadderPartShapeUtil } from "../bets/LadderPartShape";
import { PlannedShapeUtil } from "../bets/PlannedShape";
import { InjuriesShapeUtil } from "../injuries/InjuriesShape";
import { LinesShapeUtil } from "../lines/LinesShape";
import { PlaysShapeUtil } from "../plays/PlaysShape";
import { RotationsShapeUtil } from "../rotations/RotationsShape";
import { RostersShapeUtil } from "../rosters/RostersShape";
import { StatsShapeUtil } from "../stats/StatsShape";
import { BoardShapeUtil } from "../boards/BoardShape";
import { CardShapeUtil } from "../cards/CardShape";
import { FreeCardShapeUtil } from "../cards/FreeCardShape";
import { WebEmbedShapeUtil } from "../embed/WebEmbedShape";
import { MapShapeUtil } from "../maps/MapShape";
import { SlateShapeUtil } from "../slate/SlateShape";
import { SportSlateShapeUtil } from "../slate/sport/SportSlateShape";
import { StandingsShapeUtil } from "../standings/StandingsShape";
import { TennisSlateShapeUtil } from "../slate/tennis/TennisSlateShape";
import { shapeUtils as styleShapeUtils } from "../style/shapeUtils";

/** tldraw's shapes with our extra styles (`src/style/`), and Boardkit boards,
    Linkkit maps, calendarkit Slates and the Bets, Ladder, Planned, Injuries, Rosters, Lines, Play check and Angle widgets as whiteboard objects.
    The whiteboard and the "Saved boards" page (GT-32) draw with the same ones. */
export const shapeUtils = [...styleShapeUtils, BoardShapeUtil, CardShapeUtil, FreeCardShapeUtil, MapShapeUtil, SlateShapeUtil, SportSlateShapeUtil, TennisSlateShapeUtil, StandingsShapeUtil, BetsShapeUtil, LadderShapeUtil, LadderPartShapeUtil, PlannedShapeUtil, InjuriesShapeUtil, RostersShapeUtil, LinesShapeUtil, PlaysShapeUtil, AngleShapeUtil, StatsShapeUtil, RotationsShapeUtil, WebEmbedShapeUtil];
