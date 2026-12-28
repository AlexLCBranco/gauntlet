import { SCHEDULE_URL } from "../archive/archive";
import { boardInfoOf } from "./boardInfo";
import { addGameBoard, gameAddress, matchIdOf, readGameBoards, type GameBoard } from "./gameBoards";
import { loadSnap, matchInfo } from "./matchBoards";

type RawGame = { gameId: string; gameDateEst?: string; awayTeam?: { teamId?: number; teamTricode?: string }; homeTeam?: { teamId?: number; teamTricode?: string } };
type Raw = { leagueSchedule?: { gameDates?: { games?: RawGame[] }[] } };

/** What the game's board would be called, from the schedule (GT-145: a football match's, from footykit's data; null: not in it). */
export async function findGame(id: string): Promise<Omit<GameBoard, "made"> | null> {
  const match = matchIdOf(id);
  if (match) {
    const snap = await loadSnap();
    return snap && matchInfo(snap, match);
  }
  const res = await fetch(SCHEDULE_URL);
  if (!res.ok) return null;
  const raw = (await res.json()) as Raw;
  for (const d of raw.leagueSchedule?.gameDates ?? []) {
    const g = d.games?.find((x) => x.gameId === id);
    if (g) return boardInfoOf({ gameId: g.gameId, dateEt: g.gameDateEst?.slice(0, 10), awayTeam: g.awayTeam, homeTeam: g.homeTeam });
  }
  return null;
}

/** GT-138: opens a game's board in this tab, making it first if it has none: named from the schedule, else as bettracker
    writes the game ("Knicks @ Cavaliers"). */
export async function openGameById(id: string, name: string, day: string): Promise<void> {
  if (!readGameBoards()[id]) {
    const [away = "", home = ""] = name.split(" @ ");
    addGameBoard(id, (await findGame(id).catch(() => null)) ?? { away, home, day });
  }
  window.location.assign(gameAddress(id));
}
