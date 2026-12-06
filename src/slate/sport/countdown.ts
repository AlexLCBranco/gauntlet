// GT-16: the "⏱ Countdown" button of a Football or Combined Slate: a link
// that opens halftime-timer (the owner's timer site) on a timer counting
// down to the day's first game, or, once that one has started, to the next
// one that hasn't. The same rules and link as footykit's own Slate (FK-61,
// its src/data/countdownLink.ts) and calendarkit's (CK-22); a Combined Slate
// counts to the first game of either sport. Pure: the time comes in (`now`).
// Link format: halftime-timer's README, `?end=<ISO date-time>&name=<text>`.

export const HALFTIME_TIMER_URL = "https://halftime-timer.vercel.app/";

/** One game or match of the day, as the countdown sees it. */
export interface Starter {
  /** when it starts (ms) */
  start: number;
  /** it will start at a set time: not started, not over, not called off */
  toCome: boolean;
  /** it could be the day's first: it has a set time and was not called off */
  counts: boolean;
  /** the timer's name: "First match · Arsenal–Chelsea 16:30" ("Next match · …" when the first has started) */
  name: (first: boolean) => string;
}

export interface Countdown {
  /** true: the day's first game; false: the first has started, this is the next one that hasn't */
  first: boolean;
  name: string;
  url: string;
}

/** The game to count down to at `now`: the earliest one still to start. Undefined when none is left. */
export function countdownOf(list: readonly Starter[], now: number): Countdown | undefined {
  const byStart = (a: Starter, b: Starter) => a.start - b.start;
  const next = list.filter((s) => s.toCome && s.start > now).sort(byStart)[0];
  if (!next) return undefined;
  const first = list.filter((s) => s.counts).sort(byStart)[0] === next;
  const name = next.name(first);
  // the start as UTC with its "Z" and no milliseconds: the same game always gives the same link, so halftime-timer
  // reuses its timer instead of adding a second one (as footykit's link)
  const end = new Date(next.start).toISOString().replace(/\.\d{3}Z$/, "Z");
  return { first, name, url: `${HALFTIME_TIMER_URL}?end=${encodeURIComponent(end)}&name=${encodeURIComponent(name)}` };
}

/** "16:30": a start as the cards show it. */
export const startTime = (ms: number, timeZone: string) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(ms);

/** What the button says when pointed at; `noun` is "match" on a Football Slate, "game" on a Combined one. */
export function countdownTip(c: Countdown, noun: "game" | "match"): string {
  const teams = c.name.slice(c.name.indexOf(" · ") + 3);
  return c.first ? `Open a timer that counts down to the first ${noun}: ${teams}` : `The first ${noun} has started. Open a timer that counts down to the next ${noun}: ${teams}`;
}
