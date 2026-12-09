import type { Editor, JsonValue, TLContent, TLShape, TLShapeId } from "tldraw";

import { copyWhiteboardCards, deleteWhiteboardCards, putWhiteboardCards, whiteboardListRoom } from "../boards/boardkit";
import { together, undoingOrRedoing } from "../whiteboard/pageUndo";
import { cardShapeId, isCard, type CardShape } from "./CardShape";
import { FREE_CARD_TYPE, isFreeCard } from "./FreeCardShape";
import { cardsAlone, copyPlaces, LIST_HOLDS, type Landing } from "./drop";
import { thingsGoingWith } from "./stick";
import { isSyncingCards, syncCardsNow } from "./sync";
import "./cards.css";

/** Where a list's card is drawn: its list, and its place in it. */
function placeOf(boardShapeId: TLShapeId, cardId: string): { readonly listId: string; readonly index: number; readonly el: HTMLElement } | null {
  const el = document.getElementById(boardShapeId)?.querySelector<HTMLElement>(`[data-boardkit-board] section[data-list-id] article[data-card-id="${CSS.escape(cardId)}"]`);
  const list = el?.closest<HTMLElement>("section[data-list-id]");
  const listId = list?.dataset.listId;
  if (!el || !list || !listId) return null;
  return { listId, index: [...list.querySelectorAll("article[data-card-id]")].indexOf(el), el };
}

/** The picked list cards among `ids`, each with its board. */
function listCards(editor: Editor, ids: readonly TLShapeId[]): CardShape[] {
  const all = ids.map((id) => editor.getShape(id)).filter(isCard);
  return cardsAlone(all, new Set(ids)).filter((card) => editor.getShape(card.parentId as TLShapeId)?.type === "boardkit-board" && card.id === cardShapeId(card.parentId as TLShapeId, card.props.cardId));
}

/** Says why nothing landed, by the list, for a moment. */
function sayFull(boardShapeId: TLShapeId, listId: string) {
  const list = document.getElementById(boardShapeId)?.querySelector(`[data-boardkit-board] section[data-list-id="${CSS.escape(listId)}"]`)?.getBoundingClientRect();
  const note = document.createElement("div");
  note.className = "gc-note";
  note.dataset.testid = "card-note";
  note.textContent = `This list is full. A list holds ${LIST_HOLDS} cards.`;
  note.style.left = `${(list?.left ?? 40) + 8}px`;
  note.style.top = `${Math.max(8, (list?.top ?? 40) - 36)}px`;
  document.body.append(note);
  setTimeout(() => note.remove(), 3000);
}

/** Puts the cards into their lists (Boardkit's data), each list one step of
    its board, and picks them once they are drawn. */
function land(editor: Editor, landings: readonly Landing<unknown>[]): void {
  const made: { boardShapeId: TLShapeId; ids: readonly string[] }[] = [];
  for (const place of copyPlaces(landings)) {
    if (whiteboardListRoom(place.boardId, place.listId) < place.cards.length) {
      sayFull(place.boardShapeId, place.listId);
      continue;
    }
    const ids = putWhiteboardCards({ boardId: place.boardId, listId: place.listId, index: place.index, cards: place.cards });
    if (ids) made.push({ boardShapeId: place.boardShapeId, ids });
  }
  if (made.length === 0) return;
  const pick = (tries: number) => {
    syncCardsNow(editor);
    const want = made.flatMap((m) => m.ids.map((id) => cardShapeId(m.boardShapeId, id)));
    const have = want.filter((id) => editor.getShape(id));
    if (have.length < want.length && tries > 0) return void requestAnimationFrame(() => pick(tries - 1));
    if (have.length > 0) editor.setSelectedShapes(have);
  };
  requestAnimationFrame(() => pick(20));
}

/** A copy of a list's card, as Boardkit makes one (a card of its own). */
function copyOf(card: CardShape): Record<string, JsonValue> | null {
  const [copy] = copyWhiteboardCards({ boardId: card.props.boardId, cardIds: [card.props.cardId] }) ?? [];
  return copy ? (JSON.parse(JSON.stringify(copy)) as Record<string, JsonValue>) : null;
}

