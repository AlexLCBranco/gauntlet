import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import type { Editor } from "tldraw";

import { BetLines, useMatchBets } from "../slate/CardBets";
import { ScoreCovers } from "../slate/hideScores";
import { useNoteScroll } from "../slate/noteScroll";
import { POP_SCALE_VAR } from "../slate/popScale";
import { loadFooty, useFootyData, watchFooty } from "../slate/sport/footyData";
import { useFootyPopups, useFootyPress } from "../slate/sport/footyHover";
import { getFootyKit, subscribeFootyKit, type FootyKit } from "../slate/sport/footyKit";
import { useFootyNotes } from "../slate/sport/footyNotes";
import "../slate/sport/sport.css";
import { SLATE_TIME_ZONE } from "../slate/today";
import { Pop } from "../widgets/Pop";
import { barGame, barNote } from "./barGame";
import { setGameScores } from "./gameBoards";
import { matchDay, matchInfo, matchLinks, matchOf } from "./matchBoards";
import { startWords } from "./nightLine";

// GT-145: a football match in the bar on top of its board: footykit's own card of that one match (its kit's
// SlateMatchCard, as the Football Slate draws it, with the same hover windows, links, note, odds and live score), only
// laid out wide by games.css. A card that changes in footykit changes here too.

type Props = { game: string; match: string; day: string; hideScore: boolean; editor: Editor };

export default function MatchBarCard(p: Props) {
  const kit = useSyncExternalStore(subscribeFootyKit, getFootyKit);
  useEffect(() => watchFooty(), []);
  return kit && <Card key={kit.kitKey} kit={kit} {...p} />;
}

/** What the card says of the match now. */
type Now = { over: boolean; home: number | null; away: number | null; homeOdds: number | null; awayOdds: number | null };
const NOTHING: Now = { over: false, home: null, away: null, homeOdds: null, awayOdds: null };
const numberIn = (el: Element | null | undefined) => {
  const n = parseFloat(el?.textContent?.trim() ?? "");
  return Number.isFinite(n) ? n : null;
};
/** Read off the card itself: it asks for the live score and the odds, and nothing is asked a second time. */
function readCard(root: Element): Now {
  const side = (s: "home" | "away", what: string) => numberIn(root.querySelector(`.fk-card-row[data-side="${s}"] ${what}`));
  return { over: !!root.querySelector(".fk-time.fk-ft"), home: side("home", ".fk-card-score"), away: side("away", ".fk-card-score"), homeOdds: side("home", ".fk-card-odds"), awayOdds: side("away", ".fk-card-odds") };
}

