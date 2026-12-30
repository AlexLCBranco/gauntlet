import { isPageId, type Editor, type JsonObject, type TLShape, type TLShapeId, type TLShapePartial } from "tldraw";

import { undoingOrRedoing } from "../whiteboard/pageUndo";
import { isCard, type CardShape } from "./CardShape";
import { isFreeCard, type FreeCardShape } from "./FreeCardShape";
import { followTo, KEY, NEAR, stuckAt, stuckOn, type CardFrame, type StuckOn } from "./stuck";
import "./cards.css";

/** The whiteboard's big widgets and its arrows never stick to a card. */
const NEVER = new Set(["boardkit-board", "boardkit-card", "boardkit-free-card", "linkkit-map", "calendarkit-slate", "sport-slate", "tennis-slate", "bets-day", "bets-ladder", "ladder-part", "bets-planned", "injuries", "rosters", "lines", "play-check", "angle", "player-stats", "rotations", "standings", "web-embed", "arrow", "frame"]);
/** What can stick to a card: text, shapes, pictures, drawings, notes...
    that sit on the page itself (not inside a group or a frame). */
export const canStick = (shape: TLShape | undefined | null): shape is TLShape => !!shape && !NEVER.has(shape.type) && isPageId(shape.parentId);

type AnyCard = CardShape | FreeCardShape;
const isAnyCard = (shape: TLShape | undefined | null): shape is AnyCard => isCard(shape) || isFreeCard(shape);
const cardIdOf = (card: AnyCard): string => (isCard(card) ? card.props.cardId : typeof card.props.card.id === "string" ? card.props.card.id : "");

let keeping = false;
/** Runs `action`; the cards it takes off the page keep their things (a card
    dropped on a list is still the same card: freeDrop.ts). */
export function keepingThings<T>(action: () => T): T {
  const was = keeping;
  keeping = true;
  try {
    return action();
  } finally {
    keeping = was;
  }
}

/** One index per editor: card id → its objects, and the things that are stuck. */
interface Index {
  readonly cards: Map<string, Set<TLShapeId>>;
  readonly things: Set<TLShapeId>;
}
const indexes = new WeakMap<Editor, Index>();

/** The object of card `cardId` on page `pageId`: the card on the page
    itself first (a card just taken out of its list still has its list
    object for a moment). */
function cardOn(editor: Editor, index: Index, cardId: string, pageId: string): AnyCard | null {
  let found: AnyCard | null = null;
  for (const id of index.cards.get(cardId) ?? []) {
    const shape = editor.getShape(id);
    if (!isAnyCard(shape) || editor.getAncestorPageId(shape) !== pageId) continue;
    if (isFreeCard(shape)) return shape;
    found = shape;
  }
  return found;
}

function frameOf(editor: Editor, card: AnyCard): CardFrame | null {
  const bounds = editor.getShapePageBounds(card);
  if (!bounds) return null;
  const s = isFreeCard(card) ? card.props.scale : ((editor.getShape(card.parentId as TLShapeId)?.props as { scale?: number } | undefined)?.scale ?? 1);
  return { x: bounds.minX, y: bounds.minY, s: s > 0 ? s : 1 };
}

/** The item on the page a card is drawn in: its board, or itself. */
function rootOf(editor: Editor, card: AnyCard): TLShape {
  return isCard(card) ? (editor.getShape(card.parentId as TLShapeId) ?? card) : card;
}

/** The topmost card under the middle of `thing`. */
function cardUnder(editor: Editor, thing: TLShape): AnyCard | null {
  const bounds = editor.getShapePageBounds(thing);
  if (!bounds) return null;
  const hit = editor.getShapeAtPoint(bounds.center, { hitInside: true, filter: (s) => isAnyCard(s) });
  return isAnyCard(hit) && cardIdOf(hit) ? hit : null;
}

/**
 * The things stuck to the cards that go when `ids` are deleted: to a card
 * on the page among them, to the list cards `listCards` (the ones really
 * deleted), and to every card of a board among them. Never one that is
 * already among `ids`. Empty inside `keepingThings`.
 */
export function thingsGoingWith(editor: Editor, ids: readonly TLShapeId[], listCards: readonly CardShape[]): TLShapeId[] {
  const index = indexes.get(editor);
  if (!index || keeping || index.things.size === 0) return [];
  const going = new Set<string>();
  const key = (pageId: string | undefined, cardId: string) => `${pageId}\n${cardId}`;
  const add = (card: AnyCard) => going.add(key(editor.getAncestorPageId(card), cardIdOf(card)));
  for (const card of listCards) add(card);
  for (const id of ids) {
    const shape = editor.getShape(id);
    if (isFreeCard(shape)) add(shape);
    else if (shape?.type === "boardkit-board") for (const child of editor.getSortedChildIdsForParent(id)) if (isCard(editor.getShape(child))) add(editor.getShape(child) as CardShape);
  }
  if (going.size === 0) return [];
  const already = new Set(ids);
  return [...index.things].filter((id) => {
    const thing = editor.getShape(id);
    const on = stuckOn(thing);
    return !!thing && !!on && !already.has(id) && going.has(key(thing.parentId, on.card));
  });
}

