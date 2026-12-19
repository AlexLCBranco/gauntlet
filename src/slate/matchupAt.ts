// GT-69: the "@" between a game's two teams (an "N" on a neutral court) opens calendarkit's "Both schedules" page, as
// on calendarkit itself (its CK-62). calendarkit's Slate kit draws the "@" as plain text here and does not give out its
// own link (calendarkit CK-116 asks for it), so the whiteboard finds the "@" on the card and knows the page's address.

/** The "@" of an NBA card: the home row's cell (the away row's holds the "⋯"). */
export const MATCHUP_AT = ".ck-slate-card[data-game-id] .ck-slate-at:not(:empty):not(:has(button))";
export const MATCHUP_TIP = "Both schedules";

/** calendarkit's page with both teams' schedules, as its own "@" writes the address. */
export const matchupUrl = (gameId: string) => `/calendar/?view=matchup&game=${encodeURIComponent(gameId)}&layout=calendar`;

/** The "@" an event happened on and its game, or undefined. */
export function matchupAt(t: EventTarget | null): { el: HTMLElement; gameId: string } | undefined {
  const el = t instanceof Element ? t.closest<HTMLElement>(".ck-slate-at") : null;
  const gameId = el?.matches(MATCHUP_AT) && el.closest(".ck-slate-card")?.getAttribute("data-game-id");
  return el && gameId ? { el, gameId } : undefined;
}
