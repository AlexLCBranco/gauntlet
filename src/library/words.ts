// Pure, no DOM, no tldraw; tested in words.test.ts.
//
// GT-48 (owner, 2026-12-11): the search in Saved boards' calendar. It finds
// what the old list's search found (the page's name and its day, written
// "2026-11-14", "14/11" or "Saturday 14 November 2026") plus the words on
// the board: its texts, its boards' list and card names, its free cards and
// the teams in its NBA Slates (from the night kept in the copy). Read from
// the copies in the folder; nothing is asked of the site.

import { listedDay, longDay, type ListedBoard } from "./list";
import { plainText } from "./thumb";

type Shape = { readonly type?: string; readonly props?: Record<string, unknown> };
type Team = { teamName?: unknown; teamCity?: unknown; teamTricode?: unknown };
type Game = { gameDateEst?: unknown; homeTeam?: Team; awayTeam?: Team };

const NBA_SLATES = new Set(["calendarkit-slate", "sport-slate"]);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === "string" ? v : "");
/** A card's title may hold marks (GT-52): only its words. */
const words = (v: unknown): string => str(v).replace(/<[^>]*>/g, " ");

/** The teams of the NBA nights `dates`, from a schedule kept in a copy. */
function teamsOn(schedule: unknown, dates: ReadonlySet<string>): string[] {
  const out: string[] = [];
  const days = isObj(schedule) && isObj(schedule.leagueSchedule) && Array.isArray(schedule.leagueSchedule.gameDates) ? schedule.leagueSchedule.gameDates : [];
  for (const d of days) {
    for (const g of (isObj(d) && Array.isArray(d.games) ? d.games : []) as Game[]) {
      if (!dates.has(str(g.gameDateEst).slice(0, 10))) continue;
      for (const t of [g.homeTeam, g.awayTeam]) if (t) out.push([t.teamCity, t.teamName, t.teamTricode].map(str).filter(Boolean).join(" "));
    }
  }
  return out;
}

/** The words on a saved board (lowercase, one line): texts, labels, frame names, cards and lists, Slate teams. */
export function boardWords(copy: { readonly content: { readonly shapes: readonly unknown[] }; readonly boards?: Readonly<Record<string, { readonly name?: unknown; readonly board?: unknown }>>; readonly slate?: { readonly schedule: unknown } | null }): string {
  const out: string[] = [];
  const slateDays = new Set<string>();
  for (const s of copy.content.shapes as Shape[]) {
    const p = s.props ?? {};
    const t = plainText(p.richText);
    if (t.trim()) out.push(t);
    if (s.type === "frame") out.push(str(p.name));
    if (isObj(p.card)) out.push(words(p.card.title));
    // GT-88: a Lines widget's lines
    if (s.type === "lines" && Array.isArray(p.lines)) for (const l of p.lines) if (isObj(l)) out.push(str(l.text), str(l.why));
    // GT-92: whose plays a Play check widget lists
    if (s.type === "play-check") out.push("Play check", str(p.name));
    // GT-124: the player, team or game of a Rotations widget
    if (s.type === "rotations") out.push("Rotations", str(p.name));
    if (s.type === "tennis-slate") out.push("Tennis");
    if (s.type === "standings") out.push("Standings");
    // GT-111: an Angle card's game, reason, player (GT-112) and bets
    if (s.type === "angle") out.push("Angle", str(p.name), str(p.reason), isObj(p.when) ? str(p.when.full) : "", ...(Array.isArray(p.picks) ? p.picks.map((x) => (isObj(x) ? str(x.text) : "")) : []));
    if (s.type && NBA_SLATES.has(s.type) && typeof p.date === "string") slateDays.add(p.date);
  }
  for (const b of Object.values(copy.boards ?? {})) {
    out.push(str(b.name));
    const board = b.board;
    if (!isObj(board)) continue;
    for (const l of Object.values(isObj(board.lists) ? board.lists : {})) if (isObj(l)) out.push(str(l.title));
    for (const c of Object.values(isObj(board.cards) ? board.cards : {})) if (isObj(c)) out.push(words(c.title));
  }
  if (slateDays.size && copy.slate) out.push(...teamsOn(copy.slate.schedule, slateDays));
  return out
    .filter((w) => w.trim())
    .join(" ")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

/** Whether a board has every word of the search: in its name, its day (three ways) or its words. */
export function boardHas(b: Pick<ListedBoard, "page" | "day" | "savedAt" | "words">, search: string): boolean {
  const want = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (!want.length) return true;
  const day = listedDay(b);
  const [, m, d] = day.split("-").map(Number);
  const text = `${b.page} ${day} ${d}/${m} ${longDay(day)} ${b.words ?? ""}`.toLowerCase();
  return want.every((w) => text.includes(w));
}
