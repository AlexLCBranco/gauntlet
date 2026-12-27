import { useSyncExternalStore } from "react";

import { visible } from "./askStore";
import { patchDay } from "./betsData";
import { isBetsDay } from "./betsDay";
import { obj } from "./gameBets";
import { withNote, type Note, type NoteOwner, type Slot } from "./gameNotes";

// GT-90: a bet's Pre or Post note written on the game's board, saved in bettracker (its BT-159, PUT
// /bets/api/card-notes). bettracker's note is the one text: what is here is only what it has not taken yet, kept in
// this browser from the first key typed until bettracker has it, so it is never dropped. bettracker refuses a save when
// the note is another one than the one typed over (its stamp): then its text is shown, and what was typed here under it.

export const SAVE_URL = "/bets/api/card-notes";
const PREFIX = "gauntlet:bet-note:";
/** Words being typed are sent when the typing ends; ones left by a tab that was closed, once they are this old. */
export const TYPING_MS = 60_000;

/** A note not in bettracker yet, or one it did not take. */
export interface Unsaved {
  readonly of: NoteOwner;
  readonly slot: Slot;
  /** The day whose answer has the bet. */
  readonly date: string;
  readonly text: string;
  /** What was typed here before a change in bettracker won, while the note is typed in again: shown until that is saved. */
  readonly mine?: string;
  /** bettracker's note this was typed over. */
  readonly stamp: string;
  /**
   * "typing"; "sending"; "waiting": bettracker did not answer, tried again when the tab comes back; "login": it wants
   * its password first, the same; "refused": it will not take it as it is (too long, the bet is gone); "changed": the
   * note was changed in bettracker meanwhile, so `text` is only what was typed here.
   */
  readonly state: "typing" | "sending" | "waiting" | "login" | "refused" | "changed";
  /** When it was last typed in (ms). */
  readonly at: number;
}

export const noteKey = (of: NoteOwner, slot: Slot) => `${of.kind}:${of.id}:${slot}`;

const STATES = ["typing", "sending", "waiting", "login", "refused", "changed"];
function usable(v: unknown): Unsaved | null {
  const u = obj(v);
  const of = obj(u.of);
  const ok = typeof of.kind === "string" && typeof of.id === "string" && (u.slot === "pre" || u.slot === "post") && isBetsDay(u.date) && typeof u.text === "string" && typeof u.stamp === "string" && typeof u.at === "number" && STATES.includes(u.state as string);
  return ok ? (v as Unsaved) : null;
}

let all: ReadonlyMap<string, Unsaved> | null = null;
const subs = new Set<() => void>();
function read(): ReadonlyMap<string, Unsaved> {
  if (all) return all;
  const m = new Map<string, Unsaved>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (!k.startsWith(PREFIX)) continue;
      const u = usable(JSON.parse(localStorage.getItem(k) ?? "null"));
      // the tab was closed while it was being sent: whether it arrived is not known, so it is sent again
      if (u) m.set(k.slice(PREFIX.length), u.state === "sending" ? { ...u, state: "waiting" } : u);
    }
  } catch {
    // Unreadable: nothing waits.
  }
  return (all = m);
}
function put(key: string, u: Unsaved | null) {
  const m = new Map(read());
  if (u) m.set(key, u);
  else m.delete(key);
  all = m;
  try {
    if (u) localStorage.setItem(PREFIX + key, JSON.stringify(u));
    else localStorage.removeItem(PREFIX + key);
  } catch {
    // Storage full: kept for this visit only.
  }
  subs.forEach((f) => f());
}

export const useUnsaved = (key: string): Unsaved | undefined =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => void subs.delete(f);
    },
    () => read().get(key),
  );

/**
 * The notes being typed in now, in this tab, each with bettracker's note it is typed over: the one it had when it was
 * opened, or, when an earlier save of it lands meanwhile, the one that save made (the words on screen were its words).
 */
export const open = new Map<string, Note>();
/** A note is opened to type in, `over` bettracker's note as it is here. */
export const openNote = (key: string, over: Note): void => void open.set(key, over);

/** A key typed in the open note. */
export function typeNote(of: NoteOwner, slot: Slot, date: string, text: string): void {
  const key = noteKey(of, slot);
  const over = open.get(key);
  if (!over) return;
  const was = read().get(key);
  // still on its way from the last typing: that save's note is the one typed over
  const stamp = was && was.state !== "changed" ? was.stamp : over.stamp;
  const mine = was?.state === "changed" ? was.text : was?.mine;
  put(key, { of, slot, date, text, ...(mine ? { mine } : {}), stamp, state: "typing", at: Date.now() });
}

