// GT-67: the trip from a chip into its pop-up. A pop-up with things to click (a streak's games, a series' squares, the
// "⋯" links, a day strip's squares) opens next to its chip, often wider than it: a pointer heading for a link on the
// far side crosses the chips beside it (the next record, a "4in6", a "⋯") before it reaches the pop-up, and each of
// them opened its own pop-up in place of the one aimed at (calendarkit's and footykit's one-popup rule).
// A trip starts on the chip last pointed at (or on the pop-up) while a pop-up is open, and lasts while every move gets
// closer to the pop-up. During a trip the chips crossed are not told the pointer is on them. Once the pointer stops
// heading there, or rests (AIM_MS), the chip under it is told, as if it had just arrived, and opens its pop-up as
// before. Plain parts of the cards are never held back, so a pop-up still closes on its own grace when the pointer goes
// elsewhere. One set of window listeners for the whole page, none per chip.

/** What opens a pop-up on hover: calendarkit's chips and footykit's. */
export const HOVER_CHIPS =
  '[data-tip], [data-streak], [data-series-game], [data-game-links], [data-team-around], [data-testid="series-chip"], [data-testid="comp-mark"], [data-testid="game-menu"]';
/** The pop-ups with something to click (not a plain tip, not a competition's table), in the whiteboard's two layers. */
const AIMED = ":is(.ck-series-pop, .ck-tooltip-days), :scope > .fk-pop:not(.fk-cc-pop)";
/** How long a chip crossed on the way waits, at most, while the pointer rests. */
export const AIM_MS = 120;

type Box = { left: number; top: number; right: number; bottom: number };
type Pt = { x: number; y: number };

/** How far `p` is from the box (0 inside it). */
export function distToBox(p: Pt, b: Box): number {
  const dx = Math.max(b.left - p.x, 0, p.x - b.right);
  const dy = Math.max(b.top - p.y, 0, p.y - b.bottom);
  return Math.hypot(dx, dy);
}

/** Whether a move from `from` to `to` heads for the box: it moved, and ends closer to it (a pixel of wobble allowed). */
export function headsFor(from: Pt, to: Pt, b: Box): boolean {
  if (from.x === to.x && from.y === to.y) return false;
  const d = distToBox(to, b);
  return d > 0 && d <= distToBox(from, b) + 1;
}

/** Whether `p` is in the box grown by `m` px. */
export const within = (p: Pt, b: Box, m = 2) => p.x >= b.left - m && p.x <= b.right + m && p.y >= b.top - m && p.y <= b.bottom + m;

const layers = typeof document === "undefined" ? undefined : document.getElementsByClassName("gs-slate-pops");
const footyLayers = typeof document === "undefined" ? undefined : document.getElementsByClassName("gs-footy-pops");

/** The open pop-up with things to click, if one is drawn. */
function aimed(): { pop: Element; b: DOMRect } | undefined {
  for (const all of [layers, footyLayers])
    for (const layer of all ?? []) {
      const pop = layer.querySelector(AIMED);
      const b = pop?.getBoundingClientRect();
      if (pop && b && b.width > 0 && b.height > 0) return { pop, b };
    }
  return undefined;
}

const chipOf = (t: EventTarget | null) => (t instanceof Element && t.closest(".tl-shape, .gs-game-bar") ? t.closest(HOVER_CHIPS) : null);

let installed = false;

/** Starts the aiming rule (once per page). */
export function installPopupAim() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  let prev: Pt = { x: -1, y: -1 };
  let at: Pt = { x: -1, y: -1 };
  /** The last element the page was told the pointer is on. */
  let told: Element | null = null;
  /** Where the last chip the page was told of is: a trip starts there. */
  let source: DOMRect | undefined;
  /** On a trip into the open pop-up. */
  let aiming = false;
  /** The chip crossed on the way, not told yet. */
  let held: Element | null = null;
  /** The chip a way-out just led into and was kept from the page: its way-in is kept too. */
  let into: Element | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let passing = false;

  /** Tells the page of a move it did not hear of: out of the last element it knew of, onto `el`. */
  const tell = (el: Element, x: number, y: number, over: boolean) => {
    const init = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, view: window };
    passing = true;
    try {
      if (told?.isConnected && told !== el) told.dispatchEvent(new MouseEvent("mouseout", { ...init, relatedTarget: el }));
      if (over) el.dispatchEvent(new MouseEvent("mouseover", { ...init, relatedTarget: told }));
    } finally {
      passing = false;
    }
    if (over) told = el;
  };
  const release = () => {
    clearTimeout(timer);
    if (!held) return;
    held = null;
    const el = document.elementFromPoint(at.x, at.y);
    if (el && el !== told) tell(el, at.x, at.y, true);
  };
  /** Whether a move from `from` to `to` is (still) a trip into the open pop-up. */
  const trip = (from: Pt, to: Pt) => {
    const open = aimed();
    if (!open) return false;
    const start = aiming || within(from, open.b) || (!!source && within(from, source));
    return start && headsFor(from, to, open.b);
  };
  /** The move an event belongs to (the pointer's move event may come before or after it). */
  const move = (e: MouseEvent): [Pt, Pt] => (e.clientX === at.x && e.clientY === at.y ? [prev, at] : [at, { x: e.clientX, y: e.clientY }]);
  /** Whether to keep this crossing from the page: onto a chip, on a trip into a pop-up that is not its own. */
  const hold = (t: EventTarget | null, [from, to]: [Pt, Pt]) => {
    const chip = chipOf(t);
    return !!chip && !aimed()?.pop.contains(chip) && trip(from, to);
  };

  window.addEventListener(
    "pointermove",
    (e) => {
      prev = at;
      at = { x: e.clientX, y: e.clientY };
      if (!aiming && !held && !source) return;
      aiming = trip(prev, at);
      if (!aiming) release();
    },
    true,
  );
  window.addEventListener(
    "mouseover",
    (e) => {
      if (passing) return;
      const t = e.target as Element;
      const keep = into === t || hold(t, move(e));
      into = null;
      if (keep) {
        e.stopImmediatePropagation();
        held = t;
        aiming = true;
        clearTimeout(timer);
        timer = setTimeout(release, AIM_MS);
        return;
      }
      clearTimeout(timer);
      held = null;
      told = t;
      const chip = chipOf(t);
      source = chip ? chip.getBoundingClientRect() : source;
    },
    true,
  );
  // React reads a chip's enter and leave from these: the way into a chip held back is kept from it too, and the way
  // out of it (the page never heard of it) is told as a way out of the last element the page knew of
  window.addEventListener(
    "mouseout",
    (e) => {
      if (passing) return;
      into = null;
      if (hold(e.relatedTarget, move(e))) {
        into = e.relatedTarget as Element;
        return e.stopImmediatePropagation();
      }
      if (held && e.target === held && e.relatedTarget instanceof Element) {
        e.stopImmediatePropagation();
        tell(e.relatedTarget, e.clientX, e.clientY, false);
      }
    },
    true,
  );
}
