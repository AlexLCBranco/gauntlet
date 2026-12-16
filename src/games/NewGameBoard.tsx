import { useEffect, useState } from "react";

import { SCHEDULE_URL } from "../archive/archive";
import { boardInfoOf } from "./boardInfo";
import { addGameBoard, gameLabel, type GameBoard } from "./gameBoards";
import "./games.css";

// GT-61: a link to a game that has no board (a stray link, or a board that was deleted) opens this small page, not
// the board: nothing is made until the owner clicks, so a stray link never leaves an empty board behind.

type RawGame = { gameId: string; gameDateEst?: string; awayTeam?: { teamId?: number; teamTricode?: string }; homeTeam?: { teamId?: number; teamTricode?: string } };
type Raw = { leagueSchedule?: { gameDates?: { games?: RawGame[] }[] } };

/** What the game's board would be called, from the schedule (null: not in it). */
async function findGame(id: string): Promise<Omit<GameBoard, "made" | "seeded"> | null> {
  const res = await fetch(SCHEDULE_URL);
  if (!res.ok) return null;
  const raw = (await res.json()) as Raw;
  for (const d of raw.leagueSchedule?.gameDates ?? []) {
    const g = d.games?.find((x) => x.gameId === id);
    if (g) return boardInfoOf({ gameId: g.gameId, dateEt: g.gameDateEst?.slice(0, 10), awayTeam: g.awayTeam, homeTeam: g.homeTeam });
  }
  return null;
}

export default function NewGameBoard({ game }: { game: string }) {
  const [info, setInfo] = useState<Omit<GameBoard, "made" | "seeded"> | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    findGame(game).then(
      (g) => live && setInfo(g),
      () => live && setInfo(null),
    );
    return () => {
      live = false;
    };
  }, [game]);
  useEffect(() => {
    document.title = info ? `Gauntlet · ${gameLabel(info)}` : "Gauntlet · Game board";
  }, [info]);

  const make = () => {
    addGameBoard(game, info ?? { away: "", home: "", day: "" });
    location.reload();
  };

  return (
    <main className="gs-new-board" data-testid="new-game-board" data-game={game}>
      <a href="/" data-testid="new-game-board-back">
        ‹ Back to whiteboard
      </a>
      {info === undefined ? (
        <p>Looking up this game…</p>
      ) : (
        <>
          <p data-testid="new-game-board-text">{info ? `${gameLabel(info)} has no board yet.` : "This game has no board yet."}</p>
          <button type="button" data-testid="new-game-board-make" onClick={make}>
            {info ? `Make a board for ${info.away} @ ${info.home}` : "Make a board for this game"}
          </button>
        </>
      )}
    </main>
  );
}
