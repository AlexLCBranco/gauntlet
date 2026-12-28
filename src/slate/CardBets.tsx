import { useEffect, useMemo, type RefObject } from "react";
import { TEAM_BY_ID } from "calendarkit/src/data/teams";

import { askForSlate, useDay, watchBets } from "../bets/betsData";
import { betsByGame, betsOn, betUrl, plannedOn, startWords, wordsOf, type DayGameBets, type GameBet, type PlannedPick } from "../bets/gameBets";
import { BETS_PLANNED_URL, PLANNED_TIP } from "../bets/urls";
import type { CalendarData } from "./calendarkit";
import "./gameBets.css";

// GT-71: the owner's bets on a game, on its NBA card: how many, in its menu button (GT-76: a green box, "2⌄"),
// and one line per bet in the button's pop-up. The day's bets are the Bets widget's (../bets/betsData.ts): one request per
// day for the whole page, however many Slates, cards and Bets widgets show it.

/** A day's bets by game, and (GT-135) the picks planned for it. */
export interface DayOfBets {
  readonly bets: DayGameBets;
  readonly planned: readonly unknown[];
}
const NO_BETS: DayOfBets = { bets: new Map(), planned: [] };
const list = (v: unknown): readonly unknown[] => (Array.isArray(v) ? v : []);

/** The bets of a Slate's day by game. `off`: a Slate from a board file (its data is the file's) or with no NBA: nothing is asked. */
export function useGameBets(date: string, off: boolean): DayOfBets {
  const { answer, status } = useDay(off ? "" : date); // "": no day, never asked
  useEffect(() => {
    if (off) return;
    askForSlate(date);
    return watchBets();
  }, [date, off]);
  const day = off || status === "login" ? undefined : answer;
  return useMemo(() => (day && (day.cards.length || list(day.movedOn).length || list(day.planned).length) ? { bets: betsByGame(day.cards, list(day.movedOn)), planned: list(day.planned) } : NO_BETS), [day]);
}

const tricode = (t: { teamId?: number } | undefined) => (t?.teamId ? TEAM_BY_ID.get(t.teamId)?.tricode : undefined);
type Game = CalendarData["games"][number];
export const betsOfGame = ({ bets }: DayOfBets, g: Game | undefined): readonly GameBet[] => (g ? betsOn(bets, tricode(g.awayTeam), tricode(g.homeTeam), g.gameId) : []);
export const plannedOfGame = ({ planned }: DayOfBets, g: Game | undefined): readonly PlannedPick[] => (g && planned.length ? plannedOn(planned, `${tricode(g.awayTeam)} @ ${tricode(g.homeTeam)}`) : []);
/** GT-134: when another game starts, in words, for a leg on it. */
export const startIn = (data: CalendarData | undefined, date: string) => (gameId: string) => startWords(data?.games.find((g) => g.gameId === gameId)?.startTimeUtc, date);

/** Puts each game's number of bets, and "+1" for a planned pick (GT-135), on its menu button (an attribute: gameBets.css draws it), again when the kit draws its cards again. */
export function CardBetCounts({ root, data, date, off }: { root: RefObject<HTMLElement | null>; data: CalendarData | undefined; date: string; off: boolean }) {
  const bets = useGameBets(date, off);
  // not a layout effect: on a Slate drawn with everything already here, `root` is set only after those have run
  useEffect(() => {
    const el = root.current;
    if (!el || !data || bets === NO_BETS) return;
    const games = new Map(data.games.map((g) => [g.gameId, g]));
    const mark = () => {
      for (const b of el.querySelectorAll("[data-game-links]")) {
        const g = games.get(b.getAttribute("data-game-links")!);
        const n = betsOfGame(bets, g).length;
        const planned = plannedOfGame(bets, g).length;
        if (planned) b.setAttribute("data-gs-planned", `+${planned}`);
        else b.removeAttribute("data-gs-planned");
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
      for (const b of el.querySelectorAll("[data-gs-bets], [data-gs-planned]")) {
        b.removeAttribute("data-gs-bets");
        b.removeAttribute("data-gs-planned");
        b.removeAttribute("data-gs-bets-wide");
      }
    };
  }, [root, data, bets]);
  return null;
}

/** "Your bets" in a game's menu pop-up, the planned picks under them (GT-135); nothing for a game with neither. */
export function GameBetLines({ bets, data, gameId, date }: { bets: DayOfBets; data: CalendarData | undefined; gameId: string; date: string }) {
  const game = data?.games.find((g) => g.gameId === gameId);
  const planned = plannedOfGame(bets, game);
  const lines = betsOfGame(bets, game).map((b) => ({ b, words: wordsOf(b, startIn(data, date)) }));
  if (!lines.length && !planned.length) return null;
  return (
    <div className="gs-game-bets" data-testid="game-bets">
      <div className="gs-game-bets-title">Your bets</div>
      {lines.map(({ b, words }) => (
        <a key={b.key} className="gs-game-bet" data-testid="game-bet" data-rollover={b.rollover || undefined} href={betUrl(date, b)} target="_blank" rel="noopener" title={`${words.map((w) => w.text).join(" ")}\n${b.twice ? "You logged this bet twice: this is one of the two\n" : ""}Open this bet in bettracker`}>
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
          {b.twice && (
            <span className="gs-game-bet-tag gs-game-bet-twice" data-testid="game-bet-twice">
              ×2
            </span>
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
      {planned.map((p) => (
        <a key={p.id} className="gs-game-bet gs-game-planned" data-testid="game-planned" href={BETS_PLANNED_URL} target="_blank" rel="noopener" title={`${p.text}\n${PLANNED_TIP}`}>
          <span className="gs-game-bet-tag">Planned</span>
          <span className="gs-game-bet-text">{p.text}</span>
          <span className="gs-game-bet-odds">{p.odds}</span>
          {p.over && <span className="gs-game-bet-result">Not placed</span>}
        </a>
      ))}
    </div>
  );
}