/** The typing is over: what it says now is sent, unless it says what bettracker has. */
export function noteTyped(of: NoteOwner, slot: Slot): void {
  const key = noteKey(of, slot);
  const over = open.get(key);
  open.delete(key);
  const u = read().get(key);
  if (!over || u?.state !== "typing") return;
  const text = u.text.trim();
  if (text === over.text.trim() && u.stamp === over.stamp && !sending.has(key)) return put(key, u.mine ? { ...u, text: u.mine, mine: undefined, state: "changed" } : null);
  put(key, { ...u, text, state: "waiting" });
  void send(key);
}

/** "OK" under a note that was changed in bettracker: what was typed here goes. */
export const dropTyped = (key: string) => put(key, null);

/** What bettracker's answer to a save means. `null`: it is not bettracker's answer to a save (down, broken). */
export function outcome(status: number, body: unknown): { is: "saved" | "stale"; note: Note } | { is: "login" | "refused" } | null {
  const n = obj(obj(body).note);
  const note = typeof n.text === "string" && typeof n.stamp === "string" ? { text: n.text, stamp: n.stamp } : null;
  if (status === 200 && note) return { is: "saved", note };
  if (status === 409 && note) return { is: "stale", note };
  if (status === 401) return { is: "login" };
  // its own "no" is JSON with an error; a site that is down answers something else
  if ((status === 400 || status === 404) && typeof obj(body).error === "string") return { is: "refused" };
  return null;
}

/** GT-138: told of every note bettracker has now (saved, or changed there meanwhile): a ladder's answer has them too. */
export const onNoteSaved = new Set<(of: NoteOwner, slot: Slot, note: Note) => void>();

const sending = new Set<string>();
async function send(key: string): Promise<void> {
  const u = read().get(key);
  if (!u || sending.has(key)) return;
  sending.add(key);
  put(key, { ...u, state: "sending" });
  let got: ReturnType<typeof outcome> = null;
  try {
    const r = await fetch(SAVE_URL, { method: "PUT", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ of: u.of, slot: u.slot, text: u.text, stamp: u.stamp }) });
    got = outcome(r.status, await r.json().catch(() => null));
  } catch {
    // no answer
  }
  sending.delete(key);
  const now = read().get(key);
  const note = got && "note" in got ? got.note : null;
  if (note) {
    patchDay(u.date, (cards) => withNote(cards, u.of, u.slot, note));
    onNoteSaved.forEach((f) => f(u.of, u.slot, note));
  }
  // a stale note that says just what was sent: an earlier try did arrive
  const taken = got?.is === "saved" || (got?.is === "stale" && got.note.text.trim() === u.text.trim());
  if (taken && open.has(key)) open.set(key, note!);
  if (!now) return;
  // typed in again meanwhile: it is over the note as it is now, and goes when that typing ends (or went on waiting)
  const again = now.state === "typing" || now.text !== u.text;
  if (taken) {
    if (!again) return put(key, null);
    put(key, { ...now, stamp: note!.stamp });
    if (now.state !== "typing") void send(key);
  } else if (now.state !== "typing") {
    if (got?.is === "stale") return put(key, { ...now, text: [now.mine, now.text].filter(Boolean).join("\n"), mine: undefined, state: "changed" });
    put(key, { ...now, state: got?.is === "login" ? "login" : got?.is === "refused" ? "refused" : "waiting" });
    // typed over while this try was on its way: that text has not been tried yet
    if (again) void send(key);
  }
}

/** Every note that waits, sent again: a widget with notes drawn, the tab back, ⟳. Nothing while the tab is hidden. */
export function sendWaiting(now = Date.now()): void {
  if (!visible()) return;
  for (const [key, u] of read()) if (u.state === "waiting" || u.state === "login" || (u.state === "typing" && now - u.at > TYPING_MS && !open.has(key))) void send(key);
}

if (typeof window !== "undefined") {
  // the tab goes while a note is typed in: it waits, and is sent when a board with it opens
  window.addEventListener("pagehide", () => {
    for (const key of open.keys()) {
      const u = read().get(key);
      if (u?.state === "typing") put(key, { ...u, state: "waiting" });
    }
  });
  // written or sent in another tab
  window.addEventListener("storage", (e) => {
    const key = e.key?.startsWith(PREFIX) ? e.key.slice(PREFIX.length) : null;
    if (!key || !all || open.has(key) || sending.has(key)) return;
    const m = new Map(all);
    let u: Unsaved | null = null;
    try {
      u = usable(JSON.parse(e.newValue ?? "null"));
    } catch {
      // not ours
    }
    if (u) m.set(key, u);
    else m.delete(key);
    all = m;
    subs.forEach((f) => f());
  });
}
