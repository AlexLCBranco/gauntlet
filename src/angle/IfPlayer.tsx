import { useEffect } from "react";
import type { Editor } from "tldraw";

import { useInjuries } from "../injuries/injuriesData";
import { foldName } from "../injuries/names";
import { useDayMarks } from "../rosters/marks";
import { askRoster, useRoster } from "../rosters/rosterData";
import { rosterKey, seasonOf, statusOf, triOfNickname } from "../rosters/rosters";
import { Pop } from "../widgets/Pop";
import type { Saw, When } from "./angle";

// GT-112: an Angle card that counts only if a player is out, or plays. His status is the one the Rosters and the
// Injuries widget show: the owner's mark of the day, else ESPN's list.

/** Follows the player while the card is on screen. `started`: only a list that has just come counts. */
export function WatchPlayer({ when, day, started, found }: { when: When; day: string; started: boolean; found: (saw: Saw) => void }) {
  const hurt = useInjuries();
  const marks = useDayMarks(day);
  // no list and no mark: not known, never "he plays"
  const known = started ? hurt.status === "ready" : !!hurt.answer || foldName(when.full) in marks;
  const saw: Saw = known ? statusOf(when, when.team, hurt.answer?.players ?? [], marks) || "plays" : "";
  useEffect(() => {
    if (saw && saw !== when.saw) found(saw);
  });
  return null;
}

type Choice = Pick<When, "full" | "name" | "team" | "is">;
const ANSWERS = [
  ["out", "is out"],
  ["plays", "plays"],
] as const;

/** "If…": both teams' players, each with "is out" and "plays". The rosters are asked for only when it opens. */
export function IfPop({ editor, button, game, teams, when, pick, close }: { editor: Editor; button: HTMLElement; game: string; teams: readonly [string, string]; when: When | undefined; pick: (to: Choice | undefined) => void; close: () => void }) {
  return (
    <Pop editor={editor} button={button} close={close} label="When does this card count?" testid="angle-if-menu">
      <p>This card counts only if…</p>
      <div className="gan-pick">
        {teams.map((t, i) => (
          <Team key={i} name={t} game={game} when={when} pick={pick} />
        ))}
      </div>
      {when && (
        <button type="button" data-testid="angle-if-none" onClick={() => pick(undefined)}>
          Remove the “if”: this card always counts
        </button>
      )}
    </Pop>
  );
}

function Team({ name, game, when, pick }: { name: string; game: string; when: When | undefined; pick: (to: Choice) => void }) {
  const team = triOfNickname(name);
  const key = rosterKey(seasonOf(game), team);
  const d = useRoster(key);
  const failed = !team || d.status === "failed";
  return (
    <div>
      <b>{name || "Not known yet"}</b>
      {d.answer?.players.map((p) => (
        <div key={p.id} className="gan-pick-row" data-testid="angle-if-player">
          <span title={p.full}>{p.name}</span>
          {ANSWERS.map(([is, text]) => (
            <button key={is} type="button" aria-pressed={when?.full === p.full && when.team === team && when.is === is} aria-label={`${p.full} ${text}`} onClick={() => pick({ full: p.full, name: p.name, team, is })}>
              {text}
            </button>
          ))}
        </div>
      ))}
      {!d.answer && <div className="gw-pop-note">{failed ? "The list of players did not load." : "Getting the players…"}</div>}
      {!d.answer && failed && team && (
        <button type="button" data-testid="angle-if-retry" disabled={!!d.waiting} onClick={() => askRoster(key)}>
          {d.waiting ? "Trying again in a few seconds…" : "Try again"}
        </button>
      )}
      {d.answer && !d.answer.players.length && <div className="gw-pop-note">No games played yet this season.</div>}
    </div>
  );
}
