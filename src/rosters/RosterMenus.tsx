import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { react, type Editor } from "tldraw";

import { InLayer } from "../slate/popLayer";
import { MAX_WITHOUT, missing, playerLinks, SEASONS, statmuseUrl, tickedFirst, type Season } from "./links";
import { nickname, STATUS_WORD, UNDER_MIN, type Line } from "./rosters";

// GT-82: the Rosters widget's small menus, in the layer above the whiteboard, beside the button that opened them.

/** A box under (or above) `button`; it goes away on a press anywhere else, Escape, and when the page moves under it. */
export function Pop({ editor, button, close, label, testid, children }: { editor: Editor; button: HTMLElement; close: () => void; label: string; testid: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const closeNow = useRef(close);
  closeNow.current = close;
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const place = () => {
      const b = button.getBoundingClientRect();
      const [w, h] = [el.offsetWidth, el.offsetHeight];
      const under = b.bottom + 4;
      el.style.left = `${Math.max(8, Math.min(b.left, document.documentElement.clientWidth - w - 8))}px`;
      el.style.top = `${Math.max(8, under + h > window.innerHeight - 8 ? b.top - h - 4 : under)}px`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [button]);
  useEffect(() => {
    const press = (e: PointerEvent) => {
      const t = e.target as Node;
      // the button that opened it closes it itself, on its click
      if (!box.current?.contains(t) && !button.contains(t)) closeNow.current();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      closeNow.current();
    };
    let first = true;
    const stop = react("roster menu goes when the page moves", () => {
      editor.getCamera();
      editor.getCurrentPageId();
      if (!first) closeNow.current();
      first = false;
    });
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("keydown", key, true);
    return () => {
      stop();
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("keydown", key, true);
    };
  }, [editor, button]);
  return (
    <InLayer>
      <div ref={box} className="gro-pop" role="menu" aria-label={label} data-testid={testid}>
        {children}
      </div>
    </InLayer>
  );
}

/** What a click on a player's name offers; `hide`: GT-83, takes him off the list (none: he can't be hidden here). */
export function PlayerMenu({ line, team, lines, close, hide }: { line: Line; team: string; lines: readonly Line[]; close: () => void; hide?: () => void }) {
  return (
    <>
      <p>{line.full}</p>
      {playerLinks(line, team, lines).map((l) => (
        <a key={l.id} role="menuitem" href={l.url} target="_blank" rel="noopener" data-testid={`rosters-link-${l.id}`} onClick={close}>
          {l.label} ↗
        </a>
      ))}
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
        <div className="gro-pop-note" data-testid="rosters-without-full">
          StatMuse builder takes {MAX_WITHOUT} names.
        </div>
      )}
      <div className="gro-pop-row" role="group" aria-label="Which season">
        {SEASONS.map((s) => (
          <button key={s.value} type="button" aria-pressed={season === s.value} data-testid={`rosters-without-${s.value.split(" ")[0]}`} onClick={() => setSeason(s.value)}>
            {s.label}
          </button>
        ))}
      </div>
      {chosen.length ? (
        <a className="gro-pop-go" href={statmuseUrl(nickname(team), chosen.map((l) => l.full), season)} target="_blank" rel="noopener" data-testid="rosters-without-go" onClick={close}>
          Go ↗
        </a>
      ) : (
        <div className="gro-pop-note">Tick a player first.</div>
      )}
    </>
  );
}

/** GT-83: the widget's own menu ("⋯"). `left`: how many players under 10 minutes a game still show. */
export function WidgetMenu({ left, hideUnder, close }: { left: number; hideUnder: () => void; close: () => void }) {
  return left ? (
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
}
