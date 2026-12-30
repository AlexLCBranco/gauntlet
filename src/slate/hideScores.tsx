import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { Editor, TLShapeId, TLShapePartial } from "tldraw";

// GT-24, "Hide scores / Show score" (owner, 2026-12-08: built in the whiteboard only; neither calendarkit nor footykit
// has it). A switch on every Slate's little bar hides every score of the Slate; each game that has a score then has a
// "Show score" button where its score is, which shows that one game's. Saved on the widget (`hideScores`, and the
// games shown again in `shownScores`), so it is the same after a reload; scores are on show on a new Slate.
//
// The cards are the kits' own: nothing in them is changed. Their scores are hidden with CSS (calendarkit.css) from the
// widget's `data-scores="hidden"`, and with them what else gives the result away on a card (the loser's greyed name,
// its record and streak, which count the game once it is over). A card whose score is shown again is marked
// `data-gs-score="shown"`, one that has a score and hides it `data-gs-score="hidden"`. The buttons are drawn
// by the widget, on top of the cards, in the widget's own box (so they scale with it).

/** What the widget's shape keeps. */
export type ScoreProps = {
  /** Every score of the Slate hidden (false on a new Slate). */
  hideScores: boolean;
  /** While hidden: the games whose score is shown again (`nba:<game id>`, `football:<match id>`, `tennis:<match id>`). */
  shownScores: string[];
};

/** A finished-or-not NBA game as calendarkit's strip squares read it. */
type StripGameLike = { game?: { gameId: string; status: string; statusText?: string; homeTeam: { score?: unknown }; awayTeam: { score?: unknown } } };
type StripLookup<S extends StripGameLike> = (ids: readonly string[]) => ReadonlyMap<string, S> | undefined;

/**
 * GT-59: calendarkit's busy-stretch pop-up (3in4, 4in6) colours a finished game's square green for a win and red for
 * a loss (CK-78), which would give results away on a Slate whose scores are hidden. Its squares are drawn from the
 * host's game lookup, so while the scores are hidden this lookup hands every game over as not played yet (as
 * calendarkit itself does for a day not reached, standings.ts): no colour, no score. A game whose score was shown
 * again ("Show score", `nba:<game id>` in `shown`) keeps its result. Scores on show: the lookup as it is.
 */
export function hideStripResults<S extends StripGameLike>(look: StripLookup<S> | undefined, hidden: boolean, shown: readonly string[]): StripLookup<S> | undefined {
  if (!look || !hidden) return look;
  const open = new Set(shown);
  return (ids) => {
    const m = look(ids);
    if (!m) return m;
    const out = new Map<string, S>();
    for (const [day, sg] of m) {
      const g = sg.game;
      const keep = !g || g.status === "scheduled" || open.has(`nba:${g.gameId}`);
      out.set(day, keep ? sg : { ...sg, game: { ...g, status: "scheduled", statusText: "", homeTeam: { ...g.homeTeam, score: 0 }, awayTeam: { ...g.awayTeam, score: 0 } } });
    }
    return out;
  };
}

/** A game's card, in any kit (GT-156: a match's line on the Tennis Slate). */
const CARD = ".ck-slate-card[data-game-id], .fk-card[data-game-id], .tk-match[data-match]";
/** A team's score on a card, in any kit (a tennis match can have a winner and no sets). Keep in step with calendarkit.css and tennis/tennis.css. */
const SCORE = ".ck-slate-score, .fk-card-score, .tk-sets, .tk-result-won, .tk-tag-ended";
/** How far a press may move and still be a click. */
const CLICK_SLOP = 4;

const keyOf = (card: Element) => card.matches(".tk-match") ? `tennis:${card.getAttribute("data-match")}` : `${card.matches(".fk-card") ? "football" : "nba"}:${card.getAttribute("data-game-id")}`;
const propsOf = (editor: Editor, id: TLShapeId) => editor.getShape(id)?.props as Partial<ScoreProps> | undefined;

/** Hide every score of the Slate, or show them all again: one undo step. */
export function toggleScores(editor: Editor, id: TLShapeId) {
  const cur = editor.getShape(id);
  if (!cur) return;
  editor.markHistoryStoppingPoint("slate scores");
  editor.updateShape({ id, type: cur.type, props: { hideScores: !propsOf(editor, id)?.hideScores, shownScores: [] } } as TLShapePartial);
}

/** Show one game's score again: one undo step. */
export function showScore(editor: Editor, id: TLShapeId, key: string) {
  const cur = editor.getShape(id);
  const shown = propsOf(editor, id)?.shownScores ?? [];
  if (!cur || shown.includes(key)) return;
  editor.markHistoryStoppingPoint("slate score");
  editor.updateShape({ id, type: cur.type, props: { shownScores: [...shown, key] } } as TLShapePartial);
}

