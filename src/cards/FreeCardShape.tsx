import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BaseBoxShapeUtil, HTMLContainer, T, useEditor, useValue, type JsonValue, type RecordProps, type TLShape } from "tldraw";

import { InlineEditable, WhiteboardCard, fromSegs, readSegsFromDom, trimSegs, withTitle, type TextFmt } from "../boards/boardkit";
import { ExportStyles, useInExport } from "../whiteboard/exportStyles";
import { CARD_TYPE } from "./CardShape";
import "./cards.css";

export const FREE_CARD_TYPE = "boardkit-free-card";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    [FREE_CARD_TYPE]: {
      /** The card itself, as Boardkit keeps one (title, colour, thots...):
          it is in no board's record while it is here. */
      card: Record<string, JsonValue>;
      /** The box on the page. `h` follows what the card needs (its text). */
      w: number;
      h: number;
      /** How much the card is scaled: the size it had on the board it left. */
      scale: number;
    };
  }
}

export type FreeCardShape = TLShape<typeof FREE_CARD_TYPE>;

export const isFreeCard = (shape: TLShape | undefined | null): shape is FreeCardShape => shape?.type === FREE_CARD_TYPE;
/** A card's object: in a list, or free on the page. */
export const isCardType = (type: string) => type === CARD_TYPE || type === FREE_CARD_TYPE;

/**
 * A card outside every list (GT-6 step 2, owner 2026-10-20): dropped on the
 * empty page, it left its list and its board's record (/boardkit no longer
 * has it) and lives here, its data in the shape, so the page's saves,
 * backups, archive files and exports carry it. Unlike a list's card
 * (CardShape.tsx) it is the whiteboard's to move, like any item. Dropped on
 * a list, it is that list's card again (freeDrop.ts). It keeps the size it
 * had on the board it left (owner, 2026-11-21). A double-click types in its
 * text, as on a list's card (owner, 2026-12-06): Enter or a click away
 * keeps it, Escape doesn't.
 */
export class FreeCardShapeUtil extends BaseBoxShapeUtil<FreeCardShape> {
  static override type = FREE_CARD_TYPE;
  static override props: RecordProps<FreeCardShape> = { card: T.dict(T.string, T.jsonValue), w: T.number, h: T.number, scale: T.number };

  override getDefaultProps(): FreeCardShape["props"] {
    return { card: { id: "", title: "" }, w: 264, h: 40, scale: 1 };
  }
  override canEdit() {
    return true;
  }
  override canResize() {
    return false;
  }
  // Arrows on a card: GT-18.
  override canBind() {
    return false;
  }
  override hideResizeHandles() {
    return true;
  }
  override hideRotateHandle() {
    return true;
  }
  override component(shape: FreeCardShape) {
    return <FreeCard shape={shape} />;
  }
  override getIndicatorPath(shape: FreeCardShape) {
    const path = new Path2D();
    path.roundRect(0, 0, shape.props.w, shape.props.h, Math.min(8, shape.props.h / 4));
    return path;
  }
}

