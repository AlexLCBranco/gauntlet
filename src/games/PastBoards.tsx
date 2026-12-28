import { useEffect, useMemo, useRef, useState } from "react";
import type { Editor } from "tldraw";

import { dayLeft } from "../library/dayGone";
import { askRoster, useRoster } from "../rosters/rosterData";
import { nickname, rosterKey, seasonOf } from "../rosters/rosters";
import { Pop } from "../widgets/Pop";
import { gameAddress, gameListLine, shortDay } from "./gameBoards";
import { useGameBoards } from "./GameBoardList";
import { pastBoards, type ThisGame } from "./pastGames";

/**
 * GT-87: "Past boards" in a game board's bar: a click lists the earlier boards with the same teams. The two teams'
 * games come from Hoop Rotations (the Rosters widget's answer, asked only once the list is opened).
 */
export function PastBoards({ editor, game }: { editor: Editor; game: ThisGame }) {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <button ref={button} type="button" data-testid="past-boards" aria-expanded={open} title="Your earlier boards with these teams" onClick={() => setOpen(!open)}>
        Past boards
      </button>
      {open && button.current && (
        <Pop editor={editor} button={button.current} close={close} label="Past boards" testid="past-boards-list">
          <PastList game={game} />
        </Pop>
      )}
    </>
  );
}

function PastList({ game }: { game: ThisGame }) {
  const key = rosterKey(seasonOf(game.id), game.awayTri);
  const roster = useRoster(key);
  const all = useGameBoards();
  // GT-145: only the NBA's
  const boards = useMemo(() => all.filter((b) => !b.football), [all]);
  const played = roster.answer?.games;
  const past = useMemo(() => pastBoards(game, boards, played ?? []), [game, boards, played]);

  // the days with no game board: is that day's page in Saved boards?
  const days = past.between.filter((g) => !g.board).map((g) => g.day).join(" ");
  const [saved, setSaved] = useState<{ of: string; days: readonly string[] } | null>(null);
  useEffect(() => {
    let on = true;
    const list = days ? days.split(" ") : [];
    void Promise.all(list.map((d) => dayLeft(new Set(), d).catch(() => false))).then((there) => on && setSaved({ of: days, days: list.filter((_, i) => there[i]) }));
    return () => {
      on = false;
    };
  }, [days]);

  const failed = roster.status === "failed";
  if (!failed && ((!played && roster.status !== "ready") || saved?.of !== days)) return <p data-testid="past-boards-wait">Looking for past boards…</p>;
  const pages = saved?.days ?? [];
  const none = !past.away.length && !past.home.length && !past.between.some((g) => g.board || pages.includes(g.day));
  const group = (side: "away" | "home") =>
    past[side].length > 0 && (
      <section data-testid={`past-${side}`}>
        <p>Other games of the {nickname(side === "away" ? game.awayTri : game.homeTri)}</p>
        {past[side].map((b) => (
          <a key={b.id} href={gameAddress(b.id)} data-game={b.id}>
            {gameListLine(b)}
          </a>
        ))}
      </section>
    );
  return (
    <div className="gs-past">
      {none && !failed && <div data-testid="past-boards-none">No past boards yet.</div>}
      {past.between.length > 0 && (
        <section data-testid="past-between">
          <p>These two teams this season</p>
          {past.between.map((g) =>
            g.board ? (
              <a key={g.id} href={gameAddress(g.id)} data-game={g.id}>
                {gameListLine(g.board)}
              </a>
            ) : pages.includes(g.day) ? (
              // the whiteboard's day link: that day's page there, or in Saved boards once it has left the whiteboard
              <a key={g.id} href={`/?date=${g.day}`} data-day={g.day} title="No board of this game. This opens your page of that day.">
                {shortDay(g.day)} · that day's page
              </a>
            ) : (
              <span key={g.id} data-day={g.day}>
                {shortDay(g.day)} · no board
              </span>
            ),
          )}
        </section>
      )}
      {group("away")}
      {group("home")}
      {failed && (
        <div className="gs-past-trouble" data-testid="past-boards-trouble">
          Hoop Rotations did not answer. Games without a board may be missing here.
          <button type="button" disabled={roster.waiting} onClick={() => askRoster(key)}>
            {roster.waiting ? "Trying again in a few seconds…" : "Try again"}
          </button>
        </div>
      )}
    </div>
  );
}
