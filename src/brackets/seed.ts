// GT-154: reads the schedule and works out a new bracket's teams. Loaded only when a bracket is added (AddBracket.ts).

import { liveBracket } from "calendarkit/src/data/cupLive";
import { leagueStandings } from "calendarkit/src/data/standings";

import { kitReady } from "../slate/kit";
import { slateDayOf } from "../slate/today";
import { tableBefore } from "../standings/standings";
import { footballCupList } from "./cups";
import { cupList, playoffsList, type BracketChoice, type BracketMark } from "./fill";

/** `day`: the board's; null on a free board (today). */
export async function seedBracket(choice: BracketChoice, day: string | null): Promise<BracketMark> {
  const { kind } = choice;
  if (kind === "football-cup") {
    const { readCup } = await import("./footyCups");
    return { kind, day: slateDayOf(), before: false, filled: footballCupList(await readCup(choice.comp)) };
  }
  const kit = await kitReady();
  const data = await kit.loadCalendarData();
  if (kind === "nba-cup") return { kind, day: slateDayOf(), before: false, filled: cupList(liveBracket(data)) };
  const { filled, places } = playoffsList(day ? tableBefore(data, day).standings : leagueStandings(data));
  return { kind, day: day ?? slateDayOf(), before: !!day, filled, places };
}