function FreeCard({ shape }: { shape: FreeCardShape }) {
  const editor = useEditor();
  const inExport = useInExport();
  const content = useRef<HTMLDivElement>(null);
  const { card, w, scale } = shape.props;
  const s = scale > 0 ? scale : 1;

  // Typing in the card's text (a double-click), in BoardKit's own styled
  // field (GT-52): selecting words shows BoardKit's bar (colours, bold,
  // italic, underline, strikethrough, highlight) and changes only those
  // words, kept in the card's `titleFmt` as in a list. The card is drawn
  // with what is typed, so it grows as in a list; kept as one undo step at
  // the end.
  const editing = useValue("editing", () => editor.getEditingShapeId() === shape.id, [editor, shape.id]);
  const [draft, setDraft] = useState<string | null>(null);
  const [start, setStart] = useState<{ title: string; fmt?: TextFmt } | null>(null);
  const fieldBox = useRef<HTMLDivElement>(null);
  // What the typing ends with; null: the card keeps its text.
  const result = useRef<{ title: string; fmt?: TextFmt } | null>(null);
  const cancelled = useRef(false);
  /** The field's text and styles as they are now (when it is still open). */
  const readField = () => {
    const el = fieldBox.current?.querySelector<HTMLElement>("[contenteditable]");
    if (!el) return;
    const got = fromSegs(trimSegs(readSegsFromDom(el)));
    result.current = { title: got.text, fmt: got.fmt };
  };
  const readFieldRef = useRef(readField);
  readFieldRef.current = readField;
  useEffect(() => {
    if (!editing) return;
    const now = editor.getShape<FreeCardShape>(shape.id)?.props.card;
    const title = typeof now?.title === "string" ? now.title : "";
    result.current = null;
    cancelled.current = false;
    setStart({ title, fmt: Array.isArray(now?.titleFmt) ? (now.titleFmt as unknown as TextFmt) : undefined });
    setDraft(title);
    return () => {
      if (!cancelled.current) readFieldRef.current();
      const got = cancelled.current ? null : result.current;
      result.current = null;
      setDraft(null);
      setStart(null);
      const current = editor.getShape<FreeCardShape>(shape.id);
      // Nothing typed (or Escape): the card keeps its text.
      if (!got || !got.title.trim() || !current) return;
      const next = withTitle(current.props.card as unknown as { title: string; titleFmt?: TextFmt }, got.title, got.fmt) as unknown as Record<string, JsonValue>;
      if (JSON.stringify(next) === JSON.stringify(current.props.card)) return;
      editor.markHistoryStoppingPoint("card text");
      editor.updateShape<FreeCardShape>({ id: shape.id, type: FREE_CARD_TYPE, props: { card: next } });
    };
  }, [editor, shape.id, editing]);
  const shown = useMemo(() => (draft === null ? card : { ...card, title: draft || " " }), [card, draft]);

  // The field sits exactly on the card's text, in the same letters.
  useLayoutEffect(() => {
    const el = content.current;
    const input = fieldBox.current;
    const title = el?.querySelector<HTMLElement>("[data-card-title]");
    if (!el || !input || !title) return;
    const outer = el.getBoundingClientRect();
    const inner = title.getBoundingClientRect();
    const ratio = outer.width / (el.offsetWidth || outer.width) || 1;
    const look = getComputedStyle(title);
    Object.assign(input.style, {
      left: `${(inner.left - outer.left) / ratio}px`,
      top: `${(inner.top - outer.top) / ratio}px`,
      width: `${inner.width / ratio}px`,
      minHeight: `${inner.height / ratio}px`,
      font: look.font,
      letterSpacing: look.letterSpacing,
      textAlign: look.textAlign,
      color: look.color,
    });
  }, [draft, w, s]);
  // Enter and Escape typed in the field are the field's, before tldraw sees
  // them (it would end the typing on Escape itself, and what was typed would
  // be kept). Enter keeps the text, Escape doesn't; both end the typing.
  // Other keys go on to BoardKit's field (Shift+Enter, Ctrl+B / I / U).
  const typing = draft !== null;
  useEffect(() => {
    if (!typing) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.target instanceof Node) || !fieldBox.current?.contains(e.target)) return;
      if (!(e.key === "Enter" && !e.shiftKey) && e.key !== "Escape") return;
      e.stopPropagation();
      e.preventDefault();
      if (e.key === "Escape") cancelled.current = true;
      else readFieldRef.current();
      // The key let go is still this field's: tldraw would take an Enter on
      // a picked card as "type in it" and open it again.
      const key = e.key;
      const letGo = (up: KeyboardEvent) => {
        if (up.key !== key) return;
        up.stopImmediatePropagation();
        window.removeEventListener("keyup", letGo, true);
      };
      window.addEventListener("keyup", letGo, true);
      // Ends the typing as a click away does (back to picking).
      editor.complete();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [editor, typing]);
  // The field opens for typing at once, all its text selected.
  useEffect(() => {
    if (!start) return;
    fieldBox.current?.querySelector<HTMLElement>("[data-inline-display]")?.click();
  }, [start]);

  // The box is as tall as the card drawn (its text wraps). Not an undo step.
  useLayoutEffect(() => {
    const el = content.current;
    if (!el || inExport) return;
    const measure = () => {
      const current = editor.getShape<FreeCardShape>(shape.id);
      const h = el.offsetHeight * s;
      if (!current || !(h > 0) || Math.abs(current.props.h - h) < 0.5) return;
      editor.run(() => editor.updateShape<FreeCardShape>({ id: shape.id, type: FREE_CARD_TYPE, props: { h } }), { history: "ignore", ignoreShapeLock: true });
    };
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    return () => sizes.disconnect();
  }, [editor, shape.id, s, inExport]);

  return (
    <HTMLContainer id={shape.id} style={{ pointerEvents: "none", overflow: "visible" }}>
      <ExportStyles shapeId={shape.id} />
      <div ref={content} className="gc-free" data-testid="free-card" data-card-id={typeof card.id === "string" ? card.id : undefined} data-typing={draft === null ? undefined : ""} style={{ width: w / s, transform: `scale(${s})` }}>
        <WhiteboardCard card={shown} />
        {start !== null && (
          <div
            ref={fieldBox}
            className="gc-free-field"
            data-testid="free-card-field"
            onInput={() => {
              const el = fieldBox.current?.querySelector<HTMLElement>("[contenteditable]");
              if (el) setDraft(readSegsFromDom(el).map((seg) => (typeof seg === "string" ? seg : seg[0])).join("") || " ");
            }}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <InlineEditable
              value={start.title}
              fmt={start.fmt}
              styled
              allowEmpty
              ariaLabel="Card text"
              onCommit={(title, fmt) => {
                result.current = { title, fmt };
              }}
            />
          </div>
        )}
      </div>
    </HTMLContainer>
  );
}