/**
 * Things stick to cards (GT-19; owner, 2026-12-08: "Drop it on the card").
 * A text, shape, picture or drawing let go with its middle on a card is
 * stuck to that card: it keeps its place on the card wherever the card
 * goes (another place in its list, another list, another board, out on the
 * page, its board moved or scaled, where it is scaled too) and is deleted
 * with it (copyDelete.ts). Dragged off the card, it is let go.
 *
 * A stuck thing stays an item of the page, with its card's id and its place
 * on the card in its `meta`; this keeps it there after every change. Moves
 * made to follow a card are never undo steps: an undo puts the card back
 * and the thing follows again. Returns a stop function.
 */
export function keepThingsOnCards(editor: Editor): () => void {
  const index: Index = { cards: new Map(), things: new Set() };
  indexes.set(editor, index);
  const noteCard = (shape: AnyCard, there: boolean) => {
    const id = cardIdOf(shape);
    if (!id) return;
    const set = index.cards.get(id) ?? new Set<TLShapeId>();
    if (there) set.add(shape.id);
    else set.delete(shape.id);
    if (set.size > 0) index.cards.set(id, set);
    else index.cards.delete(id);
  };
  for (const record of editor.store.allRecords()) {
    if (record.typeName !== "shape") continue;
    if (isAnyCard(record)) noteCard(record, true);
    else if (stuckOn(record)) index.things.add(record.id);
  }

  /** Stuck things the owner moved or sized in the change being made. */
  let touched = new Set<TLShapeId>();
  /** Stuck things that just came (a paste, a copy). */
  let fresh = new Set<TLShapeId>();
  /** What this file wrote last, so its own moves are not the owner's. */
  const mine = new Map<TLShapeId, TLShape>();

  const withMeta = (thing: TLShape, on: StuckOn | null): TLShapePartial => {
    // tldraw lays a partial's meta over the old one: a key is taken away by null.
    return { id: thing.id, type: thing.type, meta: { ...(thing.meta as JsonObject), [KEY]: on ? { ...on } : null } } as TLShapePartial;
  };
  const same = (a: StuckOn | null, b: StuckOn | null) => a === b || (!!a && !!b && a.card === b.card && Math.abs(a.dx - b.dx) < NEAR && Math.abs(a.dy - b.dy) < NEAR && Math.abs(a.s - b.s) < 1e-6);
  /** Over its card's board (or card), so it is never hidden under it. */
  const lift = (thing: TLShape, card: AnyCard) => {
    const root = rootOf(editor, card);
    const now = editor.getShape(thing.id);
    if (now && now.parentId === root.parentId && now.index < root.index) editor.bringToFront([thing.id]);
  };

  /** Sticks each thing to the card under its middle, or lets it go. A step
      of the page's undo (part of the drag that ended, when one did). */
  const settle = (ids: readonly TLShapeId[], onlyIfCardThere = false) => {
    const changes: TLShapePartial[] = [];
    const lifts: [TLShape, AnyCard][] = [];
    for (const id of ids) {
      const thing = editor.getShape(id);
      const was = stuckOn(thing);
      if (!thing || !(was || canStick(thing))) continue;
      if (!canStick(thing)) {
        changes.push(withMeta(thing, null));
        continue;
      }
      // Its card is not drawn now (a page being put back): left as it is.
      if (onlyIfCardThere && was && !cardOn(editor, index, was.card, thing.parentId)) continue;
      const card = cardUnder(editor, thing);
      const frame = card ? frameOf(editor, card) : null;
      const on = card && frame ? stuckAt(thing.x, thing.y, cardIdOf(card), frame) : null;
      if (!same(was, on)) changes.push(withMeta(thing, on));
      if (card && on) lifts.push([thing, card]);
    }
    if (changes.length === 0 && lifts.length === 0) return;
    editor.run(() => {
      if (changes.length > 0) editor.updateShapes(changes);
      for (const [thing, card] of lifts) lift(thing, card);
    });
  };

  /** After every change: a stuck thing the owner moved keeps its new place
      on its card; every other one goes where its card is now. */
  const follow = (source: "user" | "remote") => {
    const moved = touched;
    const came = fresh;
    if (moved.size > 0) touched = new Set();
    if (came.size > 0) fresh = new Set();
    if (index.things.size === 0) return;
    const byOwner = source === "user" && !undoingOrRedoing();
    if (byOwner && came.size > 0) settle([...came], true);
    const places: TLShapePartial[] = [];
    const follows: { readonly thing: TLShape; readonly card: AnyCard; readonly on: StuckOn; readonly to: ReturnType<typeof followTo>; readonly s: number }[] = [];
    for (const id of index.things) {
      const thing = editor.getShape(id);
      const on = stuckOn(thing);
      if (!thing || !on) {
        index.things.delete(id);
        continue;
      }
      if (!isPageId(thing.parentId)) continue;
      const card = cardOn(editor, index, on.card, thing.parentId);
      const frame = card ? frameOf(editor, card) : null;
      if (!card || !frame) continue;
      if (byOwner && moved.has(id)) {
        const next = stuckAt(thing.x, thing.y, on.card, frame);
        if (!same(on, next)) places.push(withMeta(thing, next));
        continue;
      }
      const to = followTo(on, frame);
      if (to.k !== 1 || Math.abs(to.x - thing.x) > NEAR || Math.abs(to.y - thing.y) > NEAR) follows.push({ thing, card, on, to, s: frame.s });
    }
    if (places.length > 0) editor.updateShapes(places);
    if (follows.length === 0) return;
    editor.run(
      () => {
        for (const { thing, card, on, to, s } of follows) {
          if (to.k !== 1) editor.resizeShape(thing.id, { x: to.k, y: to.k }, { scaleOrigin: { x: thing.x, y: thing.y } });
          const now = editor.getShape(thing.id) ?? thing;
          const next = to.k === 1 ? on : { card: on.card, dx: on.dx * to.k, dy: on.dy * to.k, s };
          editor.updateShape({ ...withMeta(now, next), x: to.x, y: to.y });
          lift(thing, card);
          const wrote = editor.getShape(thing.id);
          if (wrote) mine.set(thing.id, wrote);
        }
      },
      { history: "ignore", ignoreShapeLock: true },
    );
  };

  const stopCreate = editor.sideEffects.registerAfterCreateHandler("shape", (shape, source) => {
    if (isAnyCard(shape)) return noteCard(shape, true);
    if (!stuckOn(shape)) return;
    index.things.add(shape.id);
    if (source === "user" && !undoingOrRedoing()) fresh.add(shape.id);
  });
  const stopDelete = editor.sideEffects.registerAfterDeleteHandler("shape", (shape) => {
    if (isAnyCard(shape)) return noteCard(shape, false);
    index.things.delete(shape.id);
    mine.delete(shape.id);
  });
  const stopChange = editor.sideEffects.registerAfterChangeHandler("shape", (prev, next, source) => {
    if (isAnyCard(prev) && isAnyCard(next)) {
      if (cardIdOf(prev) !== cardIdOf(next)) {
        noteCard(prev, false);
        noteCard(next, true);
      }
      return;
    }
    if (!stuckOn(next)) return void index.things.delete(next.id);
    index.things.add(next.id);
    if (mine.get(next.id) === next) return void mine.delete(next.id);
    mine.delete(next.id);
    if (source !== "user" || undoingOrRedoing()) return;
    if (prev.x !== next.x || prev.y !== next.y || prev.rotation !== next.rotation || prev.props !== next.props || prev.parentId !== next.parentId) touched.add(next.id);
  });
  const stopComplete = editor.sideEffects.registerOperationCompleteHandler((source) => {
    follow(source);
    // After the drag moved them (a pointer move comes before tldraw acts on it).
    light();
  });

  // While things are dragged: the card each would stick to lights up; let
  // go, they stick to it (or are let go by the card they left).
  let marks: HTMLElement | null = null;
  const clear = () => {
    marks?.remove();
    marks = null;
  };
  const dragged = (): TLShape[] => (editor.isIn("select.translating") ? editor.getSelectedShapes().filter((s) => canStick(s)) : []);
  const light = () => {
    const things = dragged();
    const cards = new Map<TLShapeId, AnyCard>();
    for (const thing of things) {
      const card = cardUnder(editor, thing);
      if (card) cards.set(card.id, card);
    }
    if (cards.size === 0) return void (marks && clear());
    if (!marks) {
      marks = document.createElement("div");
      marks.className = "gc-stick-marks";
      document.body.append(marks);
    }
    const boxes = [...cards.values()].map((card) => {
      const b = editor.getShapePageBounds(card)!;
      const a = editor.pageToScreen({ x: b.minX, y: b.minY });
      const z = editor.pageToScreen({ x: b.maxX, y: b.maxY });
      return { id: cardIdOf(card), left: a.x, top: a.y, width: z.x - a.x, height: z.y - a.y };
    });
    while (marks.children.length > boxes.length) marks.lastElementChild!.remove();
    for (const [i, box] of boxes.entries()) {
      const el = (marks.children[i] as HTMLElement | undefined) ?? marks.appendChild(document.createElement("div"));
      el.className = "gc-stick-mark";
      el.dataset.testid = "card-stick-mark";
      el.dataset.card = box.id;
      Object.assign(el.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
    }
  };
  const onUp = (e: PointerEvent) => {
    const ids = dragged().map((s) => s.id);
    clear();
    if (e.type !== "pointerup" || ids.length === 0) return;
    // tldraw ends its drag on this same release; then the things settle.
    const after = (tries: number) => {
      if (editor.isIn("select.translating")) {
        if (tries > 0) requestAnimationFrame(() => after(tries - 1));
        return;
      }
      settle(ids);
    };
    queueMicrotask(() => after(10));
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") clear();
  };
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", onUp, true);
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("blur", clear);

  return () => {
    clear();
    stopCreate();
    stopDelete();
    stopChange();
    stopComplete();
    indexes.delete(editor);
    window.removeEventListener("pointerup", onUp, true);
    window.removeEventListener("pointercancel", onUp, true);
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("blur", clear);
  };
}
