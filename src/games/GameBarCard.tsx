import { useEffect, useMemo, useRef, useSyncExternalStore, type CSSProperties } from "react";
import type { Editor } from "tldraw";

import { useDay } from "../bets/betsData";
import { CardBetCounts } from "../slate/CardBets";
import { ScoreCovers } from "../slate/hideScores";
import { useNightCold, useSlateHover } from "../slate/hover";
import { getKit, subscribeKit, type Kit } from "../slate/kit";
import { matchupUrl } from "../slate/matchupAt";
import { useNoteScroll } from "../slate/noteScroll";
import { POP_SCALE_VAR } from "../slate/popScale";
import { copyCardWidth, retrySlateData, storesOf, useNightOdds, useSlateData, watch } from "../slate/SlateWidget";
import { slateDayOf, SLATE_TIME_ZONE } from "../slate/today";
import { barGame, barNote } from "./barGame";
import { boardInfoOf } from "./boardInfo";
import { useFactSheet } from "./factSheetLive";
import { putFirstRosters } from "./firstRosters";
import { setGameScores, type SeriesBox } from "./gameBoards";
import { selfChatUrl } from "./gameLinks";
import { GameSeries } from "./GameSeries";
import { PastBoards } from "./PastBoards";

// GT-72: the game in the bar on top of its board: calendarkit's own card of that one game (its kit's SlateCopy, as the
// Slate widget draws it, with the same hover pop-ups, links, notes, odds and bets), only laid out wide by games.css.
// A card that changes in calendarkit changes here too.

type Props = { game: string; day: string; hideScore: boolean; box?: SeriesBox; editor: Editor };

export default function GameBarCard(p: Props) {
  const kit = useSyncExternalStore(subscribeKit, getKit);
  useEffect(() => watch(), []);
  return kit && <Card key={kit.kitKey} kit={kit} {...p} />;
}