/** Where a game's score is, in the widget's own pixels (before its scale). */
type Spot = { key: string; right: number; mid: number; /** on a football line (GT-151): one line high */ line: boolean };
const same = (a: Spot[], b: Spot[]) => a.length === b.length && a.every((s, i) => s.key === b[i]!.key && s.right === b[i]!.right && s.mid === b[i]!.mid);

/**
 * The "Show score" buttons of a Slate whose scores are hidden: one per game that has a score (a game not started has
 * none, so no button). Put inside the widget's box (`root`, the element that carries `data-scores`). Nothing is
 * watched and nothing is drawn while the scores are on show.
 */
export function ScoreCovers({ show, mark, root, hidden, shown }: { /** Shows one game's score again ("nba:<game id>") */ show: (key: string) => void; /** Marks what else gives a result away, each time the cards change */ mark?: (root: HTMLElement) => void; root: RefObject<HTMLElement | null>; hidden: boolean; shown: readonly string[] }) {
  const [spots, setSpots] = useState<Spot[]>([]);
  const shownKey = shown.join("|");
  // `root` is set only after this component's first layout effects: they run once more with it, still before anything
  // is on screen (a plain effect could show a hidden result for a moment)
  const [attached, setAttached] = useState(false);
  useLayoutEffect(() => setAttached(true), []);
  const markRef = useRef(mark);
  markRef.current = mark;
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || !hidden) {
      setSpots((s) => (s.length ? [] : s));
      return;
    }
    const open = new Set(shownKey ? shownKey.split("|") : []);
    let raf = 0;
    const read = () => {
      raf = 0;
      const box = el.getBoundingClientRect();
      const k = box.width ? el.offsetWidth / box.width : 1;
      const next: Spot[] = [];
      markRef.current?.(el);
      for (const card of el.querySelectorAll(CARD)) {
        const key = keyOf(card);
        if (open.has(key)) {
          card.setAttribute("data-gs-score", "shown");
          continue;
        }
        card.removeAttribute("data-gs-score");
        let right = -Infinity;
        let top = Infinity;
        let bottom = -Infinity;
        for (const s of card.querySelectorAll(SCORE)) {
          if (!s.textContent?.trim()) continue;
          const r = s.getBoundingClientRect();
          right = Math.max(right, r.right);
          top = Math.min(top, r.top);
          bottom = Math.max(bottom, r.bottom);
        }
        if (right === -Infinity) continue;
        // GT-151: on a football line the button stands where the last results are (hidden with the score), over no name
        const last = card.closest(".gs-line") && [...card.querySelectorAll(".fk-card-streak")].pop()?.getBoundingClientRect();
        if (last) right = last.right;
        card.setAttribute("data-gs-score", "hidden");
        next.push({ key, right: Math.round((right - box.left) * k), mid: Math.round(((top + bottom) / 2 - box.top) * k), line: !!last });
      }
      setSpots((prev) => (same(prev, next) ? prev : next));
    };
    const ask = () => {
      raf ||= requestAnimationFrame(read);
    };
    read();
    // a score arriving (a game starting or ending), a card drawn again, the notes shown or hidden
    const mo = new MutationObserver(ask);
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    const ro = new ResizeObserver(ask);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      ro.disconnect();
      el.querySelectorAll("[data-gs-score]").forEach((c) => c.removeAttribute("data-gs-score"));
    };
  }, [root, hidden, shownKey, attached]);

  // The whiteboard keeps every press (a click never reaches the widget), so a button pressed and released on the
  // spot is opened here; a press that moves still moves the widget (as hover.tsx).
  const press = useRef<{ x: number; y: number; key: string }>(undefined);
  const showRef = useRef(show);
  showRef.current = show;
  useEffect(() => {
    const up = (e: PointerEvent) => {
      const p = press.current;
      press.current = undefined;
      if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) <= CLICK_SLOP) showRef.current(p.key);
    };
    window.addEventListener("pointerup", up, true);
    return () => window.removeEventListener("pointerup", up, true);
  }, []);

  if (!hidden || !spots.length) return null;
  return (
    <div className="gs-score-covers">
      {spots.map((s) => (
        <button
          key={s.key}
          type="button"
          className={`gs-show-score${s.line ? " gs-show-score-line" : ""}`}
          data-testid="show-score"
          data-game={s.key}
          title="Show this game's score"
          style={{ left: s.right, top: s.mid }}
          onPointerDown={(e) => {
            if (e.button === 0) press.current = { x: e.clientX, y: e.clientY, key: s.key };
          }}
          onClick={() => show(s.key)}
        >
          Show score
        </button>
      ))}
    </div>
  );
}
