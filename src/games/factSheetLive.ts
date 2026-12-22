import { useEffect, type RefObject } from "react";
import type { Editor } from "tldraw";

import type { Kept } from "../rosters/rosters";
import type { RostersShape } from "../rosters/RostersShape";
import type { DayOdds } from "../slate/calendarkit";
import type { ScheduleGameLike } from "./boardInfo";
import { factSheet, FACTS, restMarks, type TeamIn } from "./factSheet";

type Side = NonNullable<ScheduleGameLike["awayTeam"]> & { score?: number };
export type FinalGame = ScheduleGameLike & { status: string; awayTeam: Side; homeTeam: Side };

/** A Rosters widget that has not kept its lines yet is waited for this long, then the sheet is written without them. */
const ROSTER_MS = 30_000;

/** The rest chips the bar's card shows for a team (calendarkit's own markup, its src/slate/Fatigue.tsx). */
function restOf(card: HTMLElement | null, side: "away" | "home"): string[] {
  const el = card?.querySelector<HTMLElement>(`.ck-slate-row[data-side="${side}"] [data-testid="fatigue"]`);
  const off = el?.querySelector<HTMLElement>(".ck-fx-rest");
  return restMarks({ night: el?.dataset.night, stretch: el?.dataset.stretch, days: off?.dataset.days, side: off?.dataset.break });
}

/**
 * GT-87: writes the board's fact sheet the first time the board is open with its game over: once, never again. It waits
 * for the odds' answer, as the bar does. `game`: the game as the bar shows it now.
 */
export function useFactSheet(editor: Editor, card: RefObject<HTMLElement | null>, game: FinalGame | undefined, names: { away: string; home: string }, odds: DayOdds | undefined) {
  const over = game?.status === "final";
  useEffect(() => {
    const written = () => !!editor.getDocumentSettings().meta[FACTS];
    if (!over || !odds || editor.getIsReadonly() || written()) return;
    const rosters = () => editor.store.allRecords().filter((r): r is RostersShape => r.typeName === "shape" && r.type === "rosters" && r.props.game === game.gameId);
    const kept = () => rosters().flatMap((r): Kept[] => (r.props.kept ? [r.props.kept] : []));
    const line = odds.games[`${game.awayTeam.teamTricode}@${game.homeTeam.teamTricode}`];
    const team = (side: "away" | "home"): TeamIn => {
      const t = side === "away" ? game.awayTeam : game.homeTeam;
      return { tri: t.teamTricode ?? "", name: names[side], score: t.score ?? 0, rest: restOf(card.current, side), odds: line?.[side] ?? null };
    };
    const write = () => {
      if (written()) return;
      const sheet = factSheet(game.gameId, game.dateEt ?? "", Date.now(), team("away"), team("home"), kept());
      editor.updateDocumentSettings({ meta: { ...editor.getDocumentSettings().meta, [FACTS]: sheet as never } });
    };
    if (!rosters().length || kept().length) return write();
    let stop = () => {};
    const done = () => {
      stop();
      write();
    };
    const late = setTimeout(done, ROSTER_MS);
    const unlisten = editor.store.listen(() => kept().length && done(), { scope: "document" });
    stop = () => {
      clearTimeout(late);
      unlisten();
    };
    return stop;
  }, [editor, card, over, game, names.away, names.home, odds]);
}
