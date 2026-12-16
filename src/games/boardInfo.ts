import { TEAM_BY_ID } from "calendarkit/src/data/teams";

import type { GameBoard } from "./gameBoards";

// GT-60: what a game's board is called. The schedule feed's games carry only team ids and tricodes, so the names
// come from calendarkit's own team table (the names its cards show: "Knicks", "Wolves"). Loaded with the Slate
// widgets only: the main whiteboard's start reads nothing of it.

type TeamLike = { teamId?: number; teamName?: string; teamTricode?: string };
/** A game of calendarkit's schedule, as much of it as a board's name needs. */
export type ScheduleGameLike = { gameId: string; dateEt?: string; awayTeam?: TeamLike; homeTeam?: TeamLike };

const nameOf = (t: TeamLike | undefined) => (t?.teamId && TEAM_BY_ID.get(t.teamId)?.name) || t?.teamName || t?.teamTricode || "TBD";

/** What a game's board is called, from the schedule's game. */
export function boardInfoOf(g: ScheduleGameLike): Omit<GameBoard, "made" | "seeded"> {
  return { away: nameOf(g.awayTeam), home: nameOf(g.homeTeam), day: g.dateEt ?? "" };
}
