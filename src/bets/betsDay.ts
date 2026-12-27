import { keepAnswer, keptAnswer } from "./keptAnswers";

// Pure but for localStorage; tested in betsDay.test.ts. GT-27: one day's bets as bettracker answers them
// (GET /bets/api/cards?date=, its BT-81), and the last answer of each day kept in this browser, so a Bets widget
// draws at once, before bettracker has answered, and still has cards to show when bettracker does not answer.

/** bettracker's answer for one day, as far as the whiteboard reads it: the cards themselves are the betkit's to draw. */
export interface DayCards {
  readonly api: number;
  /** The day asked for, "YYYY-MM-DD". */
  readonly date: string;
  readonly cards: readonly unknown[];
  /** GT-106: ladders and rollovers that had a bet on this day and are a later day's cards now (bettracker v0.228.0 on):
      for the games of a Slate only, never drawn or added up by a Bets widget. */
  readonly movedOn?: readonly unknown[];
  /** GT-135: the picks planned for this day (bettracker v0.297.0 on; no card, in no total): listed on their games (plannedOn, gameBets.ts). */
  readonly planned?: readonly unknown[];
  readonly labelTones: Readonly<Record<string, unknown>>;
  /** Changes only when something in the answer changed: the same stamp means nothing to redraw. */
  readonly stamp: string;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const isBetsDay = (s: unknown): s is string => typeof s === "string" && DAY.test(s);

/** "07/12": a day as the widget's messages say it. */
export const dayMonthOf = (date: string): string => (isBetsDay(date) ? `${date.slice(8)}/${date.slice(5, 7)}` : date);
/** "07/12/2026": a day as the widget's title says it. */
export const dayTitleOf = (date: string): string => (isBetsDay(date) ? `${dayMonthOf(date)}/${date.slice(0, 4)}` : date);

/** The answer when it is one this kit can draw for this day (its `api`, the day asked, its cards), else null. */
export function usableDay(v: unknown, date: string, api: number): DayCards | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const d = v as Record<string, unknown>;
  if (d.api !== api || d.date !== date || !Array.isArray(d.cards) || typeof d.stamp !== "string") return null;
  const tones = d.labelTones && typeof d.labelTones === "object" && !Array.isArray(d.labelTones) ? d.labelTones : {};
  return { ...(d as unknown as DayCards), labelTones: tones as Record<string, unknown> };
}

/**
 * GT-37: where the widget reads a day: every bet of it, whatever money it was made with (bettracker's "All",
 * money=both). Asked through the kit (its address is bettracker's to choose); a kit that leaves the money out of
 * the address gets it added, since bettracker then answers real money only.
 */
export function dayCardsAddress(dayCardsUrl: (date: string, unitsView?: boolean, money?: "both") => string, date: string): string {
  const url = dayCardsUrl(date, false, "both");
  const q = url.indexOf("?");
  const params = new URLSearchParams(q < 0 ? "" : url.slice(q + 1));
  if (params.get("money") === "both") return url;
  params.set("money", "both");
  return `${q < 0 ? url : url.slice(0, q)}?${params}`;
}

const PREFIX = "gauntlet:bets-day:";
/** How many days' answers are kept: the oldest kept go first. */
export const KEPT_DAYS = 60;

/** The last answer kept for this day, whatever its `api` (usableDay decides), or null. */
export const keptDay = (date: string, storage?: Pick<Storage, "getItem">): unknown => keptAnswer(PREFIX, date, storage);

/** Keeps a day's answer; past KEPT_DAYS days, the ones kept longest ago are dropped. */
export const keepDay = (answer: DayCards, now?: number, storage?: Storage): void => keepAnswer(PREFIX, answer.date, answer, KEPT_DAYS, now, storage);

/** GT-53: the kinds of money a card's stake and `net` are in (GT-37), in the order the title shows them. */
export const MONEY_KINDS = ["real", "bonus", "hypothetical"] as const;
export type MoneyKind = (typeof MONEY_KINDS)[number];
export const MONEY_SIGN: Record<MoneyKind, string> = { real: "R$", bonus: "B$", hypothetical: "H$" };

/** GT-53: how the day came out, over the cards shown. */
export interface DayResult {
  /** One total per kind of money among the settled cards (never added together), in MONEY_KINDS order. */
  readonly totals: readonly { readonly money: MoneyKind; readonly net: number }[];
  /** Cards still pending: not counted in the totals. */
  readonly pending: number;
}

/**
 * GT-53: the day's plus / minus, from bettracker's cards (its BT-99: each card's `settled` and `net`, the net in the
 * card's `money`; a dutch with its rollover shots counts once, on the dutch's card). Null when no card says whether
 * it is settled (a bettracker from before BT-99, or an answer kept from then): nothing is shown rather than a wrong 0.
 */
export function dayResult(cards: readonly unknown[]): DayResult | null {
  const sums = new Map<MoneyKind, number>();
  let pending = 0;
  let known = false;
  for (const c of cards) {
    if (!c || typeof c !== "object") continue;
    const { settled, net, money } = c as { settled?: unknown; net?: unknown; money?: unknown };
    if (typeof settled !== "boolean") continue;
    known = true;
    if (!settled) {
      pending++;
      continue;
    }
    const kind: MoneyKind = (MONEY_KINDS as readonly unknown[]).includes(money) ? (money as MoneyKind) : "real";
    sums.set(kind, (sums.get(kind) ?? 0) + (typeof net === "number" && Number.isFinite(net) ? net : 0));
  }
  if (!known) return null;
  const totals = MONEY_KINDS.filter((m) => sums.has(m)).map((money) => ({ money, net: Math.round(sums.get(money)! * 100) / 100 }));
  return { totals, pending };
}

const twoDecimals = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** GT-53: "+R$ 120,50", "−B$ 30,00", "H$ 0,00": the cards' money format (bettracker's), with its sign. */
export function signedMoney(net: number, money: MoneyKind): string {
  const sign = net > 0 ? "+" : net < 0 ? "−" : "";
  return `${sign}${MONEY_SIGN[money]} ${twoDecimals.format(Math.abs(net))}`;
}
