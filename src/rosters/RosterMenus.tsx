import { useState } from "react";

import { WHY_TIP } from "./markItems";
import { MAX_WITHOUT, missing, playerLinks, SEASONS, statmuseUrl, tickedFirst, type Season } from "./links";
import { nickname, STATUS_WORD, UNDER_MIN, type Line } from "./rosters";

// GT-82: the Rosters widget's small menus, in the layer above the whiteboard, beside the button that opened them
// (../widgets/Pop.tsx).

/** What a click on a player's name offers; `hide`: GT-83, takes him off the list (none: he can't be hidden here);
    `why`: GT-119, opens "Why…" (none: he is not marked by hand). */
export function PlayerMenu({ line, team, lines, close, hide, why }: { line: Line; team: string; lines: readonly Line[]; close: () => void; hide?: () => void; why?: () => void }) {
  return (
    <>
      <p>{line.full}</p>
      {playerLinks(line, team, lines).map((l) => (
        <a key={l.id} role="menuitem" href={l.url} target="_blank" rel="noopener" data-testid={`rosters-link-${l.id}`} onClick={close}>
          {l.label} ↗
        </a>
      ))}
      {why && (
        <button type="button" role="menuitem" data-testid="rosters-why" title={WHY_TIP} onClick={why}>
          Why…
        </button>
      )}
      {hide && (
        <button
          type="button"
          role="menuitem"
          data-testid="rosters-hide"
          title={`Take ${line.name} off every ${nickname(team)} roster until you bring him back`}
          onClick={() => {
            hide();
            close();
          }}
        >
          Hide
        </button>
      )}
    </>
  );
}

/** "Stats without…": which of a team's missing players to leave out, and which season. */
export function WithoutMenu({ team, lines, close }: { team: string; lines: readonly Line[]; close: () => void }) {
  const [ticked, setTicked] = useState<readonly number[]>(() => tickedFirst(lines).map((l) => l.id));
  const [season, setSeason] = useState<Season>("this season");
  const [full, setFull] = useState(false);
  const players = missing(lines);
  const chosen = players.filter((l) => ticked.includes(l.id));
  const tick = (id: number) => {
    const on = ticked.includes(id);
    const refused = !on && chosen.length >= MAX_WITHOUT;
    setFull(refused);
    if (!refused) setTicked(on ? ticked.filter((x) => x !== id) : [...ticked, id]);
  };
  return (
    <>
      <p>{nickname(team)} stats without:</p>
      {players.map((l) => (
        <label key={l.id} data-testid="rosters-without-player">
          <input type="checkbox" checked={ticked.includes(l.id)} onChange={() => tick(l.id)} />
          {l.name}
          <small>{l.status && STATUS_WORD(l.status)}</small>
        </label>
      ))}
      {full && (
        <div className="gw-pop-note" data-testid="rosters-without-full">
          StatMuse builder takes {MAX_WITHOUT} names.
        </div>
      )}
      <div className="gw-pop-row" role="group" aria-label="Which season">
        {SEASONS.map((s) => (
          <button key={s.value} type="button" aria-pressed={season === s.value} data-testid={`rosters-without-${s.value.split(" ")[0]}`} onClick={() => setSeason(s.value)}>
            {s.label}
          </button>
        ))}
      </div>
      {chosen.length ? (
        <a className="gw-pop-go" href={statmuseUrl(nickname(team), chosen.map((l) => l.full), season)} target="_blank" rel="noopener" data-testid="rosters-without-go" onClick={close}>
          Go ↗
        </a>
      ) : (
        <div className="gw-pop-note">Tick a player first.</div>
      )}
    </>
  );
}

/** GT-83: the widget's own menu ("⋯"). `left`: how many players under 10 minutes a game still show; `mine`: GT-141, how
    many things in the widget were set by hand, and which. */
export function WidgetMenu({ left, hideUnder, mine, undoMine, close }: { left: number; hideUnder: () => void; mine: { total: number; text: string }; undoMine: () => void; close: () => void }) {
  const under = left ? (
    <button
      type="button"
      role="menuitem"
      data-testid="rosters-hide-under"
      title={`Hide everyone who plays less than ${UNDER_MIN} minutes a game, on both teams`}
      onClick={() => {
        hideUnder();
        close();
      }}
    >
      Hide under {UNDER_MIN} min
      <small>{left === 1 ? "1 player" : `${left} players`}</small>
    </button>
  ) : (
    <p data-testid="rosters-hide-none">Everyone under {UNDER_MIN} minutes a game is hidden.</p>
  );
  return (
    <>
      {under}
      {mine.total > 0 && (
        <button
          type="button"
          role="menuitem"
          data-testid="rosters-undo-mine"
          title={mine.text}
          onClick={() => {
            undoMine();
            close();
          }}
        >
          Undo my changes ({mine.total})
        </button>
      )}
    </>
  );
}