function Card({ kit, game, match, day, hideScore, editor }: Props & { kit: FootyKit }) {
  const root = useRef<HTMLDivElement>(null);
  const d = useFootyData(kit);
  const data = d.status === "ready" ? d.data : undefined;
  const m = data && matchOf(data.snap, match);
  const info = useMemo(() => (data ? matchInfo(data.snap, match) : null), [data, match]);
  // the day footykit has the match on now (one moved to another day), else the day the board was made with
  const date = m ? matchDay(m) : day;
  const tip = m && !m.tbd ? Date.parse(m.t) : 0;
  const notes = useMemo(() => kit.localNotesStore(), [kit]);
  useEffect(() => notes.listen?.(), [notes]);
  const press = useFootyPress();
  const notePress = useFootyNotes();
  useFootyPopups(root, editor, !!m);
  useNoteScroll(root);
  const shown = useMemo<string[]>(() => [], []);

  const [now, setNow] = useState(NOTHING);
  useEffect(() => {
    const el = root.current;
    if (!el || !m) return;
    const read = () => setNow((was) => (JSON.stringify(readCard(el)) === JSON.stringify(was) ? was : readCard(el)));
    read();
    const mo = new MutationObserver(read);
    mo.observe(el, { childList: true, subtree: true, characterData: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, [m]);
  // GT-89: for the widgets on the board
  useEffect(() => {
    if (m) barGame.set({ day: date, over: now.over, away: "", home: "", tip, odds: { away: now.awayOdds, home: now.homeOdds }, score: now.over && now.home !== null && now.away !== null ? { away: now.away, home: now.home } : null });
  }, [m, date, tip, now]);
  useEffect(() => {
    barNote.now = () => {
      const n = notes.get(match);
      return n[n.shown];
    };
  }, [notes, match]);

  const { SlateMatchCard } = kit;
  // made again only when what it shows changes, never by a pop-up opening
  const card = useMemo(
    () => (data && m ? <SlateMatchCard data={data} matchId={match} timeZone={SLATE_TIME_ZONE} teamLink={(id, on) => kit.teamCalendarUrl(id, on)} live notes={notes} width={kit.SLATE_CARD_WIDTH} /> : null),
    [kit, SlateMatchCard, data, m, match, notes],
  );
  const state = card ? "ready" : data ? "empty" : d.status;
  return (
    <>
      <div
        ref={root}
        className="gs-slate gs-sport-slate gs-bar-card gs-bar-match"
        data-testid="game-bar-card"
        data-state={state}
        data-date={date}
        data-scores={hideScore ? "hidden" : "shown"}
        data-kit-version={kit.kitVersion}
        style={{ [POP_SCALE_VAR]: "1" } as CSSProperties}
        {...press}
        onPointerDown={(e: ReactPointerEvent) => (notePress.onPointerDown(e), press.onPointerDown(e))}
        onMouseDownCapture={notePress.onMouseDownCapture}
        onPointerDownCapture={(e: ReactPointerEvent) => (notePress.onPointerDownCapture(e), press.onPointerDownCapture(e))}
      >
        {m && (
          <p className="gs-match-facts">
            <b data-testid="game-bar-competition">{data.snap.comps[m.c]?.name ?? ""}</b>
            <span data-testid="game-bar-kickoff">{tip ? `${tip <= Date.now() ? "Started" : "Starts"} at ${startWords({ startTimeUtc: m.t })}` : "No time yet"}</span>
          </p>
        )}
        {card}
        {state === "empty" && <p className="gs-bar-note">This match is not in FootyKit now.</p>}
        {state === "failed" && (
          <p className="gs-bar-note">
            The match did not load.{" "}
            <button type="button" data-testid="game-bar-retry" onClick={() => loadFooty(kit)}>
              Try again
            </button>
          </p>
        )}
        {(state === "idle" || state === "loading") && <p className="gs-bar-note">Loading the match…</p>}
        <ScoreCovers show={() => setGameScores(game, false)} root={root} hidden={hideScore} shown={shown} />
      </div>
      {info && <MatchBets editor={editor} date={date} names={info.names ?? []} />}
      {data && m && (
        <nav className="gs-bar-links" aria-label="This match on other sites">
          {matchLinks(data.snap, match).map((l) => (
            <a key={l.id} href={l.href} target="_blank" rel="noopener noreferrer" data-testid={`game-bar-${l.id}`}>
              {l.label} ↗
            </a>
          ))}
        </nav>
      )}
    </>
  );
}

/** A leg on another match: footykit's matches have no NBA id to look its start up by. */
const noStart = () => "";

/** "Your bets 2 +1": the owner's bets on this match (and picks planned on it), listed on a click. Nothing without any. */
function MatchBets({ editor, date, names }: { editor: Editor; date: string; names: readonly string[] }) {
  const { lines, planned } = useMatchBets(date, names);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  if (!lines.length && !planned.length) return null;
  return (
    <div className="gs-match-bets">
      <button ref={button} type="button" data-testid="game-bar-bets" aria-expanded={open} title="See your bets on this match" onPointerDown={(e) => e.stopPropagation()} onClick={() => setOpen(!open)}>
        Your bets {!!lines.length && <b>{lines.length}</b>}
        {!!planned.length && <small> +{planned.length} planned</small>}
      </button>
      {open && button.current && (
        <Pop editor={editor} button={button.current} close={() => setOpen(false)} label="Your bets on this match" testid="game-bar-bets-list">
          <BetLines bets={lines} planned={planned} start={noStart} date={date} />
        </Pop>
      )}
    </div>
  );
}
