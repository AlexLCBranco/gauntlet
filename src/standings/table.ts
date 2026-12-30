// CalendarKit's own Standings page, from the pinned copy (package.json): its table, and the pop-ups that page opens from it.
// Its run-time kit (../slate/kit.ts) has the Slate only, so a new look of the Standings there comes with the next pin; the
// games and results are the live ones. Only StandingsWidget.tsx imports this, lazily.

export { default as StandingsView } from "calendarkit/src/components/Standings";
export { CELL_ATTR, CellGamesList } from "calendarkit/src/components/StandingsGames";
export { cellGames, leagueStandings, MOVE_DAYS, type CellGamesKey } from "calendarkit/src/data/standings";
export { hoopsjunkieLink, teamCalendarUrl, TeamLinkContext, useStreakPopup, useTooltip } from "calendarkit/src/slate";
export { useHoverPopup } from "calendarkit/src/slate/hoverPopup";
export { claimPopup, releasePopup } from "calendarkit/src/slate/popupGate";
