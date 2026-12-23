import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useEditor, type Editor } from "tldraw";

import { betsDayFor } from "../bets/AddBets";
import { getKit, kitReady, subscribeKit } from "../slate/kit";
import { retrySlateData, useSlateData } from "../slate/SlateWidget";
import { SLATE_TIME_ZONE, slateDateLabel } from "../slate/today";
import { nickname } from "../rosters/rosters";
import "./widgets.css";
import "../bets/addLadder.css";

// GT-81, GT-92: which game a Rosters or a Play check widget is for: the NBA games of the page's day. A click on one (or
// ↑ ↓ and Enter) puts the widget on the page.

export interface PickedGame {
  /** The NBA's game id. */
  readonly game: string;
  readonly day: string;
  /** Its start (ms); 0 = no time yet. */
  readonly tip: number;
  /** The NBA's short names ("NYK"). */
  readonly away: string;
  readonly home: string;
}
const WIDTH = 300;
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: SLATE_TIME_ZONE, hour: "2-digit", minute: "2-digit" });

/** `tool`: the toolbar button's id (also the start of the test ids). `hint`: what a click does. */
export default function GamePicker({ tool, hint, close, insert }: { tool: string; hint: string; close: () => void; insert: (editor: Editor, game: PickedGame) => void }) {
  const editor = useEditor();
  /** The button, on the bar or in the ⋮ menu. */
  const BUTTON = `[data-testid="tools.${tool}"], [data-testid="tools.more.${tool}"]`;
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [lit, setLit] = useState(0);
  const [day] = useState(() => betsDayFor(editor));
  const kit = useSyncExternalStore(subscribeKit, getKit);
  useEffect(() => void kitReady(), []);
  const schedule = useSlateData(kit);
  const games = useMemo(() => (kit && schedule.status === "ready" ? kit.slateNight(schedule.data, day) : null), [kit, schedule, day]);

  useLayoutEffect(() => {
    const shown = [...document.querySelectorAll(BUTTON), document.querySelector(".gk-toolbar")].map((el) => el?.getBoundingClientRect()).find((r) => r && r.width > 0);
    const left = (shown ? shown.left + shown.width / 2 : window.innerWidth / 2) - WIDTH / 2;
    setPos({ left: Math.max(8, Math.min(left, window.innerWidth - WIDTH - 8)), top: shown ? shown.bottom + 6 : 60 });
  }, []);

  const pick = (i: number) => {
    const g = games?.[i];
    if (!g) return;
    close();
    insert(editor, { game: g.id, day, tip: g.start ?? 0, away: g.game.awayTeam.teamTricode, home: g.game.homeTeam.teamTricode });
  };
  const now = useRef({ games, lit, pick, close });
  now.current = { games, lit, pick, close };
  useEffect(() => {
    const press = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!box.current?.contains(t) && !t.closest?.(BUTTON)) now.current.close();
    };
    // The keys are the list's while it is open (before the whiteboard's own).
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const { games, lit, pick, close } = now.current;
      if (e.key === "Escape") close();
      else if (!games?.length) return;
      else if (e.key === "Enter") pick(lit);
      else if (e.key === "ArrowDown") setLit((lit + 1) % games.length);
      else if (e.key === "ArrowUp") setLit((lit + games.length - 1) % games.length);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("keydown", key, true);
    };
  }, []);
  useEffect(() => {
    // never returned (see AddLadder.tsx)
    void box.current?.querySelector("[data-lit]")?.scrollIntoView({ block: "nearest" });
  }, [lit]);

  if (!pos) return null;
  return (
    <div className="gw-picker gl-picker" role="menu" aria-label="Which game?" data-testid={`${tool}-picker`} data-state={games ? "ready" : schedule.status} ref={box} style={{ ...pos, width: WIDTH }}>
      <div className="gs-kinds-title">Which game? {slateDateLabel(day).replace(/, \d{4}$/, "")}</div>
      {!games && schedule.status !== "failed" && <div className="gw-empty">Getting the games…</div>}
      {!games && schedule.status === "failed" && (
        <div className="gl-note">
          The list of games did not load.
          <button type="button" data-testid={`${tool}-picker-retry`} onClick={() => kit && retrySlateData(kit)}>
            Try again
          </button>
        </div>
      )}
      {games?.length === 0 && <div className="gl-note">No NBA games on this day.</div>}
      {!!games?.length && (
        <>
          <div className="gw-list">
            {games.map((g, i) => (
              <button key={g.id} type="button" role="menuitem" className="gl-item" data-testid={`${tool}-pick`} data-game={g.id} data-lit={i === lit || undefined} onPointerEnter={() => setLit(i)} onClick={() => pick(i)}>
                <b>
                  {nickname(g.game.awayTeam.teamTricode)} @ {nickname(g.game.homeTeam.teamTricode)}
                </b>
                <span>{g.start === undefined ? "No time yet" : clock.format(g.start)}</span>
              </button>
            ))}
          </div>
          <div className="gs-kinds-hint">{hint}</div>
        </>
      )}
    </div>
  );
}
