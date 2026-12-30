// GT-50 (owner, 2026-12-11: "I want the whiteboard tab to always stay the
// whiteboard"): "Send to whiteboard" in Saved boards never leaves /library/.
// It leaves a request here (localStorage, shared by every tab of the site);
// the whiteboard takes it in at once when a whiteboard tab is open (a
// storage event), else the next time one opens (sendsLive.ts). "Undo" leaves
// the opposite request, or simply takes back a send not taken in yet.
// The whiteboard tells which pages it has (WHITEBOARD_PAGES), so Saved
// boards can say "In the whiteboard"; and how each request went (SEND_NOTE).
// Every read-change-write of the queue runs under one lock (Web Locks): two
// whiteboard tabs never take the same request, so a page is never added twice.

/** localStorage: the requests waiting for the whiteboard, oldest first. */
export const SENDS_KEY = "gauntlet:library:sends";
/** localStorage: the ids of the whiteboard's pages, as the whiteboard last wrote them. */
export const WHITEBOARD_PAGES = "gauntlet:whiteboard:pages";
/** localStorage: how the last request the whiteboard took in went. */
export const SEND_NOTE = "gauntlet:library:sent";
/** The name the whiteboard tab gives its window, so "Go to whiteboard" can find it. */
export const WHITEBOARD_TAB = "gauntlet-whiteboard";
const LOCK = "gauntlet:library:sends";

export interface SendRequest {
  /** The copy's file in the library ("abc.json"). */
  readonly file: string;
  /** The page's id ("page:abc"). */
  readonly pageId: string;
  /** "in": add the page to the whiteboard; "out": take it out again (Undo). */
  readonly want: "in" | "out";
  /** When it was asked for (ms). */
  readonly at: number;
  /** GT-163: it goes along with another board of its day: the whiteboard neither shows it nor tells of it. */
  readonly along?: true;
}

export interface SendNote {
  readonly file: string;
  readonly want: "in" | "out";
  /** "done", or "failed" with what to tell the owner. */
  readonly state: "done" | "failed";
  readonly text: string;
  readonly at: number;
}

const isRequest = (v: unknown): v is SendRequest => {
  const r = v as SendRequest | null;
  return !!r && typeof r.file === "string" && typeof r.pageId === "string" && (r.want === "in" || r.want === "out") && typeof r.at === "number";
};

export function readSends(): SendRequest[] {
  try {
    const v = JSON.parse(localStorage.getItem(SENDS_KEY) ?? "[]") as unknown;
    return Array.isArray(v) ? v.filter(isRequest) : [];
  } catch {
    return [];
  }
}

export function writeSends(all: readonly SendRequest[]): void {
  try {
    if (all.length) localStorage.setItem(SENDS_KEY, JSON.stringify(all));
    else localStorage.removeItem(SENDS_KEY);
  } catch {
    // Storage full: nothing to do about it here.
  }
}

/**
 * The queue after a new request. A request for a page cancels the opposite
 * one still waiting (a send not taken in yet, then Undo: nothing at all);
 * the same request twice is kept once.
 */
export function withRequest(all: readonly SendRequest[], r: SendRequest): SendRequest[] {
  const other = all.find((x) => x.pageId === r.pageId);
  const rest = all.filter((x) => x.pageId !== r.pageId);
  if (other && other.want !== r.want) return rest;
  return [...rest, other ?? r];
}

/** Runs `fn` while no other tab changes the queue (Web Locks, where the browser has them). */
export function withSendsLock<T>(fn: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== "undefined" ? (navigator as Navigator & { locks?: LockManager }).locks : undefined;
  return locks ? (locks.request(LOCK, fn) as Promise<T>) : fn();
}

/** Asks the whiteboard to add (or take out) saved boards' pages, in this order. */
export function askWhiteboard(all: readonly Omit<SendRequest, "at">[]): Promise<void> {
  return withSendsLock(async () => writeSends(all.reduce((queue, r) => withRequest(queue, { ...r, at: Date.now() }), readSends())));
}

/** The pages the whiteboard has, as it last said (an empty list before it ever did). */
export function readWhiteboardPages(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(WHITEBOARD_PAGES) ?? "[]") as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function readSendNote(): SendNote | null {
  try {
    return JSON.parse(localStorage.getItem(SEND_NOTE) ?? "null") as SendNote | null;
  } catch {
    return null;
  }
}

/**
 * Whether a page is in the whiteboard, or will be: the whiteboard has it and
 * no Undo waits, or a send waits.
 */
export function inWhiteboard(pageId: string, pages: readonly string[], sends: readonly SendRequest[]): boolean {
  const waiting = sends.find((s) => s.pageId === pageId);
  if (waiting) return waiting.want === "in";
  return pages.includes(pageId);
}