function Card({ kit, game, day, hideScore, box, editor }: Props & { kit: Kit }) {
  const root = useRef<HTMLDivElement>(null);
  const s = storesOf(kit);
  const d = useSlateData(kit);
  const data = d.status === "ready" ? d.data : undefined;
  // the day the schedule has the game on now (a game moved to another day), else the day the board was made with
  const date = data?.games.find((g) => g.gameId === game)?.dateEt ?? day;
  const games = useMemo(() => (data ? kit.slateGames(data, date).filter((g) => g.gameId === game) : null), [kit, data, date, game]);
  const odds = useNightOdds(kit, s, games, date);
  const cold = useNightCold(kit, date, games);
  const shown = useMemo<string[]>(() => [], []);
  const hover = useSlateHover(kit, editor, data, date, { hidden: hideScore, shown }, false, true);
  useNoteScroll(root);

  const { SlateCopy, TeamLinkContext } = kit;
  const g = games?.[0];
  const names = g ? boardInfoOf(g) : { away: "", home: "" };
  // the game as the bar shows it: a game just over is final before the schedule says so
  const now = useMemo(() => (games?.length ? kit.withFinals(games, odds)[0] : undefined), [kit, games, odds]);
  const [awayTri, homeTri] = [g?.awayTeam.teamTricode ?? "", g?.homeTeam.teamTricode ?? ""];
  // GT-89: for the widgets on the board
  const over = now?.status === "final";
  const line = odds?.games[`${awayTri}@${homeTri}`];
  const [awayOdds, homeOdds] = [line?.away ?? null, line?.home ?? null];
  const [awayScore, homeScore] = [now?.awayTeam.score ?? 0, now?.homeTeam.score ?? 0];
  const tip = g?.startTimeUtc ? Date.parse(g.startTimeUtc) : 0;
  useEffect(() => {
    if (data) barGame.set({ day: date, over, away: awayTri, home: homeTri, tip, odds: { away: awayOdds, home: homeOdds }, score: over ? { away: awayScore, home: homeScore } : null });
  }, [data, date, over, awayTri, homeTri, tip, awayOdds, homeOdds, awayScore, homeScore]);
  // GT-132: a board from before gets its rosters too, while the game is still to come
  const toCome = !!g && !over && (tip ? Date.now() < tip : date >= slateDayOf());
  useEffect(() => {
    if (toCome) putFirstRosters(editor, game, true);
  }, [editor, game, toCome]);
  useEffect(() => {
    barNote.now = () => {
      const n = s.notes.get(game);
      return n[n.shown];
    };
  }, [s, game]);
  useFactSheet(editor, root, now, names, odds);
  // GT-93: bettracker's day of the game (it runs until 5:00); the day's bets are asked by CardBetCounts below
  const bets = useDay(date);
  const selfChat = selfChatUrl({ day: g?.startTimeUtc ? slateDayOf(Date.parse(g.startTimeUtc)) : date, away: awayTri, home: homeTri }, (bets.status !== "login" && bets.answer?.cards) || []);
  const past = useMemo(() => ({ id: game, day: date, away: names.away, home: names.home, awayTri, homeTri }), [game, date, names.away, names.home, awayTri, homeTri]);
  // made again only when what it shows changes, never by a pop-up opening (as SlateWidget.tsx)
  const card = useMemo(
    () =>
      data && games?.length ? (
        <TeamLinkContext.Provider value={hover.teamLinks}>
          <SlateCopy data={data} games={games} cols={1} cardWidth={copyCardWidth(kit, data, games, false)} timeZone={SLATE_TIME_ZONE} notes={s.notes} editNotes odds={odds} gameLink={kit.hoopsjunkieLink} gameMenu cold={cold} />
        </TeamLinkContext.Provider>
      ) : null,
    [kit, s, SlateCopy, TeamLinkContext, data, games, odds, hover.teamLinks, cold],
  );
  const state = card ? "ready" : data ? "empty" : d.status;
  return (
    <>
    <div
      ref={root}
      className="gs-slate ck-root ck-slate-widget gs-bar-card"
      data-testid="game-bar-card"
      data-state={state}
      data-date={date}
      data-scores={hideScore ? "hidden" : "shown"}
      data-kit-version={kit.kitVersion}
      style={{ [POP_SCALE_VAR]: "1" } as CSSProperties}
      {...hover.handlers}
    >
      {card}
      {state === "empty" && <p className="gs-bar-note">This game is not in the NBA schedule now.</p>}
      {state === "failed" && (
        <p className="gs-bar-note">
          The NBA schedule did not load.{" "}
          <button type="button" data-testid="game-bar-retry" onClick={() => retrySlateData(kit)}>
            Try again
          </button>
        </p>
      )}
      {(state === "idle" || state === "loading") && <p className="gs-bar-note">Loading the game…</p>}
      <ScoreCovers show={() => setGameScores(game, false)} root={root} hidden={hideScore} shown={shown} />
      <CardBetCounts root={root} data={data} date={date} off={false} />
      {hover.node}
    </div>
    {data && g && <GameSeries kit={kit} editor={editor} data={data} g={now ?? g} tip={tip} hideScore={hideScore} box={box} />}
    {g && (
      <nav className="gs-bar-links" aria-label="CalendarKit pages, past boards and SelfChat">
        {([["away", g.awayTeam.teamId], ["home", g.homeTeam.teamId]] as const).map(
          ([side, id]) =>
            !!id && (
              <a key={side} href={kit.teamCalendarUrl(id, date)} target="_blank" rel="noopener" data-testid={`game-bar-${side}`}>
                {names[side]} calendar ↗
              </a>
            ),
        )}
        <a href={matchupUrl(game)} target="_blank" rel="noopener" data-testid="game-bar-both">
          Both schedules ↗
        </a>
        <PastBoards editor={editor} game={past} />
        {selfChat && (
          <a href={selfChat} target="_blank" rel="noopener" data-testid="game-bar-selfchat" title="Write about this game in SelfChat">
            SelfChat ↗
          </a>
        )}
      </nav>
    )}
    </>
  );
}
