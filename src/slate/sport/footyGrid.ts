// GT-165: where the football cards of a Combined Slate go (./FootyCard.tsx draws one). Pure; tested in footyGrid.test.ts.

/** The football cards stand three across (owner, 2026-12-31), whatever the NBA cards' columns. */
export const FOOTY_ACROSS = 3;
/** The smallest a football card is drawn: three across in two NBA columns is 0.605. Narrower (one NBA column): fewer across. */
export const SMALLEST = 0.6;

export interface FootyGrid {
  /** Cards side by side. */
  readonly across: number;
  /** A cell's width, its two border lines included; neighbours share one. */
  readonly cell: number;
  /** How much smaller than its own size a card is drawn to fit its cell. */
  readonly zoom: number;
  /** The width a card is laid out at, before `zoom`: a cell wider than footykit's card is filled. */
  readonly card: number;
}

/** `n` football cards, `own` px wide each by themselves, in a Slate `width` px wide. `nba`: under NBA cards (else a day with fewer matches than three fills the width). */
export function footyGrid(width: number, n: number, own: number, nba: boolean): FootyGrid {
  const fits = Math.max(1, Math.floor((width - 1) / (own * SMALLEST)));
  const across = Math.min(FOOTY_ACROSS, fits, nba ? FOOTY_ACROSS : Math.max(1, n));
  const cell = (width - 1) / across + 1;
  const zoom = Math.min(1, cell / own);
  return { across, cell, zoom, card: Math.max(own, cell) };
}
