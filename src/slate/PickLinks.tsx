import { useMemo } from "react";

import { squaresOf, useLastFive, type Square } from "../bets/lastFive";
import { pickGroups, playerPicks, statSays, type PickGroup, type Teams } from "../bets/pickLinks";
import type { PickLine } from "../bets/picks";
import { usePlayers } from "../bets/players";

// GT-159: under a bet in a game's menu, the links made for it: the player's numbers, his rotations, the matchup.
// GT-160: and the player's last five games for that number, as small squares against the bet's line.
// GT-164: each square is a link to its game's page; a drag from one moves the widget (hover.tsx, CARRY).
// The pop-up is placed once, by its size when it opens, so the room of what is still to come is kept.

/** The game the menu is of. */
export interface OnGame {
  readonly teams: Teams;
  /** When it starts: his last five are the ones before it. */
  readonly start?: string;
  /** GT-164: the page of one of his games. */
  readonly page: (game: Square) => string;
}

export function PickLinks({ picks, game }: { picks: readonly string[]; game: OnGame }) {
  const named = useMemo(() => playerPicks(picks), [picks]);
  const players = usePlayers(named.length > 0);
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
          {g.player && <LastFive group={g} game={game} />}
        </div>
      ))}
      {players === "waiting" &&
        named.map((lines, n) => (
          <div key={n} className="gs-pick" data-testid="pick-waiting" aria-hidden="true">
            &nbsp;
            {lines.map((_, i) => (
              <Room key={i} />
            ))}
          </div>
        ))}
    </>
  );
}

/** The room of one line of squares. */
const Room = () => <div className="gs-five" aria-hidden="true" />;

function LastFive({ group, game }: { group: PickGroup; game: OnGame }) {
  const games = useLastFive(group.player?.espn, game.start);
  if (games === "waiting") return group.lines.map((_, i) => <Room key={i} />);
  return games && group.lines.map((l, i) => <Five key={i} line={l} squares={squaresOf(games, l)} page={game.page} />);
}

function Five({ line, squares, page }: { line: PickLine; squares: readonly Square[]; page: OnGame["page"] }) {
  if (!squares.length) return null;
  return (
    <div className="gs-five" data-testid="pick-five" title={line.part ? "Oldest game on the left. These are his full games, not only that part" : "Oldest game on the left. Green: enough for this bet. Red: not enough"}>
      <span className="gs-five-of">
        Last {squares.length} {statSays(line.stats)}
        {line.part ? ", full games" : line.side === "over" ? ` (needs ${line.needed}+)` : ` (needs ${line.needed} or less)`}
      </span>
      {squares.map((s) => (
        <a key={s.id} className="gs-five-square" data-testid="pick-square" data-won={s.won} data-gs-carry="" href={page(s)} target="_blank" rel="noopener" draggable={false} title={s.tip}>
          {s.got}
        </a>
      ))}
    </div>
  );
}
