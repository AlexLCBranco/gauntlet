import { useMemo } from "react";

import { namesPlayer, pickGroups, type Teams } from "../bets/pickLinks";
import { usePlayers } from "../bets/players";

// GT-159: under a bet in a game's menu, the links made for it: the player's numbers, his rotations, the matchup.

/** The game the menu is of. */
export interface OnGame {
  readonly teams: Teams;
}

export function PickLinks({ picks, game }: { picks: readonly string[]; game: OnGame }) {
  const players = usePlayers(useMemo(() => namesPlayer(picks), [picks]));
  const waiting = players === "waiting" && namesPlayer(picks);
  const groups = useMemo(() => pickGroups(picks, game.teams, Array.isArray(players) ? players : []), [picks, game, players]);
  return (
    <>
      {groups.map((g) => (
        <div key={g.key} className="gs-pick" data-testid="pick-links">
          {g.links.map((l) => (
            <a key={l.url} className="gs-pick-link" data-testid={`pick-${l.id}`} href={l.url} target="_blank" rel="noopener">
              {l.label} ↗
            </a>
          ))}
        </div>
      ))}
      {/* the pop-up is placed once, by its size when it opens: the room is kept until the players are here */}
      {waiting && <div className="gs-pick" data-testid="pick-waiting" aria-hidden="true">&nbsp;</div>}
    </>
  );
}
