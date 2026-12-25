// Third-party code: icons copied from Excalidraw (MIT License, Copyright
// (c) 2020 Excalidraw), most of them Tabler Icons (MIT License, Copyright
// (c) 2020-2026 Paweł Kuna). Full licence texts: THIRD_PARTY_LICENSES at
// the repo root.

import type { ReactElement, SVGProps } from "react";

// The toolbar's icons, copied from Excalidraw's own
// (packages/excalidraw/components/icons.tsx, commit 1d4dc2c), each with
// its own stroke width as there. Board, Map, Slate and Markup have none in
// Excalidraw: drawn here in the same style (20-unit box, 1.25 stroke).

type Opts = SVGProps<SVGSVGElement> & { width: number; height: number };

const icon = (d: ReactElement, { width, height, ...rest }: Opts) => (
  <svg aria-hidden="true" focusable="false" role="img" viewBox={`0 0 ${width} ${height}`} {...rest}>
    {d}
  </svg>
);

const tabler: Opts = { width: 24, height: 24, fill: "none", strokeWidth: 2, stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" };
const modifiedTabler: Opts = { width: 20, height: 20, fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" };

const select = icon(
  <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    <path d="M6 6l4.153 11.793a0.365 .365 0 0 0 .331 .207a0.366 .366 0 0 0 .332 -.207l2.184 -4.793l4.787 -1.994a0.355 .355 0 0 0 .213 -.323a0.355 .355 0 0 0 -.213 -.323l-11.787 -4.36z" />
    <path d="M13.5 13.5l4.5 4.5" />
  </g>,
  { fill: "none", width: 22, height: 22, strokeWidth: 1.25 },
);

const lasso = icon(
  <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}>
    <path d="M4.028 13.252c-.657 -.972 -1.028 -2.078 -1.028 -3.252c0 -3.866 4.03 -7 9 -7s9 3.134 9 7s-4.03 7 -9 7c-1.913 0 -3.686 -.464 -5.144 -1.255" />
    <path d="M5 15m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" />
    <path d="M5 17c0 1.42 .316 2.805 1 4" />
  </g>,
  { fill: "none", width: 22, height: 22, strokeWidth: 1.25 },
);

const rectangle = icon(
  <g strokeWidth="1.5">
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    <rect x="4" y="4" width="16" height="16" rx="2" />
  </g>,
  tabler,
);

const arrow = icon(
  <g strokeWidth="1.5">
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    <line x1="5" y1="12" x2="19" y2="12" />
    <line x1="15" y1="16" x2="19" y2="12" />
    <line x1="15" y1="8" x2="19" y2="12" />
  </g>,
  tabler,
);

const line = icon(<path d="M4.167 10h11.666" strokeWidth="1.5" />, modifiedTabler);

const draw = icon(
  <g strokeWidth="1.25">
    <path clipRule="evenodd" d="m7.643 15.69 7.774-7.773a2.357 2.357 0 1 0-3.334-3.334L4.31 12.357a3.333 3.333 0 0 0-.977 2.357v1.953h1.953c.884 0 1.732-.352 2.357-.977Z" />
    <path d="m11.25 5.417 3.333 3.333" />
  </g>,
  modifiedTabler,
);

const text = icon(
  <g strokeWidth="1.5">
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    <line x1="4" y1="20" x2="7" y2="20" />
    <line x1="14" y1="20" x2="21" y2="20" />
    <line x1="6.9" y1="15" x2="13.8" y2="15" />
    <line x1="10.2" y1="6.3" x2="16" y2="20" />
    <polyline points="5 20 11 4 13 4 20 20" />
  </g>,
  tabler,
);

const image = icon(
  <g strokeWidth="1.25">
    <path d="M12.5 6.667h.01" />
    <path d="M4.91 2.625h10.18a2.284 2.284 0 0 1 2.285 2.284v10.182a2.284 2.284 0 0 1-2.284 2.284H4.909a2.284 2.284 0 0 1-2.284-2.284V4.909a2.284 2.284 0 0 1 2.284-2.284Z" />
    <path d="m3.333 12.5 3.334-3.333c.773-.745 1.726-.745 2.5 0l4.166 4.166" />
    <path d="m11.667 11.667.833-.834c.774-.744 1.726-.744 2.5 0l1.667 1.667" />
  </g>,
  modifiedTabler,
);

const embed = icon(
  <g strokeWidth="1.5">
    <polyline points="12 16 18 10 12 4" />
    <polyline points="8 4 2 10 8 16" />
  </g>,
  modifiedTabler,
);

/** tabler-icons: dots-vertical, Excalidraw's "More tools" (DotsIcon). */
export const dotsIcon = icon(
  <g strokeWidth="1.5">
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    <circle cx="12" cy="12" r="1" />
    <circle cx="12" cy="19" r="1" />
    <circle cx="12" cy="5" r="1" />
  </g>,
  tabler,
);

// Ours, in Excalidraw's style.
/** "Reset toolbar to default" (tabler-icons: rotate, as Excalidraw's own
    reset icons). */
export const resetIcon = icon(
  <g strokeWidth="1.25">
    <path d="M16.25 10a6.25 6.25 0 1 1-1.83-4.42" />
    <path d="M16.25 3.333v3.334h-3.333" />
  </g>,
  modifiedTabler,
);

const board = icon(
  <g strokeWidth="1.25">
    <rect x="2.5" y="3.333" width="4.167" height="13.333" rx="1" />
    <rect x="7.917" y="3.333" width="4.167" height="9.167" rx="1" />
    <rect x="13.333" y="3.333" width="4.167" height="5.833" rx="1" />
  </g>,
  modifiedTabler,
);

const map = icon(
  <g strokeWidth="1.25">
    <rect x="2.083" y="2.917" width="6.667" height="4.583" rx="1" />
    <rect x="11.25" y="12.5" width="6.667" height="4.583" rx="1" />
    <path d="M5.417 7.5v5a2.083 2.083 0 0 0 2.083 2.083h3.75" />
  </g>,
  modifiedTabler,
);

/** Slate: two game cards, each with its note box on the right. */
const slate = icon(
  <g strokeWidth="1.25">
    <rect x="2.5" y="3.333" width="15" height="5.833" rx="1" />
    <rect x="2.5" y="10.833" width="15" height="5.833" rx="1" />
    <path d="M10.833 3.333v5.833M10.833 10.833v5.833" />
  </g>,
  modifiedTabler,
);

/** Bets: a bet card, its result pill top right and two lines under the title. */
const bets = icon(
  <g strokeWidth="1.25">
    <rect x="2.917" y="3.333" width="14.167" height="13.333" rx="1.5" />
    <path d="M5.833 7.083h3.334M5.833 10.417h8.334M5.833 13.333h5" />
    <rect x="11.667" y="6.25" width="2.917" height="1.667" rx="0.833" />
  </g>,
  modifiedTabler,
);

/** Ladder (GT-79): two rails and four rungs. */
const ladder = icon(
  <g strokeWidth="1.25">
    <path d="M6.25 2.5v15M13.75 2.5v15M6.25 5h7.5M6.25 8.333h7.5M6.25 11.667h7.5M6.25 15h7.5" />
  </g>,
  modifiedTabler,
);

/** Planned (GT-105): a calendar page with a pick still to do. */
const planned = icon(
  <g strokeWidth="1.25">
    <rect x="2.917" y="4.167" width="14.167" height="12.917" rx="1.5" />
    <path d="M6.667 2.5v3.333M13.333 2.5v3.333M2.917 8.333h14.167M9.167 12.5h5" />
    <circle cx="6.25" cy="12.5" r="0.833" />
  </g>,
  modifiedTabler,
);

/** Injuries (GT-80): a first-aid cross in a rounded box. */
const injuries = icon(
  <g strokeWidth="1.25">
    <rect x="2.5" y="2.5" width="15" height="15" rx="3.5" />
    <path d="M10 6.25v7.5M6.25 10h7.5" />
  </g>,
  modifiedTabler,
);

/** Lines (GT-88): three typed lines with a pencil. */
const lines = icon(
  <g strokeWidth="1.25">
    <path d="M2.5 5h15M2.5 10h7.5M2.5 15h5" />
    <path d="m10.833 16.667.417-2.5 4.583-4.584 2.084 2.084-4.584 4.583-2.5.417Z" />
  </g>,
  modifiedTabler,
);

/** Rosters (GT-81): two short lists side by side. */
const rosters = icon(
  <g strokeWidth="1.25">
    <path d="M2.5 4.5h6M2.5 8.167h6M2.5 11.833h6M2.5 15.5h3.5M11.5 4.5h6M11.5 8.167h6M11.5 11.833h6M11.5 15.5h3.5" />
  </g>,
  modifiedTabler,
);

/** Play check (GT-92): a list, its first two lines ticked. */
const plays = icon(
  <g strokeWidth="1.25">
    <path d="m2.5 5 1.25 1.25L6.25 3.75M2.5 10.417l1.25 1.25 2.5-2.5M3.333 15.833h2.084M9.167 5H17.5M9.167 10.417H17.5M9.167 15.833H17.5" />
  </g>,
  modifiedTabler,
);

/** Angle (GT-111): the four outcomes, the first one filled. */
const angle = icon(
  <g strokeWidth="1.25">
    <rect x="2.5" y="2.5" width="15" height="15" rx="1.5" />
    <path d="M10 2.5v15M2.5 10h15" />
    <rect x="4.75" y="4.75" width="3" height="3" fill="currentColor" />
  </g>,
  modifiedTabler,
);

/** Stats (GT-35): a small table, a header line over three rows of numbers. */
const stats = icon(
  <g strokeWidth="1.25">
    <rect x="2.5" y="3.333" width="15" height="13.333" rx="1.5" />
    <path d="M2.5 7.083h15M7.5 7.083v9.584M5 10h0M10 10h5M10 12.5h5M10 15h3.333" />
  </g>,
  modifiedTabler,
);

/** Rotations (GT-124): players' time on the court, as bars. */
const rotations = icon(
  <g strokeWidth="1.25">
    <path d="M2.5 3.333v13.334" />
    <rect x="5" y="3.75" width="6.25" height="2.917" rx="0.833" />
    <rect x="13.333" y="3.75" width="4.167" height="2.917" rx="0.833" />
    <rect x="8.333" y="8.542" width="6.667" height="2.917" rx="0.833" />
    <rect x="5" y="13.333" width="3.333" height="2.917" rx="0.833" />
    <rect x="11.25" y="13.333" width="6.25" height="2.917" rx="0.833" />
  </g>,
  modifiedTabler,
);

const markup = icon(
  <g strokeWidth="1.25">
    <path d="m11.667 4.167 4.166 4.166-6.666 6.667H5v-4.167l6.667-6.666Z" />
    <path d="m10 5.833 4.167 4.167" />
    <path d="M3.333 17.5h13.334" />
  </g>,
  modifiedTabler,
);

export const TOOL_ICONS: Readonly<Record<string, ReactElement>> = {
  select,
  rectangle,
  arrow,
  line,
  board,
  map,
  slate,
  bets,
  ladder,
  planned,
  injuries,
  rosters,
  lines,
  plays,
  angle,
  stats,
  rotations,
  asset: image,
  embed,
  lasso,
  markup,
  text,
  draw,
};