/** Where a copied card came from, kept with it on the clipboard. */
const FROM = "gcFrom";
function cameFrom(shape: TLShape): { readonly boardId: string; readonly cardId: string } | null {
  const from = (shape.meta as Record<string, unknown> | undefined)?.[FROM] as { boardId?: unknown; cardId?: unknown } | undefined;
  return from && typeof from.boardId === "string" && typeof from.cardId === "string" ? { boardId: from.boardId, cardId: from.cardId } : null;
}
function withoutFrom<T extends TLShape>(shape: T): T {
  const { [FROM]: _from, ...meta } = shape.meta as Record<string, JsonValue>;
  return { ...shape, meta };
}

/**
 * Copying and deleting cards (GT-6 step 3). A list's card is never tldraw's
 * to delete or copy (sync.ts): its data is in Boardkit's record. So the
 * whiteboard's own ways of doing both are taken here, for the cards among
 * what is picked (anything else picked with them goes on as before):
 *  - Delete, Backspace, cut: the cards go to their board's trash, as a card
 *    deleted in Boardkit does; what is stuck to a card (stick.ts) goes with
 *    it, also with a card on the page and with a whole board;
 *  - Ctrl+D: a copy of each lands right under it, a new card of its own;
 *  - copy: the clipboard gets the card itself (its text, colour...), as a
 *    card of the page; pasted where its list is on the page, it lands right
 *    under the card it was copied from; anywhere else (another page, the
 *    card was cut) it is a card on the page, where it was pasted.
 * Each is one step of the page's undo. A card on the page (a free card) is
 * the page's own item: tldraw deletes and copies it by itself.
 * tldraw is pinned for the four methods wrapped here. Returns a stop function.
 */
