import { BetsShapeUtil } from "../bets/BetsShape";
import { StatsShapeUtil } from "../stats/StatsShape";
import { BoardShapeUtil } from "../boards/BoardShape";
import { CardShapeUtil } from "../cards/CardShape";
import { FreeCardShapeUtil } from "../cards/FreeCardShape";
import { WebEmbedShapeUtil } from "../embed/WebEmbedShape";
import { MapShapeUtil } from "../maps/MapShape";
import { SlateShapeUtil } from "../slate/SlateShape";
import { SportSlateShapeUtil } from "../slate/sport/SportSlateShape";
import { shapeUtils as styleShapeUtils } from "../style/shapeUtils";

/** tldraw's shapes with our extra styles (`src/style/`), and Boardkit boards,
    Linkkit maps, calendarkit Slates and the Bets widget as whiteboard objects.
    The whiteboard and the "Saved boards" page (GT-32) draw with the same ones. */
export const shapeUtils = [...styleShapeUtils, BoardShapeUtil, CardShapeUtil, FreeCardShapeUtil, MapShapeUtil, SlateShapeUtil, SportSlateShapeUtil, BetsShapeUtil, StatsShapeUtil, WebEmbedShapeUtil];
