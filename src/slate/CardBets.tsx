import { useEffect, useMemo, type RefObject } from "react";
import { TEAM_BY_ID } from "calendarkit/src/data/teams";

import { askForSlate, useDay, watchBets } from "../bets/betsData";
import { betsByGame, betsOn, betUrl, startWords, wordsOf, type DayGameBets, type GameBet } from "../bets/gameBets";
import type { CalendarData } from "./calendarkit";
import "./gameBets.css";

// GT-71: the owner's bets on a game, on its NBA card: how many, in its menu button (GT-76: a green box, "2⌄"),
// and one line per bet in the button's pop-up. The day's bets are the Bets widget's (../bets/betsData.ts): one request per
// day for the whole page, however many Slates, cards and Bets widgets show it.

const NO_BETS: DayGameBets = new Map();

/** The bets of a Slate's day by game. `off`: a Slate from a board file (its data is the file's) or with no NBA: nothing is asked. */
export function useGameBets(date: string, off: boolean): DayGameBets {
  const { answer, status } = useDay(off ? "" : date); // "": no day, never asked
  useEffect(() => {
    if (off) return;
    askForSlate(date);
    return watchBets();
  }, [date, off]);
  const day = off || status === "login" ? undefined : answer;
  return useMemo(() => (day?.cards.length || day?.movedOn?.length ? betsByGame(day.cards, Array.isArray(day.movedOn) ? day.movedOn : []) : NO_BETS), [day]);
}

const tricode = (t: { teamId?: number } | undefined) => (t?.teamId ? TEAM_BY_ID.get(t.teamId)?.tricode : undefined);
type Game = CalendarData["games"][number];
export const betsOfGame = (bets: DayGameBets, g: Game | undefined): readonly GameBet[] => (g ? betsOn(bets, tricode(g.awayTeam), tricode(g.homeTeam), g.gameId) : []);
/** GT-134: when another game starts, in words, for a leg on it. */
export const startIn = (data: CalendarData | undefined, date: string) => (gameId: string) => startWords(data?.games.find((g) => g.gameId === gameId)?.startTimeUtc, date);

/** Puts each game's number of bets on its menu button (an attribute: gameBets.css draws it), again when the kit draws its cards again. */
export function CardBetCounts({ root, data, date, off }: { root: RefObject<HTMLElement | null>; data: CalendarData | undefined; date: string; off: boolean }) {
  const bets = useGameBets(date, off);
  // not a layout effect: on a Slate drawn with everything already here, `root` is set only after those have run
  useEffect(() => {
    const el = root.current;
    if (!el || !data || !bets.size) return;
    const games = new Map(data.games.map((g) => [g.gameId, g]));
    const mark = () => {
      for (const b of el.querySelectorAll("[data-game-links]")) {
        const n = betsOfGame(bets, games.get(b.getAttribute("data-game-links")!)).length;
        if (n) b.setAttribute("data-gs-bets", String(n));
        else b.removeAttribute("data-gs-bets");
        b.toggleAttribute("data-gs-bets-wide", n > 9); // two digits
      }
    };
    mark();
    const mo = new MutationObserver(mark);
    mo.observe(el, { childList: true, subtree: true, attributeFilter: ["data-game-links"] });
    return () => {
      mo.disconnect();
      for (const b of el.querySelectorAll("[data-gs-bets]")) {
        b.removeAttribute("data-gs-bets");
        b.removeAttribute("data-gs-bets-wide");
      }
    };
  }, [root, data, bets]);
  return null;
}

/** "Your bets" in a game's menu pop-up; nothing for a game with none. */
export function GameBetLines({ bets, data, gameId, date }: { bets: DayGameBets; data: CalendarData | undefined; gameId: string; date: string }) {
  const list = betsOfGame(bets, data?.games.find((g) => g.gameId === gameId)).map((b) => ({ b, words: wordsOf(b, startIn(data, date)) }));
  if (!list.length) return null;
  return (
    <div className="gs-game-bets" data-testid="game-bets">
      <div className="gs-game-bets-title">Your bets</div>
      {list.map(({ b, words }) => (
        <a key={b.key} className="gs-game-bet" data-testid="game-bet" data-rollover={b.rollover || undefined} href={betUrl(date, b)} target="_blank" rel="noopener" title={`${words.map((w) => w.text).join(" ")}\nOpen this bet in bettracker`}>
          {b.rollover && (
            <span className="gs-game-bet-tag" data-testid="game-bet-rollover">
              Rollover
            </span>
          )}
          {b.legs && b.ladder && (
            <span className="gs-game-bet-tag" data-testid="game-bet-ladder">
              {b.ladder}
            </span>
          )}
          {b.legs ? (
            <span className="gs-game-bet-text gs-game-bet-legs">
              {words.map((w, i) => (
                <span key={i} data-testid="game-bet-leg" data-dim={w.dim || undefined}>
                  {w.text}
                </span>
              ))}
            </span>
          ) : (
            <span className="gs-game-bet-text">{b.text}</span>
          )}
          <span className="gs-game-bet-odds">{b.odds}</span>
          <span className="gs-game-bet-stake">{b.stake}</span>
          {b.result && (
            <span className="gs-game-bet-result" data-tone={b.tone}>
              {b.result}
            </span>
          )}
        </a>
      ))}
    </div>
  );
}