export function keepCardCopyDelete(editor: Editor): () => void {
  const quiet = () => isSyncingCards() || undoingOrRedoing() || editor.getIsReadonly();
  const idsOf = (shapes: readonly (TLShapeId | TLShape)[]) => shapes.map((s) => (typeof s === "string" ? s : s.id));
  const byBoard = (cards: readonly CardShape[]) => {
    const groups = new Map<string, string[]>();
    for (const card of cards) groups.set(card.props.boardId, [...(groups.get(card.props.boardId) ?? []), card.props.cardId]);
    return groups;
  };

  type Shapes = readonly (TLShapeId | TLShape)[];
  interface Own {
    deleteShapes: (this: Editor, shapes: Shapes) => Editor;
    duplicateShapes: (this: Editor, shapes: Shapes, offset?: Parameters<Editor["duplicateShapes"]>[1]) => Editor;
    getContentFromCurrentPage: (this: Editor, shapes: Shapes) => TLContent | undefined;
    putContentOntoCurrentPage: (this: Editor, content: TLContent, options?: Parameters<Editor["putContentOntoCurrentPage"]>[1]) => Editor;
  }
  const own: Own = {
    deleteShapes: editor.deleteShapes as Own["deleteShapes"],
    duplicateShapes: editor.duplicateShapes as Own["duplicateShapes"],
    getContentFromCurrentPage: editor.getContentFromCurrentPage as Own["getContentFromCurrentPage"],
    putContentOntoCurrentPage: editor.putContentOntoCurrentPage as Own["putContentOntoCurrentPage"],
  };

  const wrapped: { [K in keyof Own]: OmitThisParameter<Own[K]> } = {
    deleteShapes(shapes) {
      const ids = idsOf(shapes);
      // Only what the owner deletes with the select tool (not the eraser).
      const cards = quiet() || !editor.isIn("select") ? [] : listCards(editor, ids);
      // What is stuck to a deleted card goes with it (GT-19; stick.ts).
      const stuck = quiet() ? [] : thingsGoingWith(editor, ids, cards);
      if (cards.length === 0) return own.deleteShapes.call(editor, stuck.length > 0 ? [...ids, ...stuck] : shapes);
      const gone = new Set(cards.map((card) => card.id));
      const rest = [...ids.filter((id) => !gone.has(id)), ...stuck];
      editor.markHistoryStoppingPoint("card delete");
      together(() => {
        if (rest.length > 0) own.deleteShapes.call(editor, rest);
        for (const [boardId, cardIds] of byBoard(cards)) deleteWhiteboardCards({ boardId, cardIds });
      });
      return editor;
    },

    duplicateShapes(shapes, offset) {
      const ids = idsOf(shapes);
      // A drag with Alt held copies what tldraw itself drags: never list cards.
      const cards = quiet() || editor.isIn("select.translating") ? [] : listCards(editor, ids);
      if (cards.length === 0) return own.duplicateShapes.call(editor, shapes, offset);
      const gone = new Set(cards.map((card) => card.id));
      const rest = ids.filter((id) => !gone.has(id));
      const landings: Landing<unknown>[] = [];
      for (const card of cards) {
        const place = placeOf(card.parentId as TLShapeId, card.props.cardId);
        const copy = place ? copyOf(card) : null;
        if (place && copy) landings.push({ boardShapeId: card.parentId as TLShapeId, boardId: card.props.boardId, listId: place.listId, index: place.index, card: copy });
      }
      editor.markHistoryStoppingPoint("card copy");
      together(() => {
        if (rest.length > 0) own.duplicateShapes.call(editor, rest, offset);
        land(editor, landings);
      });
      return editor;
    },

    getContentFromCurrentPage(shapes) {
      const content = own.getContentFromCurrentPage.call(editor, shapes);
      if (!content) return content;
      const roots = new Set(content.rootShapeIds);
      if (!content.shapes.some((s) => isCard(s) && roots.has(s.id))) return content;
      const zoom = editor.getZoomLevel();
      const left = new Set<TLShapeId>();
      const next = content.shapes.map((s): TLShape => {
        if (!isCard(s) || !roots.has(s.id)) return s;
        const card = copyOf(s);
        if (!card) {
          left.add(s.id);
          return s;
        }
        // The size it has on its board, as a card dropped on the page keeps.
        const board = editor.getShape((editor.getShape(s.id)?.parentId ?? s.parentId) as TLShapeId);
        const el = board ? placeOf(board.id, s.props.cardId)?.el : null;
        const drawn = el && el.offsetWidth > 0 ? el.getBoundingClientRect().width / el.offsetWidth / zoom : 0;
        const scale = drawn > 0 ? drawn : ((board?.props as { scale?: number } | undefined)?.scale ?? 1);
        return { ...s, type: FREE_CARD_TYPE, props: { card, w: s.props.w, h: s.props.h, scale }, meta: { ...s.meta, [FROM]: { boardId: s.props.boardId, cardId: s.props.cardId } } } as unknown as TLShape;
      });
      return { ...content, shapes: next.filter((s) => !left.has(s.id)), rootShapeIds: content.rootShapeIds.filter((id) => !left.has(id)) };
    },

    putContentOntoCurrentPage(content, options) {
      const roots = new Set(content.rootShapeIds);
      const marked = content.shapes.filter((s) => isFreeCard(s) && roots.has(s.id) && cameFrom(s));
      if (marked.length === 0) return own.putContentOntoCurrentPage.call(editor, content, options);
      // Put back where they were (an archive file, paste in place): cards of the page.
      const inPlace = quiet() || !!options?.preservePosition;
      const boards = inPlace ? [] : editor.getCurrentPageShapes().filter((s) => s.type === "boardkit-board");
      const landings: Landing<unknown>[] = [];
      const landed = new Set<TLShapeId>();
      for (const s of marked) {
        const from = cameFrom(s)!;
        for (const board of boards) {
          if ((board.props as { boardId: string }).boardId !== from.boardId) continue;
          const place = placeOf(board.id, from.cardId);
          if (!place) continue;
          landings.push({ boardShapeId: board.id, boardId: from.boardId, listId: place.listId, index: place.index, card: (s.props as { card: unknown }).card });
          landed.add(s.id);
          break;
        }
      }
      const stay: TLContent = { ...content, shapes: content.shapes.filter((s) => !landed.has(s.id)).map((s) => (cameFrom(s) ? withoutFrom(s) : s)), rootShapeIds: content.rootShapeIds.filter((id) => !landed.has(id)) };
      if (landings.length === 0) return own.putContentOntoCurrentPage.call(editor, stay, options);
      editor.markHistoryStoppingPoint("card paste");
      together(() => {
        if (stay.shapes.length > 0) own.putContentOntoCurrentPage.call(editor, stay, options);
        land(editor, landings);
      });
      return editor;
    },
  };

  for (const name of Object.keys(wrapped) as (keyof Own)[]) Object.defineProperty(editor, name, { value: wrapped[name], configurable: true, writable: true });
  return () => {
    for (const name of Object.keys(wrapped) as (keyof Own)[]) delete (editor as unknown as Record<string, unknown>)[name];
  };
}
